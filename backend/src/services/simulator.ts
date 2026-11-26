import { getDb } from '../database/db';
import { CONFIG } from '../config';
import { fetchLiveWeather, fetchLiveAirQuality, fetchLiveGridEnergy, fetchRealHistorical7Days } from './externalApis';
import { calculateSustainabilityScore } from './sustainability';
import { broadcastSse } from '../sse';

let simulationTimer: NodeJS.Timeout | null = null;
let lastAlertTimes: Record<string, number> = {};

export function startSimulator(): void {
  if (simulationTimer) return;

  console.log(`Starting real-time IoT simulation engine (Interval: ${CONFIG.SIMULATION_INTERVAL_MS}ms)...`);

  // Sync real 7-day Open-Meteo historical data for Bengaluru in background
  syncReal7DayHistory().catch(console.error);

  // Run first cycle immediately
  runSimulationCycle().catch(console.error);

  simulationTimer = setInterval(() => {
    runSimulationCycle().catch(console.error);
  }, CONFIG.SIMULATION_INTERVAL_MS);
}

async function syncReal7DayHistory(): Promise<void> {
  const db = getDb();
  const existingLive = db.prepare("SELECT COUNT(*) as cnt FROM telemetry_readings WHERE source = 'LIVE_API' AND domain = 'air'").get() as { cnt: number };
  if (existingLive && existingLive.cnt > 50) return;

  const zones = db.prepare('SELECT * FROM zones').all() as any[];
  if (!zones.length) return;

  // Fetch real 7-day hourly Bengaluru history from Open-Meteo
  const realHistory = await fetchRealHistorical7Days(12.9716, 77.5946);
  if (!realHistory) {
    console.log('Could not reach Open-Meteo for 7-day history; using local baseline.');
    return;
  }

  console.log(`Synced ${realHistory.length} hours of REAL Bengaluru Air Quality & Weather history from Open-Meteo!`);

  // Replace simulated air history with real Open-Meteo history for accurate 24h/7d charts
  db.prepare("DELETE FROM telemetry_readings WHERE domain = 'air' AND source = 'SIMULATED'").run();

  const insertTelemetry = db.prepare(`
    INSERT INTO telemetry_readings (zone_id, sensor_id, domain, timestamp, metrics, source)
    VALUES (?, ?, ?, ?, ?, 'LIVE_API')
  `);

  for (const h of realHistory) {
    for (const z of zones) {
      const airMetrics = {
        aqi: h.aqi,
        pm25: h.pm25,
        pm10: h.pm10,
        no2: h.no2,
        o3: h.o3,
        co2: 418,
        temperature: h.temperature,
        humidity: h.humidity,
        windSpeed: h.windSpeed,
        dominantPollutant: h.pm25 > 35 ? 'PM2.5' : 'O3'
      };
      insertTelemetry.run(z.id, `sensor-${z.id}-air_quality`, 'air', h.timestamp, JSON.stringify(airMetrics));
    }
  }
}

export function stopSimulator(): void {
  if (simulationTimer) {
    clearInterval(simulationTimer);
    simulationTimer = null;
    console.log('IoT Simulation engine stopped.');
  }
}

export async function runSimulationCycle(): Promise<void> {
  const db = getDb();
  const now = new Date();
  const timeIso = now.toISOString();
  const hour = now.getHours();
  const minute = now.getMinutes();

  // Retrieve zones
  const zones = db.prepare('SELECT * FROM zones').all() as any[];
  if (!zones || zones.length === 0) return;

  // Global diurnal context
  const isRushHour = (hour >= 8 && hour <= 9) || (hour >= 17 && hour <= 19);
  const isMidday = hour >= 10 && hour <= 15;
  const isNight = hour >= 22 || hour <= 5;

  // Grid baseline (IN-SO Southern Grid)
  const liveGrid = await fetchLiveGridEnergy('IN-SO');

  const insertTelemetry = db.prepare(`
    INSERT INTO telemetry_readings (zone_id, sensor_id, domain, timestamp, metrics, source)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const latestZoneSummaries: any[] = [];
  let cityAirScore = 0;
  let cityNoiseScore = 0;
  let cityEnergyScore = 0;
  let cityWasteScore = 0;
  let cityCarbon = 0;
  let cityRenewable = 0;
  let cityDiversion = 0;
  let lastLiveWeather: any = null;

  for (const z of zones) {
    // Fetch REAL per-ward Weather + Solar Irradiance + Air Quality from Open-Meteo / WAQI (10-min cached)
    const liveWeather = await fetchLiveWeather(z.lat, z.lng);
    const liveAir = await fetchLiveAirQuality(z.lat, z.lng);
    lastLiveWeather = liveWeather;

    // 1. Air Quality (Real Open-Meteo / WAQI per-ward coordinates)
    const aqi = liveAir.aqi;
    const pm25 = liveAir.pm25;
    const pm10 = liveAir.pm10;
    const no2 = liveAir.no2;
    const o3 = liveAir.o3;
    const co2 = liveAir.co2;

    const airMetrics = {
      aqi,
      pm25,
      pm10,
      no2,
      o3,
      co2,
      temperature: liveWeather.temperature,
      humidity: liveWeather.humidity,
      windSpeed: liveWeather.windSpeed,
      dominantPollutant: liveAir.dominantPollutant
    };

    insertTelemetry.run(z.id, `sensor-${z.id}-air_quality`, 'air', timeIso, JSON.stringify(airMetrics), liveAir.source);

    // 2. Noise Telemetry (Simulated unless IoT Edge Webhook receives ESP32 sound readings)
    const baseLimit = isNight ? z.night_noise_limit : z.day_noise_limit;
    const rushBonus = isRushHour ? 9.5 : 0;
    const zoneBaseDb = z.type === 'industrial' ? 68 : z.type === 'commercial' ? 58 : z.type === 'green_park' ? 42 : 50;
    const avgDb = parseFloat((zoneBaseDb + rushBonus + (Math.random() * 5 - 2.5)).toFixed(1));
    const peakDb = parseFloat((avgDb + 8 + Math.random() * 6).toFixed(1));
    const noiseStatus = avgDb > baseLimit ? 'breach' : 'compliant';

    const noiseMetrics = {
      avgDb,
      peakDb,
      limitDb: baseLimit,
      isNight,
      status: noiseStatus
    };

    insertTelemetry.run(z.id, `sensor-${z.id}-sound_meter`, 'noise', timeIso, JSON.stringify(noiseMetrics), 'SIMULATED');

    // 3. Energy Telemetry (Physics-based Solar PV from REAL Open-Meteo shortwave_radiation W/m²)
    const irradianceRatio = Math.max(0, liveWeather.shortwaveRadiationWm2 / 1000);
    const installedSolarKw = 420 * z.area_sqkm * (z.type === 'green_park' ? 0.3 : 1);
    const solarGen = parseFloat((installedSolarKw * irradianceRatio * 0.82).toFixed(1));
    const baseDemand = 380 + (z.population / 220);
    const rushDemand = isRushHour ? 220 : 0;
    const gridDemand = parseFloat((baseDemand + rushDemand + (Math.random() * 20 - 10)).toFixed(1));
    const totalKwh = parseFloat((gridDemand + solarGen).toFixed(1));
    const renewablePct = parseFloat(((solarGen / Math.max(1, totalKwh)) * 100).toFixed(1));
    const finalRenewable = Math.max(liveGrid.renewablePct, renewablePct);
    const carbonIntensity = liveGrid.source === 'LIVE_API' ? liveGrid.carbonIntensityGco2 : Math.round(480 - (finalRenewable * 3.1));
    const carbonKgCo2e = parseFloat(((gridDemand * carbonIntensity) / 1000).toFixed(1));

    const energyMetrics = {
      gridDemandKwh: gridDemand,
      solarGenKwh: solarGen,
      totalKwh,
      renewablePct: finalRenewable,
      carbonIntensityGco2: carbonIntensity,
      carbonKgCo2e,
      peakHour: isRushHour
    };

    insertTelemetry.run(z.id, `sensor-${z.id}-energy_meter`, 'energy', timeIso, JSON.stringify(energyMetrics), liveGrid.source);

    // 4. Waste Telemetry (Update smart bins incrementally)
    const bins = db.prepare('SELECT * FROM smart_bins WHERE zone_id = ?').all(z.id) as any[];
    let totalFill = 0;
    for (const b of bins) {
      // Incremental fill (0.1 to 0.4%)
      let newFill = b.fill_percentage + (Math.random() * 0.4);
      // If over 95%, auto-simulate waste collection truck emptying it
      if (newFill >= 96) {
        newFill = 15 + Math.random() * 10;
        db.prepare('UPDATE smart_bins SET fill_percentage = ?, last_emptied = ? WHERE id = ?')
          .run(parseFloat(newFill.toFixed(1)), timeIso, b.id);
      } else {
        db.prepare('UPDATE smart_bins SET fill_percentage = ? WHERE id = ?')
          .run(parseFloat(newFill.toFixed(1)), b.id);
      }
      totalFill += newFill;
    }
    const avgFillPercentage = bins.length > 0 ? parseFloat((totalFill / bins.length).toFixed(1)) : 50;
    const diversionRatePct = parseFloat((64 + (z.type === 'residential' ? 8 : -4) + Math.random() * 2).toFixed(1));
    const totalVolumeKg = Math.round(1950 * z.area_sqkm);
    const divertedKg = Math.round(totalVolumeKg * (diversionRatePct / 100));

    const wasteMetrics = {
      avgFillPercentage,
      diversionRatePct,
      totalVolumeKg,
      divertedKg,
      segregation: {
        organicPct: 37,
        recyclablePct: 33,
        hazardousPct: 3,
        generalPct: 27
      },
      collectionRoutesActive: avgFillPercentage > 75 ? 4 : 2,
      overflowRiskBins: bins.filter((b: any) => b.fill_percentage > 85).length
    };

    insertTelemetry.run(z.id, `sensor-${z.id}-waste_bin`, 'waste', timeIso, JSON.stringify(wasteMetrics), 'SIMULATED');

    // Sustainability score for this zone
    const zoneSustainability = calculateSustainabilityScore({
      aqi,
      pm25,
      avgDb,
      isNight,
      nightLimit: z.night_noise_limit,
      dayLimit: z.day_noise_limit,
      renewablePct: finalRenewable,
      carbonIntensityGco2: carbonIntensity,
      gridDemandKwh: gridDemand,
      diversionRatePct,
      avgFillPercentage
    });

    latestZoneSummaries.push({
      zoneId: z.id,
      zoneName: z.name,
      code: z.code,
      type: z.type,
      lat: z.lat,
      lng: z.lng,
      status: zoneSustainability.status === 'Optimal' || zoneSustainability.status === 'Good' ? 'normal' : (zoneSustainability.status === 'Moderate' ? 'warning' : 'critical'),
      score: zoneSustainability.overallScore,
      air: airMetrics,
      noise: noiseMetrics,
      energy: energyMetrics,
      waste: wasteMetrics,
      sustainability: zoneSustainability
    });

    cityAirScore += zoneSustainability.subScores.air.score;
    cityNoiseScore += zoneSustainability.subScores.noise.score;
    cityEnergyScore += zoneSustainability.subScores.energy.score;
    cityWasteScore += zoneSustainability.subScores.waste.score;
    cityCarbon += carbonKgCo2e;
    cityRenewable += finalRenewable;
    cityDiversion += diversionRatePct;

    // Check Anomaly & Threshold Alerts
    checkAndTriggerAlerts(db, z, airMetrics, noiseMetrics, energyMetrics, wasteMetrics, timeIso);
  }

  // Citywide Aggregation
  const zoneCount = zones.length;
  const citywideSustainability = calculateSustainabilityScore({
    aqi: Math.round(latestZoneSummaries.reduce((acc, z) => acc + z.air.aqi, 0) / zoneCount),
    pm25: parseFloat((latestZoneSummaries.reduce((acc, z) => acc + z.air.pm25, 0) / zoneCount).toFixed(1)),
    avgDb: parseFloat((latestZoneSummaries.reduce((acc, z) => acc + z.noise.avgDb, 0) / zoneCount).toFixed(1)),
    isNight,
    nightLimit: 50,
    dayLimit: 60,
    renewablePct: parseFloat((cityRenewable / zoneCount).toFixed(1)),
    carbonIntensityGco2: Math.round(latestZoneSummaries.reduce((acc, z) => acc + z.energy.carbonIntensityGco2, 0) / zoneCount),
    gridDemandKwh: parseFloat(latestZoneSummaries.reduce((acc, z) => acc + z.energy.gridDemandKwh, 0).toFixed(1)),
    diversionRatePct: parseFloat((cityDiversion / zoneCount).toFixed(1)),
    avgFillPercentage: parseFloat((latestZoneSummaries.reduce((acc, z) => acc + z.waste.avgFillPercentage, 0) / zoneCount).toFixed(1))
  });

  // Save snapshot to database
  const insertSnapshot = db.prepare(`
    INSERT INTO sustainability_snapshots (zone_id, timestamp, overall_score, air_score, noise_score, energy_score, waste_score, carbon_kg_co2e, renewable_pct, diversion_pct)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertSnapshot.run(
    null,
    timeIso,
    citywideSustainability.overallScore,
    citywideSustainability.subScores.air.score,
    citywideSustainability.subScores.noise.score,
    citywideSustainability.subScores.energy.score,
    citywideSustainability.subScores.waste.score,
    parseFloat(cityCarbon.toFixed(1)),
    parseFloat((cityRenewable / zoneCount).toFixed(1)),
    parseFloat((cityDiversion / zoneCount).toFixed(1))
  );

  // Broadcast via SSE to all web dashboards
  const activeAlerts = db.prepare('SELECT * FROM alerts WHERE resolved = 0 ORDER BY timestamp DESC LIMIT 15').all();

  broadcastSse('telemetry_tick', {
    timestamp: timeIso,
    citywide: {
      sustainability: citywideSustainability,
      weather: lastLiveWeather,
      totalCarbonKgCo2e: parseFloat(cityCarbon.toFixed(1)),
      averageRenewablePct: parseFloat((cityRenewable / zoneCount).toFixed(1)),
      averageDiversionPct: parseFloat((cityDiversion / zoneCount).toFixed(1)),
      activeAlertsCount: activeAlerts.length
    },
    zones: latestZoneSummaries,
    alerts: activeAlerts
  });
}

function checkAndTriggerAlerts(
  db: any,
  zone: any,
  air: any,
  noise: any,
  energy: any,
  waste: any,
  timeIso: string
): void {
  const insertAlert = db.prepare(`
    INSERT INTO alerts (id, zone_id, domain, severity, title, message, metric_value, threshold, timestamp, resolved)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
  `);

  const now = Date.now();
  const alertCooldownMs = 15 * 60 * 1000; // Only trigger identical alert every 15 mins

  // 1. Air alert (PM2.5 spike)
  if (air.pm25 > 55.0) {
    const key = `air_${zone.id}`;
    if (!lastAlertTimes[key] || now - lastAlertTimes[key] > alertCooldownMs) {
      lastAlertTimes[key] = now;
      insertAlert.run(
        `alt-air-${Date.now()}-${zone.id}`,
        zone.id,
        'air',
        air.pm25 > 75.0 ? 'critical' : 'warning',
        `High Particulate Spike in ${zone.name}`,
        `PM2.5 reached ${air.pm25} µg/m³ (WHO 24h benchmark: 15 µg/m³). Recommended traffic diversion.`,
        air.pm25,
        55.0,
        timeIso
      );
    }
  }

  // 2. Noise breach
  if (noise.avgDb > noise.limitDb + 6.0) {
    const key = `noise_${zone.id}`;
    if (!lastAlertTimes[key] || now - lastAlertTimes[key] > alertCooldownMs) {
      lastAlertTimes[key] = now;
      insertAlert.run(
        `alt-noise-${Date.now()}-${zone.id}`,
        zone.id,
        'noise',
        'warning',
        `Acoustic Noise Breach in ${zone.name}`,
        `Average decibel level (${noise.avgDb} dB) exceeded the ${noise.isNight ? 'Night' : 'Day'} limit (${noise.limitDb} dB).`,
        noise.avgDb,
        noise.limitDb,
        timeIso
      );
    }
  }

  // 3. Smart waste bin overflow
  if (waste.overflowRiskBins > 0) {
    const key = `waste_${zone.id}`;
    if (!lastAlertTimes[key] || now - lastAlertTimes[key] > alertCooldownMs) {
      lastAlertTimes[key] = now;
      insertAlert.run(
        `alt-waste-${Date.now()}-${zone.id}`,
        zone.id,
        'waste',
        'critical',
        `Smart Bin Overflow Hazard (${zone.name})`,
        `${waste.overflowRiskBins} smart collection bin(s) exceeded 85% capacity. Priority dispatch advised.`,
        waste.avgFillPercentage,
        85.0,
        timeIso
      );
    }
  }
}

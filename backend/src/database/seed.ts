import { getDb } from './db';

export function seedDatabase(): void {
  const db = getDb();

  // Check if zones exist
  const existingZones = db.prepare('SELECT COUNT(*) as count FROM zones').get() as { count: number };
  if (existingZones && existingZones.count > 0) {
    console.log('Database already seeded. Skipping initial seed.');
    return;
  }

  console.log('Seeding Bengaluru, India zones, sensors, smart bins, and 7-day historical telemetry...');

  // 1. Bengaluru Zones / Wards
  const zones = [
    {
      id: 'zone-1',
      name: 'Indiranagar',
      code: 'BLR-IND',
      type: 'residential',
      lat: 12.9784,
      lng: 77.6408,
      population: 145000,
      area_sqkm: 4.5,
      target_aqi: 50,
      day_noise_limit: 55.0,
      night_noise_limit: 45.0
    },
    {
      id: 'zone-2',
      name: 'Koramangala',
      code: 'BLR-KRM',
      type: 'mixed',
      lat: 12.9352,
      lng: 77.6245,
      population: 192000,
      area_sqkm: 5.8,
      target_aqi: 60,
      day_noise_limit: 60.0,
      night_noise_limit: 50.0
    },
    {
      id: 'zone-3',
      name: 'Whitefield IT Corridor',
      code: 'BLR-WFD',
      type: 'commercial',
      lat: 12.9698,
      lng: 77.7500,
      population: 265000,
      area_sqkm: 12.4,
      target_aqi: 65,
      day_noise_limit: 65.0,
      night_noise_limit: 55.0
    },
    {
      id: 'zone-4',
      name: 'Peenya Industrial Area',
      code: 'BLR-PNY',
      type: 'industrial',
      lat: 13.0285,
      lng: 77.5197,
      population: 98000,
      area_sqkm: 9.2,
      target_aqi: 80,
      day_noise_limit: 75.0,
      night_noise_limit: 70.0
    },
    {
      id: 'zone-5',
      name: 'Cubbon Park & Lalbagh Belt',
      code: 'BLR-CBP',
      type: 'green_park',
      lat: 12.9763,
      lng: 77.5929,
      population: 24000,
      area_sqkm: 4.2,
      target_aqi: 35,
      day_noise_limit: 50.0,
      night_noise_limit: 40.0
    }
  ];

  const insertZone = db.prepare(`
    INSERT INTO zones (id, name, code, type, lat, lng, population, area_sqkm, target_aqi, day_noise_limit, night_noise_limit)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const z of zones) {
    insertZone.run(z.id, z.name, z.code, z.type, z.lat, z.lng, z.population, z.area_sqkm, z.target_aqi, z.day_noise_limit, z.night_noise_limit);
  }

  // 2. Sensors
  const insertSensor = db.prepare(`
    INSERT INTO sensors (id, zone_id, type, name, lat, lng, status, battery, last_ping)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const sensorTypes = [
    { type: 'air_quality', name: 'KSPCB Air Quality Node' },
    { type: 'sound_meter', name: 'Acoustic Decibel Sensor' },
    { type: 'energy_meter', name: 'BESCOM Smart Grid Meter' },
    { type: 'waste_bin', name: 'BBMP Ultrasonic Waste Hub' },
    { type: 'weather_station', name: 'Microclimate Weather Station' }
  ];

  const now = new Date();

  for (const z of zones) {
    sensorTypes.forEach((st) => {
      const sensorId = `sensor-${z.id}-${st.type}`;
      const latOffset = (Math.random() - 0.5) * 0.006;
      const lngOffset = (Math.random() - 0.5) * 0.006;
      insertSensor.run(
        sensorId,
        z.id,
        st.type,
        `${z.name} ${st.name}`,
        z.lat + latOffset,
        z.lng + lngOffset,
        'active',
        91 + Math.floor(Math.random() * 9),
        now.toISOString()
      );
    });
  }

  // 3. Smart Bins
  const insertBin = db.prepare(`
    INSERT INTO smart_bins (id, zone_id, bin_code, category, fill_percentage, battery, lat, lng, last_emptied)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const categories = ['organic', 'recyclable', 'hazardous', 'general'];
  let binCount = 1;
  for (const z of zones) {
    for (let i = 0; i < 4; i++) {
      const cat = categories[i % categories.length];
      const binId = `bin-${z.id}-${i + 1}`;
      const binCode = `BBMP-${z.code.split('-')[1]}-${(binCount++).toString().padStart(3, '0')}`;
      const fill = Math.floor(28 + Math.random() * 62);
      const latOff = (Math.random() - 0.5) * 0.008;
      const lngOff = (Math.random() - 0.5) * 0.008;
      const emptiedHoursAgo = Math.floor(Math.random() * 36);
      const emptiedAt = new Date(now.getTime() - emptiedHoursAgo * 3600000).toISOString();

      insertBin.run(binId, z.id, binCode, cat, fill, 84 + Math.floor(Math.random() * 16), z.lat + latOff, z.lng + lngOff, emptiedAt);
    }
  }

  // 4. Initial Bengaluru Alerts
  const insertAlert = db.prepare(`
    INSERT INTO alerts (id, zone_id, domain, severity, title, message, metric_value, threshold, timestamp, resolved)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertAlert.run(
    'alert-1',
    'zone-4',
    'air',
    'warning',
    'Elevated PM2.5 in Peenya Industrial Area',
    'Particulate matter PM2.5 reached 62.4 µg/m³ near Tumkur Road industrial corridor.',
    62.4,
    40.0,
    new Date(now.getTime() - 22 * 60000).toISOString(),
    0
  );

  insertAlert.run(
    'alert-2',
    'zone-3',
    'waste',
    'critical',
    'BBMP Smart Bin Overflow Alert (Whitefield IT Corridor)',
    'Recyclable bin BBMP-WFD-010 near ITPL Main Rd reached 92% capacity. Dispatch queued.',
    92.0,
    85.0,
    new Date(now.getTime() - 10 * 60000).toISOString(),
    0
  );

  insertAlert.run(
    'alert-3',
    'zone-2',
    'noise',
    'warning',
    'Evening Traffic Acoustic Surge (Koramangala)',
    'Sound level registered 67.8 dB near Inner Ring Road junction exceeding the 60 dB threshold.',
    67.8,
    60.0,
    new Date(now.getTime() - 35 * 60000).toISOString(),
    0
  );

  // 5. Prepopulate 7 days of historical hourly readings (168 timestamps)
  const insertTelemetry = db.prepare(`
    INSERT INTO telemetry_readings (zone_id, sensor_id, domain, timestamp, metrics, source)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertSnapshot = db.prepare(`
    INSERT INTO sustainability_snapshots (zone_id, timestamp, overall_score, air_score, noise_score, energy_score, waste_score, carbon_kg_co2e, renewable_pct, diversion_pct)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const hoursToSeed = 168; // 7 days
  const baseTime = now.getTime();

  for (let h = hoursToSeed; h >= 0; h--) {
    const timePoint = new Date(baseTime - h * 3600000);
    const hourOfDay = timePoint.getHours();
    const timeIso = timePoint.toISOString();

    const isRushHour = (hourOfDay >= 8 && hourOfDay <= 11) || (hourOfDay >= 17 && hourOfDay <= 20);
    const isMidday = hourOfDay >= 10 && hourOfDay <= 15;
    const isNight = hourOfDay >= 23 || hourOfDay <= 5;

    let cityAirScoreSum = 0;
    let cityNoiseScoreSum = 0;
    let cityEnergyScoreSum = 0;
    let cityWasteScoreSum = 0;
    let cityCarbonSum = 0;
    let cityRenewableSum = 0;
    let cityDiversionSum = 0;

    for (const z of zones) {
      const zoneMod = z.type === 'industrial' ? 1.4 : z.type === 'green_park' ? 0.55 : z.type === 'commercial' ? 1.15 : 1.0;

      // 1. Air Quality
      const baseAqi = z.type === 'green_park' ? 28 : z.type === 'industrial' ? 78 : 54;
      const rushBonus = isRushHour ? 24 : 0;
      const noiseVariation = (Math.sin(h / 3) * 6) + (Math.random() * 5);
      const aqi = Math.max(18, Math.round(baseAqi + rushBonus + noiseVariation));
      const pm25 = parseFloat((aqi * 0.44 + (Math.random() * 2)).toFixed(1));
      const pm10 = parseFloat((pm25 * 1.85 + (Math.random() * 4)).toFixed(1));
      const no2 = parseFloat((isRushHour ? 40 + Math.random() * 14 : 20 + Math.random() * 10).toFixed(1));
      const o3 = parseFloat((isMidday ? 52 + Math.random() * 15 : 26 + Math.random() * 10).toFixed(1));
      const co2 = Math.round(420 + (isRushHour ? 48 : 15) * zoneMod + Math.random() * 15);
      // Bengaluru pleasant tropical savanna microclimate (19C - 29C)
      const temp = parseFloat((23.5 + Math.sin((hourOfDay - 6) / 24 * 2 * Math.PI) * 5.2 + (Math.random() - 0.5)).toFixed(1));
      const humidity = Math.round(62 + Math.cos((hourOfDay - 6) / 24 * 2 * Math.PI) * 18 + Math.random() * 5);

      const airMetrics = {
        aqi,
        pm25,
        pm10,
        no2,
        o3,
        co2,
        temperature: temp,
        humidity,
        windSpeed: parseFloat((3.2 + Math.random() * 4.5).toFixed(1)),
        dominantPollutant: pm25 > 35 ? 'PM2.5' : (o3 > 50 ? 'O3' : 'NO2')
      };

      insertTelemetry.run(z.id, `sensor-${z.id}-air_quality`, 'air', timeIso, JSON.stringify(airMetrics), 'SIMULATED');

      // 2. Noise Levels
      const baseDb = isNight ? (z.night_noise_limit - 5) : (z.day_noise_limit - 3);
      const trafficSpike = isRushHour ? 9.5 : 0;
      const currentDb = parseFloat((baseDb + trafficSpike + (Math.random() * 5 - 2.5)).toFixed(1));
      const peakDb = parseFloat((currentDb + 7 + Math.random() * 7).toFixed(1));
      const noiseMetrics = {
        avgDb: currentDb,
        peakDb,
        limitDb: isNight ? z.night_noise_limit : z.day_noise_limit,
        isNight,
        status: currentDb > (isNight ? z.night_noise_limit : z.day_noise_limit) ? 'breach' : 'compliant'
      };

      insertTelemetry.run(z.id, `sensor-${z.id}-sound_meter`, 'noise', timeIso, JSON.stringify(noiseMetrics), 'SIMULATED');

      // 3. Energy Analytics (BESCOM + Rooftop Solar)
      const solarPotential = isMidday ? Math.max(0, Math.sin((hourOfDay - 6) / 12 * Math.PI)) : 0;
      const solarGen = parseFloat((solarPotential * 340 * z.area_sqkm * (z.type === 'green_park' ? 0.3 : 1)).toFixed(1));
      const baseDemand = 420 + (z.population / 220);
      const demandPeak = isRushHour || (hourOfDay >= 18 && hourOfDay <= 21) ? 290 : 0;
      const gridDemand = parseFloat((baseDemand + demandPeak + (Math.random() * 40 - 20)).toFixed(1));
      const totalKwh = parseFloat((gridDemand + solarGen).toFixed(1));
      const renewablePct = parseFloat(((solarGen / Math.max(totalKwh, 1)) * 100).toFixed(1));
      const gridIntensityGco2 = 290 - (renewablePct * 1.8);
      const carbonKgCo2e = parseFloat(((gridDemand * gridIntensityGco2) / 1000).toFixed(1));

      const energyMetrics = {
        gridDemandKwh: gridDemand,
        solarGenKwh: solarGen,
        totalKwh,
        renewablePct: Math.min(100, Math.max(12, renewablePct)),
        carbonIntensityGco2: Math.round(gridIntensityGco2),
        carbonKgCo2e,
        peakHour: hourOfDay === 19
      };

      insertTelemetry.run(z.id, `sensor-${z.id}-energy_meter`, 'energy', timeIso, JSON.stringify(energyMetrics), 'SIMULATED');

      // 4. Waste Management
      const organicFill = Math.min(95, Math.max(18, Math.round(46 + Math.sin(h / 12) * 24 + Math.random() * 10)));
      const recyclableFill = Math.min(95, Math.max(15, Math.round(42 + Math.cos(h / 12) * 22 + Math.random() * 10)));
      const hazardousFill = Math.min(60, Math.max(5, Math.round(18 + Math.random() * 14)));
      const generalFill = Math.min(95, Math.max(20, Math.round(54 + Math.sin(h / 10) * 20 + Math.random() * 10)));
      const avgFill = parseFloat(((organicFill + recyclableFill + hazardousFill + generalFill) / 4).toFixed(1));
      const totalVolumeKg = Math.round(2100 * z.area_sqkm + (Math.random() * 350));
      const divertedKg = Math.round(totalVolumeKg * (0.61 + (z.type === 'residential' ? 0.09 : -0.04)));
      const diversionRate = parseFloat(((divertedKg / totalVolumeKg) * 100).toFixed(1));

      const wasteMetrics = {
        avgFillPercentage: avgFill,
        diversionRatePct: diversionRate,
        totalVolumeKg,
        divertedKg,
        segregation: {
          organicPct: 42,
          recyclablePct: 29,
          hazardousPct: 3,
          generalPct: 26
        },
        collectionRoutesActive: 4,
        overflowRiskBins: avgFill > 78 ? 2 : 0
      };

      insertTelemetry.run(z.id, `sensor-${z.id}-waste_bin`, 'waste', timeIso, JSON.stringify(wasteMetrics), 'SIMULATED');

      const airScore = Math.max(0, Math.min(100, Math.round(100 - (aqi > 50 ? (aqi - 50) * 0.7 : 0))));
      const excessDb = Math.max(0, currentDb - (isNight ? z.night_noise_limit : z.day_noise_limit));
      const noiseScore = Math.max(0, Math.min(100, Math.round(100 - (excessDb * 4.5))));
      const energyScore = Math.max(0, Math.min(100, Math.round((energyMetrics.renewablePct * 0.6) + Math.max(0, 100 - (gridIntensityGco2 / 4)) * 0.4)));
      const wasteScore = Math.max(0, Math.min(100, Math.round((diversionRate * 0.7) + (100 - avgFill) * 0.3)));

      cityAirScoreSum += airScore;
      cityNoiseScoreSum += noiseScore;
      cityEnergyScoreSum += energyScore;
      cityWasteScoreSum += wasteScore;
      cityCarbonSum += carbonKgCo2e;
      cityRenewableSum += energyMetrics.renewablePct;
      cityDiversionSum += diversionRate;
    }

    const zoneCount = zones.length;
    const cityOverall = parseFloat(((cityAirScoreSum * 0.30 + cityNoiseScoreSum * 0.20 + cityEnergyScoreSum * 0.25 + cityWasteScoreSum * 0.25) / zoneCount).toFixed(1));

    insertSnapshot.run(
      null,
      timeIso,
      cityOverall,
      parseFloat((cityAirScoreSum / zoneCount).toFixed(1)),
      parseFloat((cityNoiseScoreSum / zoneCount).toFixed(1)),
      parseFloat((cityEnergyScoreSum / zoneCount).toFixed(1)),
      parseFloat((cityWasteScoreSum / zoneCount).toFixed(1)),
      parseFloat(cityCarbonSum.toFixed(1)),
      parseFloat((cityRenewableSum / zoneCount).toFixed(1)),
      parseFloat((cityDiversionSum / zoneCount).toFixed(1))
    );
  }

  console.log('Bengaluru seeding completed successfully!');
}

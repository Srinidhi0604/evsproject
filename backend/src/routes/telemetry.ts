import { Router, Request, Response } from 'express';
import { getDb } from '../database/db';
import { broadcastSse } from '../sse';
import { fetchLiveAirQuality, fetchLiveWeather, fetchLiveGridEnergy } from '../services/externalApis';
import { calculateSustainabilityScore } from '../services/sustainability';

export const telemetryRouter = Router();

// GET /api/v1/telemetry/latest
telemetryRouter.get('/latest', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const zones = db.prepare('SELECT * FROM zones').all() as any[];

    const zoneSnapshots = zones.map(z => {
      // Get latest reading for each domain
      const domains = ['air', 'noise', 'energy', 'waste'];
      const domainData: Record<string, any> = {};

      for (const d of domains) {
        const row = db.prepare(`
          SELECT * FROM telemetry_readings 
          WHERE zone_id = ? AND domain = ? 
          ORDER BY timestamp DESC LIMIT 1
        `).get(z.id, d) as any;

        if (row) {
          domainData[d] = {
            ...JSON.parse(row.metrics),
            source: row.source,
            timestamp: row.timestamp
          };
        }
      }

      return {
        zoneId: z.id,
        zoneName: z.name,
        code: z.code,
        type: z.type,
        lat: z.lat,
        lng: z.lng,
        ...domainData
      };
    });

    // Get latest citywide sustainability snapshot
    const citySnapshot = db.prepare(`
      SELECT * FROM sustainability_snapshots 
      WHERE zone_id IS NULL 
      ORDER BY timestamp DESC LIMIT 1
    `).get() as any;

    res.json({
      success: true,
      data: {
        citywide: citySnapshot || null,
        zones: zoneSnapshots
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/v1/telemetry/history
telemetryRouter.get('/history', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { timeRange = '24h', domain = 'all', zoneId } = req.query;

    let hoursLimit = 24;
    if (timeRange === '7d') hoursLimit = 168;
    else if (timeRange === '30d') hoursLimit = 720;

    const cutoffDate = new Date(Date.now() - hoursLimit * 3600000).toISOString();

    let query = `
      SELECT id, zone_id, sensor_id, domain, timestamp, metrics, source 
      FROM telemetry_readings 
      WHERE timestamp >= ?
    `;
    const params: any[] = [cutoffDate];

    if (zoneId) {
      query += ` AND zone_id = ?`;
      params.push(zoneId);
    }

    if (domain !== 'all') {
      query += ` AND domain = ?`;
      params.push(domain);
    }

    query += ` ORDER BY timestamp ASC`;

    const rawRows = db.prepare(query).all(...params) as any[];

    // Parse JSON metrics
    const rows = rawRows.map(r => ({
      ...r,
      metrics: JSON.parse(r.metrics)
    }));

    // Also fetch historical sustainability snapshots
    const snapshots = db.prepare(`
      SELECT * FROM sustainability_snapshots 
      WHERE timestamp >= ? AND zone_id IS NULL 
      ORDER BY timestamp ASC
    `).all(cutoffDate);

    res.json({
      success: true,
      data: {
        timeRange,
        readingsCount: rows.length,
        readings: rows,
        sustainabilityHistory: snapshots
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/telemetry/ingest (IoT Edge Device Webhook)
telemetryRouter.post('/ingest', (req: Request, res: Response) => {
  try {
    const { zoneId, sensorId, domain, metrics, hardwareId, battery } = req.body;

    if (!zoneId || !domain || !metrics) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: zoneId, domain, and metrics are mandatory.'
      });
    }

    const db = getDb();
    const timestamp = req.body.timestamp || new Date().toISOString();

    // Verify zone exists
    const zone = db.prepare('SELECT id, name FROM zones WHERE id = ?').get(zoneId);
    if (!zone) {
      return res.status(404).json({ success: false, error: `Zone ${zoneId} not found.` });
    }

    // Insert reading
    const insert = db.prepare(`
      INSERT INTO telemetry_readings (zone_id, sensor_id, domain, timestamp, metrics, source)
      VALUES (?, ?, ?, ?, ?, 'IOT_WEBHOOK')
    `);

    const result = insert.run(
      zoneId,
      sensorId || `ext-${domain}-${hardwareId || 'edge'}`,
      domain,
      timestamp,
      JSON.stringify(metrics)
    );

    // Update sensor last ping and battery if provided
    if (sensorId) {
      db.prepare(`
        UPDATE sensors 
        SET last_ping = ?, battery = COALESCE(?, battery) 
        WHERE id = ?
      `).run(timestamp, battery ?? null, sensorId);
    }

    // Broadcast ingestion event
    broadcastSse('iot_ingest', {
      zoneId,
      sensorId,
      domain,
      timestamp,
      metrics,
      source: 'IOT_WEBHOOK'
    });

    res.status(201).json({
      success: true,
      message: 'IoT telemetry ingested successfully',
      readingId: Number(result.lastInsertRowid)
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function reverseGeocodeName(lat: number, lng: number): Promise<string> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14`,
      {
        headers: { 'User-Agent': 'EcoPulse-Bengaluru-Monitor/1.0' },
        signal: controller.signal
      }
    );
    clearTimeout(timeout);
    if (res.ok) {
      const json: any = await res.json();
      const addr = json.address || {};
      const area = addr.suburb || addr.neighbourhood || addr.city_district || addr.town || addr.village;
      const city = addr.city || addr.state_district || addr.state;
      if (area && city) return `${area}, ${city}`;
      if (area || city) return area || city;
    }
  } catch {
    // Fallback to coordinate label
  }
  return `Live Location (${lat.toFixed(3)}°, ${lng.toFixed(3)}°)`;
}

// GET /api/v1/telemetry/live-location?lat=12.9716&lng=77.5946
telemetryRouter.get('/live-location', async (req: Request, res: Response) => {
  try {
    const lat = parseFloat(req.query.lat as string);
    const lng = parseFloat(req.query.lng as string);

    if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({
        success: false,
        error: 'Valid lat and lng query parameters are required.'
      });
    }

    const db = getDb();
    const [liveAir, liveWeather, liveGrid, locationName] = await Promise.all([
      fetchLiveAirQuality(lat, lng),
      fetchLiveWeather(lat, lng),
      fetchLiveGridEnergy('IN-SO'),
      reverseGeocodeName(lat, lng)
    ]);

    // Find nearest monitored ward for local CPCB noise/waste baseline
    const zones = db.prepare('SELECT * FROM zones').all() as any[];
    let nearestZone = zones[0];
    let minDistanceKm = Infinity;
    for (const z of zones) {
      const d = haversineKm(lat, lng, z.lat, z.lng);
      if (d < minDistanceKm) {
        minDistanceKm = d;
        nearestZone = z;
      }
    }

    const now = new Date();
    const hour = now.getHours();
    const isNight = hour >= 22 || hour <= 5;
    const isRushHour = (hour >= 8 && hour <= 11) || (hour >= 17 && hour <= 20);

    // Nearest ward latest noise & waste readings
    const noiseRow = nearestZone
      ? (db.prepare("SELECT metrics, source FROM telemetry_readings WHERE zone_id = ? AND domain = 'noise' ORDER BY timestamp DESC LIMIT 1").get(nearestZone.id) as any)
      : null;
    const wasteRow = nearestZone
      ? (db.prepare("SELECT metrics, source FROM telemetry_readings WHERE zone_id = ? AND domain = 'waste' ORDER BY timestamp DESC LIMIT 1").get(nearestZone.id) as any)
      : null;

    const noiseMetrics = noiseRow
      ? { ...JSON.parse(noiseRow.metrics), source: noiseRow.source }
      : {
          avgDb: isNight ? 46.5 : isRushHour ? 61.2 : 54.0,
          peakDb: 66.5,
          limitDb: isNight ? 45 : 55,
          isNight,
          status: 'compliant',
          source: 'SIMULATED'
        };

    const wasteMetrics = wasteRow
      ? { ...JSON.parse(wasteRow.metrics), source: wasteRow.source }
      : {
          avgFillPercentage: 48,
          diversionRatePct: 64.5,
          totalVolumeKg: 2400,
          divertedKg: 1548,
          segregation: { organicPct: 42, recyclablePct: 29, hazardousPct: 3, generalPct: 26 },
          collectionRoutesActive: 4,
          overflowRiskBins: 0,
          source: 'SIMULATED'
        };

    // Physics-based solar PV for this exact coordinate's real irradiance
    const irradianceRatio = Math.max(0, liveWeather.shortwaveRadiationWm2 / 1000);
    const solarGenKwh = parseFloat((420 * 4.5 * irradianceRatio * 0.82).toFixed(1));
    const gridDemandKwh = parseFloat((480 + (isRushHour ? 190 : 0)).toFixed(1));
    const totalKwh = parseFloat((gridDemandKwh + solarGenKwh).toFixed(1));
    const renewablePct = Math.max(
      liveGrid.renewablePct,
      parseFloat(((solarGenKwh / Math.max(1, totalKwh)) * 100).toFixed(1))
    );
    const carbonIntensityGco2 =
      liveGrid.source === 'LIVE_API' ? liveGrid.carbonIntensityGco2 : Math.round(480 - renewablePct * 3.1);
    const carbonKgCo2e = parseFloat(((gridDemandKwh * carbonIntensityGco2) / 1000).toFixed(1));

    const energyMetrics = {
      gridDemandKwh,
      solarGenKwh,
      totalKwh,
      renewablePct,
      carbonIntensityGco2,
      carbonKgCo2e,
      peakHour: isRushHour,
      source: liveGrid.source
    };

    const airMetrics = {
      aqi: liveAir.aqi,
      pm25: liveAir.pm25,
      pm10: liveAir.pm10,
      no2: liveAir.no2,
      o3: liveAir.o3,
      co2: liveAir.co2,
      temperature: liveWeather.temperature,
      humidity: liveWeather.humidity,
      windSpeed: liveWeather.windSpeed,
      dominantPollutant: liveAir.dominantPollutant,
      source: liveAir.source
    };

    const sustainability = calculateSustainabilityScore({
      aqi: airMetrics.aqi,
      pm25: airMetrics.pm25,
      avgDb: noiseMetrics.avgDb,
      isNight: !!noiseMetrics.isNight,
      nightLimit: nearestZone?.night_noise_limit ?? 45,
      dayLimit: nearestZone?.day_noise_limit ?? 55,
      renewablePct: energyMetrics.renewablePct,
      carbonIntensityGco2: energyMetrics.carbonIntensityGco2,
      gridDemandKwh: energyMetrics.gridDemandKwh,
      diversionRatePct: wasteMetrics.diversionRatePct,
      avgFillPercentage: wasteMetrics.avgFillPercentage
    });

    res.json({
      success: true,
      data: {
        locationName,
        lat,
        lng,
        nearestWard: nearestZone ? { id: nearestZone.id, name: nearestZone.name, distanceKm: parseFloat(minDistanceKm.toFixed(1)) } : null,
        timestamp: now.toISOString(),
        air: airMetrics,
        noise: noiseMetrics,
        energy: energyMetrics,
        waste: wasteMetrics,
        sustainability
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/v1/telemetry/forecast?lat=12.9716&lng=77.5946
telemetryRouter.get('/forecast', async (req: Request, res: Response) => {
  try {
    const lat = parseFloat((req.query.lat as string) || '12.9716');
    const lng = parseFloat((req.query.lng as string) || '77.5946');

    const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&hourly=pm2_5,us_aqi&forecast_days=1`;
    const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&hourly=temperature_2m,shortwave_radiation&forecast_days=1`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const [aqRes, wxRes] = await Promise.all([
      fetch(aqUrl, { signal: controller.signal }),
      fetch(wxUrl, { signal: controller.signal })
    ]);
    clearTimeout(timeout);

    if (aqRes.ok && wxRes.ok) {
      const aqJson: any = await aqRes.json();
      const wxJson: any = await wxRes.json();
      const times: string[] = aqJson.hourly?.time || [];
      const hours = times.slice(0, 24).map((t, i) => ({
        time: new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        hour: new Date(t).getHours(),
        aqi: aqJson.hourly.us_aqi?.[i] ?? 42,
        pm25: aqJson.hourly.pm2_5?.[i] ?? 14,
        temp: wxJson.hourly.temperature_2m?.[i] ?? 24,
        solarWm2: wxJson.hourly.shortwave_radiation?.[i] ?? 0
      }));
      return res.json({ success: true, source: 'LIVE_API', data: hours });
    }
  } catch {
    // Fallback below
  }

  // Fallback 24h forecast
  const fallback = Array.from({ length: 24 }).map((_, i) => ({
    time: `${String(i).padStart(2, '0')}:00`,
    hour: i,
    aqi: i >= 8 && i <= 11 ? 58 : i >= 18 && i <= 21 ? 64 : 36,
    pm25: i >= 8 && i <= 11 ? 22 : 13,
    temp: parseFloat((21 + Math.sin(((i - 6) / 24) * 2 * Math.PI) * 5).toFixed(1)),
    solarWm2: i >= 7 && i <= 17 ? Math.round(Math.sin(((i - 6) / 12) * Math.PI) * 780) : 0
  }));
  res.json({ success: true, source: 'SIMULATED', data: fallback });
});

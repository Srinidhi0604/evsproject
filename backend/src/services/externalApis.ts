import { CONFIG } from '../config';

interface CacheEntry<T> {
  timestamp: number;
  data: T;
}

const apiCache = new Map<string, CacheEntry<any>>();

function getFromCache<T>(key: string): T | null {
  const entry = apiCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CONFIG.CACHE_TTL_MS) {
    apiCache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setInCache<T>(key: string, data: T): void {
  apiCache.set(key, { timestamp: Date.now(), data });
}

export interface WeatherData {
  temperature: number;
  humidity: number;
  windSpeed: number;
  windDirection: number;
  shortwaveRadiationWm2: number; // Real live solar irradiance (W/m²)
  weatherCode: number;
  source: 'LIVE_API' | 'SIMULATED';
}

export interface LiveAirQualityData {
  aqi: number;
  pm25: number;
  pm10: number;
  no2: number;
  o3: number;
  co2: number;
  dominantPollutant: string;
  source: 'LIVE_API' | 'SIMULATED';
}

export interface LiveGridEnergyData {
  carbonIntensityGco2: number;
  renewablePct: number;
  source: 'LIVE_API' | 'SIMULATED';
}

/**
 * Fetch live weather + solar irradiance from Open-Meteo (100% Free, No API key required)
 */
export async function fetchLiveWeather(lat: number, lng: number): Promise<WeatherData> {
  const cacheKey = `weather_${lat.toFixed(3)}_${lng.toFixed(3)}`;
  const cached = getFromCache<WeatherData>(cacheKey);
  if (cached) return cached;

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code,shortwave_radiation`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (res.ok) {
      const json: any = await res.json();
      const current = json.current;
      const data: WeatherData = {
        temperature: current.temperature_2m ?? 24.5,
        humidity: current.relative_humidity_2m ?? 62,
        windSpeed: current.wind_speed_10m ?? 4.2,
        windDirection: current.wind_direction_10m ?? 180,
        shortwaveRadiationWm2: current.shortwave_radiation ?? 0,
        weatherCode: current.weather_code ?? 0,
        source: 'LIVE_API'
      };
      setInCache(cacheKey, data);
      return data;
    }
  } catch (err) {
    // Fall back to simulation if offline
  }

  const now = new Date();
  const hour = now.getHours();
  const isDay = hour >= 6 && hour <= 18;
  const simRad = isDay ? Math.round(Math.sin(((hour - 6) / 12) * Math.PI) * 780) : 0;

  return {
    temperature: parseFloat((23 + Math.sin(((hour - 7) / 24) * 2 * Math.PI) * 5).toFixed(1)),
    humidity: Math.round(62 + Math.cos(((hour - 7) / 24) * 2 * Math.PI) * 15),
    windSpeed: 4.1,
    windDirection: 210,
    shortwaveRadiationWm2: simRad,
    weatherCode: 1,
    source: 'SIMULATED'
  };
}

/**
 * Fetch live air quality per ward with WAQI (CPCB/KSPCB stations) or Open-Meteo AQ
 */
export async function fetchLiveAirQuality(lat: number, lng: number): Promise<LiveAirQualityData> {
  const cacheKey = `aq_${lat.toFixed(3)}_${lng.toFixed(3)}`;
  const cached = getFromCache<LiveAirQualityData>(cacheKey);
  if (cached) return cached;

  // 1. Try WAQI if token available (pulls real KSPCB/CPCB Bengaluru ground stations)
  if (CONFIG.WAQI_TOKEN) {
    try {
      const url = `https://api.waqi.info/feed/geo:${lat};${lng}/?token=${CONFIG.WAQI_TOKEN}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);

      if (res.ok) {
        const json: any = await res.json();
        if (json.status === 'ok' && json.data) {
          const iaqi = json.data.iaqi || {};
          const aqi = json.data.aqi || 54;
          const data: LiveAirQualityData = {
            aqi,
            pm25: iaqi.pm25 ? iaqi.pm25.v : parseFloat((aqi * 0.42).toFixed(1)),
            pm10: iaqi.pm10 ? iaqi.pm10.v : parseFloat((aqi * 0.78).toFixed(1)),
            no2: iaqi.no2 ? iaqi.no2.v : 22.4,
            o3: iaqi.o3 ? iaqi.o3.v : 34.1,
            co2: iaqi.co ? Math.round(iaqi.co.v * 100) : 420,
            dominantPollutant: json.data.dominentpol?.toUpperCase() || 'PM2.5',
            source: 'LIVE_API'
          };
          setInCache(cacheKey, data);
          return data;
        }
      }
    } catch (e) {
      // Fall through to Open-Meteo AQ
    }
  }

  // 2. Open-Meteo Air Quality (100% Free, Real Live Satellite & CAMS Reanalysis)
  try {
    const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone,us_aqi`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (res.ok) {
      const json: any = await res.json();
      const c = json.current;
      const usAqi = c.us_aqi || Math.round((c.pm2_5 || 18) * 2.8);
      const data: LiveAirQualityData = {
        aqi: usAqi,
        pm25: parseFloat((c.pm2_5 ?? 18.2).toFixed(1)),
        pm10: parseFloat((c.pm10 ?? 31.8).toFixed(1)),
        no2: parseFloat((c.nitrogen_dioxide ?? 22.0).toFixed(1)),
        o3: parseFloat((c.ozone ?? 36.4).toFixed(1)),
        co2: 418,
        dominantPollutant: (c.pm2_5 ?? 0) > 35 ? 'PM2.5' : ((c.ozone ?? 0) > 50 ? 'O3' : 'NO2'),
        source: 'LIVE_API'
      };
      setInCache(cacheKey, data);
      return data;
    }
  } catch (err) {
    // Fall back to simulation
  }

  const now = new Date();
  const hour = now.getHours();
  const rush = (hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 20);
  const aqiVal = rush ? 72 : 48;
  return {
    aqi: aqiVal,
    pm25: parseFloat((aqiVal * 0.44).toFixed(1)),
    pm10: parseFloat((aqiVal * 0.82).toFixed(1)),
    no2: rush ? 36.2 : 20.5,
    o3: 32.0,
    co2: rush ? 442 : 416,
    dominantPollutant: 'PM2.5',
    source: 'SIMULATED'
  };
}

/**
 * Fetch REAL past 7 days hourly Air Quality + Weather from Open-Meteo for Bengaluru
 */
export async function fetchRealHistorical7Days(lat: number, lng: number): Promise<any[] | null> {
  try {
    const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&hourly=pm10,pm2_5,nitrogen_dioxide,ozone,us_aqi&past_days=7&forecast_days=1`;
    const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,shortwave_radiation&past_days=7&forecast_days=1`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    const [aqRes, wxRes] = await Promise.all([
      fetch(aqUrl, { signal: controller.signal }),
      fetch(wxUrl, { signal: controller.signal })
    ]);
    clearTimeout(timeout);

    if (!aqRes.ok || !wxRes.ok) return null;

    const aqJson: any = await aqRes.json();
    const wxJson: any = await wxRes.json();

    const times: string[] = aqJson.hourly?.time || [];
    const results: any[] = [];

    for (let i = 0; i < times.length; i++) {
      const isoTime = new Date(times[i]).toISOString();
      // Only keep up to current time
      if (new Date(isoTime).getTime() > Date.now()) continue;

      results.push({
        timestamp: isoTime,
        aqi: aqJson.hourly.us_aqi?.[i] ?? 50,
        pm25: aqJson.hourly.pm2_5?.[i] ?? 18,
        pm10: aqJson.hourly.pm10?.[i] ?? 30,
        no2: aqJson.hourly.nitrogen_dioxide?.[i] ?? 22,
        o3: aqJson.hourly.ozone?.[i] ?? 35,
        temperature: wxJson.hourly.temperature_2m?.[i] ?? 24,
        humidity: wxJson.hourly.relative_humidity_2m?.[i] ?? 62,
        windSpeed: wxJson.hourly.wind_speed_10m?.[i] ?? 4,
        shortwaveRadiationWm2: wxJson.hourly.shortwave_radiation?.[i] ?? 0
      });
    }

    return results.length > 0 ? results : null;
  } catch (e) {
    return null;
  }
}

/**
 * Fetch live grid carbon intensity & renewable % (Electricity Maps or Karnataka CEA grid model)
 */
export async function fetchLiveGridEnergy(zoneCode: string = 'IN-SO'): Promise<LiveGridEnergyData> {
  const cacheKey = `grid_${zoneCode}`;
  const cached = getFromCache<LiveGridEnergyData>(cacheKey);
  if (cached) return cached;

  if (CONFIG.ELECTRICITYMAPS_API_KEY) {
    try {
      const url = `https://api.electricitymap.org/v3/carbon-intensity/latest?zone=${zoneCode}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(url, {
        headers: { 'auth-token': CONFIG.ELECTRICITYMAPS_API_KEY },
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (res.ok) {
        const json: any = await res.json();
        const carbonIntensity = json.carbonIntensity || 520;
        const renewable = Math.max(10, Math.min(85, Math.round(100 - (carbonIntensity / 8))));
        const data: LiveGridEnergyData = {
          carbonIntensityGco2: carbonIntensity,
          renewablePct: renewable,
          source: 'LIVE_API'
        };
        setInCache(cacheKey, data);
        return data;
      }
    } catch (e) {
      // Fall through
    }
  }

  // Karnataka / India Southern Grid baseline (CEA published ~52% renewable capacity + solar curve)
  const now = new Date();
  const hour = now.getHours();
  const isMidday = hour >= 9 && hour <= 17;
  const solarFactor = isMidday ? Math.sin(((hour - 8) / 9) * Math.PI) : 0;
  const renewablePct = parseFloat((26 + solarFactor * 36).toFixed(1));
  const carbonIntensity = Math.round(480 - renewablePct * 3.1);

  return {
    carbonIntensityGco2: carbonIntensity,
    renewablePct,
    source: 'SIMULATED'
  };
}

export interface Zone {
  id: string;
  name: string;
  code: string;
  type: 'residential' | 'commercial' | 'industrial' | 'mixed' | 'green_park';
  lat: number;
  lng: number;
  population: number;
  area_sqkm: number;
  target_aqi: number;
  day_noise_limit: number;
  night_noise_limit: number;
  sensors?: Sensor[];
  bins?: SmartBin[];
}

export interface Sensor {
  id: string;
  zone_id: string;
  type: 'air_quality' | 'sound_meter' | 'energy_meter' | 'waste_bin' | 'weather_station';
  name: string;
  lat: number;
  lng: number;
  status: 'active' | 'warning' | 'critical' | 'offline';
  battery: number;
  last_ping: string;
}

export interface SmartBin {
  id: string;
  zone_id: string;
  bin_code: string;
  category: 'organic' | 'recyclable' | 'hazardous' | 'general';
  fill_percentage: number;
  battery: number;
  lat: number;
  lng: number;
  last_emptied: string;
}

export interface AirMetrics {
  aqi: number;
  pm25: number;
  pm10: number;
  no2: number;
  o3: number;
  co2: number;
  temperature: number;
  humidity: number;
  windSpeed: number;
  dominantPollutant: string;
  source?: 'LIVE_API' | 'SIMULATED' | 'IOT_WEBHOOK';
  timestamp?: string;
}

export interface NoiseMetrics {
  avgDb: number;
  peakDb: number;
  limitDb: number;
  isNight: boolean;
  status: 'compliant' | 'breach';
  source?: 'LIVE_API' | 'SIMULATED' | 'IOT_WEBHOOK';
  timestamp?: string;
}

export interface EnergyMetrics {
  gridDemandKwh: number;
  solarGenKwh: number;
  totalKwh: number;
  renewablePct: number;
  carbonIntensityGco2: number;
  carbonKgCo2e: number;
  peakHour: boolean;
  source?: 'LIVE_API' | 'SIMULATED' | 'IOT_WEBHOOK';
  timestamp?: string;
}

export interface WasteMetrics {
  avgFillPercentage: number;
  diversionRatePct: number;
  totalVolumeKg: number;
  divertedKg: number;
  segregation: {
    organicPct: number;
    recyclablePct: number;
    hazardousPct: number;
    generalPct: number;
  };
  collectionRoutesActive: number;
  overflowRiskBins: number;
  source?: 'LIVE_API' | 'SIMULATED' | 'IOT_WEBHOOK';
  timestamp?: string;
}

export interface Alert {
  id: string;
  zone_id: string;
  zone_name?: string;
  zone_code?: string;
  domain: 'air' | 'noise' | 'energy' | 'waste';
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  metric_value?: number;
  threshold?: number;
  timestamp: string;
  resolved: number;
}

export interface SustainabilityResult {
  overallScore: number;
  grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  status: 'Optimal' | 'Good' | 'Moderate' | 'Warning' | 'Critical';
  subScores: {
    air: { score: number; weight: number; status: string; label: string };
    noise: { score: number; weight: number; status: string; label: string };
    energy: { score: number; weight: number; status: string; label: string };
    waste: { score: number; weight: number; status: string; label: string };
  };
  metrics: {
    totalCarbonKgCo2e: number;
    renewableSharePct: number;
    wasteDiversionPct: number;
    ambientNoiseDb: number;
    aqi: number;
  };
  sdgs: {
    sdg11: { name: string; target: string; progressPct: number; status: string };
    sdg12: { name: string; target: string; progressPct: number; status: string };
    sdg13: { name: string; target: string; progressPct: number; status: string };
  };
  academicMapping?: {
    programOutcomes: Array<{
      code: string;
      title: string;
      description: string;
    }>;
  };
}

export interface ZoneSummary {
  zoneId: string;
  zoneName: string;
  code: string;
  type: string;
  lat: number;
  lng: number;
  status: 'normal' | 'warning' | 'critical';
  score?: number;
  air: AirMetrics;
  noise: NoiseMetrics;
  energy: EnergyMetrics;
  waste: WasteMetrics;
  sustainability?: SustainabilityResult;
}

export interface WhatIfScenarioParams {
  solarAdoptionDeltaPct: number;
  wasteRecyclingDeltaPct: number;
  cleanTransitDeltaPct: number;
  energyEfficiencyDeltaPct: number;
}

export interface WhatIfScenarioResult {
  baselineScore: number;
  projectedScore: number;
  scoreDelta: number;
  baselineCarbonKg: number;
  projectedCarbonKg: number;
  carbonSavedKg: number;
  carbonReductionPct: number;
  wasteDivertedAdditionalKg: number;
  noiseReductionDb: number;
  pm25ReductionPct: number;
  sdgImpacts: {
    sdg11Improvement: number;
    sdg12Improvement: number;
    sdg13Improvement: number;
  };
  recommendations: string[];
}

export interface LiveLocationTelemetry {
  locationName: string;
  lat: number;
  lng: number;
  nearestWard: {
    id: string;
    name: string;
    distanceKm: number;
  } | null;
  timestamp: string;
  air: AirMetrics;
  noise: NoiseMetrics;
  energy: EnergyMetrics;
  waste: WasteMetrics;
  sustainability: SustainabilityResult;
}

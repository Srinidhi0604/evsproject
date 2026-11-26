export interface SustainabilityInputs {
  aqi: number;
  pm25: number;
  avgDb: number;
  isNight: boolean;
  nightLimit: number;
  dayLimit: number;
  renewablePct: number;
  carbonIntensityGco2: number;
  gridDemandKwh: number;
  diversionRatePct: number;
  avgFillPercentage: number;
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
}

export interface WhatIfScenarioParams {
  solarAdoptionDeltaPct: number;    // e.g. +20%
  wasteRecyclingDeltaPct: number;   // e.g. +15%
  cleanTransitDeltaPct: number;     // e.g. +25%
  energyEfficiencyDeltaPct: number; // e.g. +10%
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

/**
 * Compute the Multi-Attribute Community Sustainability Score (0-100)
 */
export function calculateSustainabilityScore(inputs: SustainabilityInputs): SustainabilityResult {
  // 1. Air Quality Sub-Score (Weight: 30%)
  // AQI <= 50 -> 100-90; AQI 51-100 -> 89-70; AQI 101-150 -> 69-45; AQI > 150 -> <45
  let airScore = 100;
  if (inputs.aqi <= 50) {
    airScore = 100 - (inputs.aqi / 50) * 10;
  } else if (inputs.aqi <= 100) {
    airScore = 90 - ((inputs.aqi - 50) / 50) * 20;
  } else if (inputs.aqi <= 150) {
    airScore = 70 - ((inputs.aqi - 100) / 50) * 25;
  } else {
    airScore = Math.max(10, 45 - ((inputs.aqi - 150) / 100) * 35);
  }
  airScore = parseFloat(airScore.toFixed(1));

  // 2. Noise Sub-Score (Weight: 20%)
  const threshold = inputs.isNight ? inputs.nightLimit : inputs.dayLimit;
  const excess = Math.max(0, inputs.avgDb - threshold);
  // Penalty of 4.5 points per dB breach above legal compliance threshold
  let noiseScore = Math.max(15, Math.min(100, 100 - (excess * 4.5)));
  noiseScore = parseFloat(noiseScore.toFixed(1));

  // 3. Energy Sub-Score (Weight: 25%)
  // Blends renewable % (60% weight) + carbon cleanliness (40% weight)
  const carbonCleanliness = Math.max(0, Math.min(100, 100 - (inputs.carbonIntensityGco2 / 4.5)));
  let energyScore = (inputs.renewablePct * 0.6) + (carbonCleanliness * 0.4);
  energyScore = parseFloat(Math.min(100, Math.max(10, energyScore)).toFixed(1));

  // 4. Waste Sub-Score (Weight: 25%)
  // Blends diversion rate (70% weight) + clean bin capacity headroom (30% weight)
  const binCapacityHeadroom = Math.max(0, 100 - inputs.avgFillPercentage);
  let wasteScore = (inputs.diversionRatePct * 0.7) + (binCapacityHeadroom * 0.3);
  wasteScore = parseFloat(Math.min(100, Math.max(10, wasteScore)).toFixed(1));

  // Weighted Total
  const overallScore = parseFloat((
    airScore * 0.30 +
    noiseScore * 0.20 +
    energyScore * 0.25 +
    wasteScore * 0.25
  ).toFixed(1));

  // Grade & Status
  let grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F' = 'B';
  let status: 'Optimal' | 'Good' | 'Moderate' | 'Warning' | 'Critical' = 'Good';

  if (overallScore >= 90) { grade = 'A+'; status = 'Optimal'; }
  else if (overallScore >= 80) { grade = 'A'; status = 'Good'; }
  else if (overallScore >= 65) { grade = 'B'; status = 'Moderate'; }
  else if (overallScore >= 50) { grade = 'C'; status = 'Warning'; }
  else { grade = 'F'; status = 'Critical'; }

  const totalCarbonKgCo2e = parseFloat(((inputs.gridDemandKwh * inputs.carbonIntensityGco2) / 1000).toFixed(1));

  // SDG progress mapping
  const sdg11Progress = Math.min(100, Math.round((airScore * 0.5) + (wasteScore * 0.5)));
  const sdg12Progress = Math.min(100, Math.round((inputs.diversionRatePct * 0.8) + (100 - inputs.avgFillPercentage) * 0.2));
  const sdg13Progress = Math.min(100, Math.round((energyScore * 0.7) + (airScore * 0.3)));

  return {
    overallScore,
    grade,
    status,
    subScores: {
      air: {
        score: airScore,
        weight: 0.30,
        status: airScore >= 80 ? 'Optimal' : airScore >= 60 ? 'Moderate' : 'Poor',
        label: 'Air Quality & Emissions'
      },
      noise: {
        score: noiseScore,
        weight: 0.20,
        status: noiseScore >= 80 ? 'Compliant' : noiseScore >= 60 ? 'Moderate' : 'Breach',
        label: 'Acoustic Environment'
      },
      energy: {
        score: energyScore,
        weight: 0.25,
        status: energyScore >= 75 ? 'Clean' : energyScore >= 50 ? 'Transitioning' : 'Carbon Intensive',
        label: 'Clean Energy & Grid'
      },
      waste: {
        score: wasteScore,
        weight: 0.25,
        status: wasteScore >= 75 ? 'Circular' : wasteScore >= 55 ? 'Developing' : 'High Landfill',
        label: 'Circular Waste Management'
      }
    },
    metrics: {
      totalCarbonKgCo2e,
      renewableSharePct: inputs.renewablePct,
      wasteDiversionPct: inputs.diversionRatePct,
      ambientNoiseDb: inputs.avgDb,
      aqi: inputs.aqi
    },
    sdgs: {
      sdg11: {
        name: 'SDG 11: Sustainable Cities & Communities',
        target: 'Target 11.6: Reduce per-capita environmental impact (Air Quality & Waste)',
        progressPct: sdg11Progress,
        status: sdg11Progress >= 80 ? 'On Track' : 'Needs Intervention'
      },
      sdg12: {
        name: 'SDG 12: Responsible Consumption & Production',
        target: 'Target 12.5: Substantially reduce waste generation through recycling',
        progressPct: sdg12Progress,
        status: sdg12Progress >= 75 ? 'On Track' : 'Needs Intervention'
      },
      sdg13: {
        name: 'SDG 13: Climate Action',
        target: 'Target 13.2: Integrate climate measures & decarbonize energy systems',
        progressPct: sdg13Progress,
        status: sdg13Progress >= 75 ? 'On Track' : 'Needs Intervention'
      }
    }
  };
}

/**
 * Execute What-If Policy Simulation
 */
export function simulateWhatIfScenario(
  current: SustainabilityInputs,
  params: WhatIfScenarioParams
): WhatIfScenarioResult {
  const baseResult = calculateSustainabilityScore(current);

  // Apply simulated policy interventions
  const newRenewablePct = Math.min(100, current.renewablePct + params.solarAdoptionDeltaPct);
  const newDiversionPct = Math.min(95, current.diversionRatePct + params.wasteRecyclingDeltaPct);
  
  // Clean transit reduces traffic NO2, PM2.5, and peak noise
  const transitEffect = params.cleanTransitDeltaPct / 100;
  const newAqi = Math.max(15, Math.round(current.aqi * (1 - transitEffect * 0.35)));
  const newPm25 = parseFloat(Math.max(4, current.pm25 * (1 - transitEffect * 0.40)).toFixed(1));
  const newAvgDb = parseFloat(Math.max(38, current.avgDb - (transitEffect * 5.2)).toFixed(1));

  // Energy efficiency reduces demand and decreases grid carbon intensity
  const efficiencyEffect = params.energyEfficiencyDeltaPct / 100;
  const newGridDemand = current.gridDemandKwh * (1 - efficiencyEffect);
  const carbonDropFactor = 1 - ((params.solarAdoptionDeltaPct * 0.75) / 100);
  const newCarbonIntensity = Math.max(80, Math.round(current.carbonIntensityGco2 * carbonDropFactor));

  const projectedInputs: SustainabilityInputs = {
    ...current,
    aqi: newAqi,
    pm25: newPm25,
    avgDb: newAvgDb,
    renewablePct: newRenewablePct,
    carbonIntensityGco2: newCarbonIntensity,
    gridDemandKwh: newGridDemand,
    diversionRatePct: newDiversionPct,
    avgFillPercentage: Math.max(20, current.avgFillPercentage * 0.88)
  };

  const projectedResult = calculateSustainabilityScore(projectedInputs);

  const baselineCarbonKg = baseResult.metrics.totalCarbonKgCo2e;
  const projectedCarbonKg = projectedResult.metrics.totalCarbonKgCo2e;
  const carbonSavedKg = parseFloat(Math.max(0, baselineCarbonKg - projectedCarbonKg).toFixed(1));
  const carbonReductionPct = parseFloat(((carbonSavedKg / Math.max(1, baselineCarbonKg)) * 100).toFixed(1));

  // Additional waste diverted per month estimate (approx 280 tons monthly community waste)
  const additionalDiversionRatio = (newDiversionPct - current.diversionRatePct) / 100;
  const wasteDivertedAdditionalKg = Math.round(280000 * Math.max(0, additionalDiversionRatio));

  const noiseReductionDb = parseFloat((current.avgDb - newAvgDb).toFixed(1));
  const pm25ReductionPct = parseFloat((((current.pm25 - newPm25) / Math.max(1, current.pm25)) * 100).toFixed(1));

  const recommendations: string[] = [];
  if (params.solarAdoptionDeltaPct >= 15) {
    recommendations.push(`Rooftop solar expansion (+${params.solarAdoptionDeltaPct}%) prevents approximately ${carbonSavedKg} kg CO₂e grid emissions daily.`);
  }
  if (params.wasteRecyclingDeltaPct >= 10) {
    recommendations.push(`Municipal waste segregation campaign averts ${Math.round(wasteDivertedAdditionalKg / 1000)} metric tons of landfill waste monthly.`);
  }
  if (params.cleanTransitDeltaPct >= 15) {
    recommendations.push(`Low-emission transit corridor dampens acoustic pollution by ${noiseReductionDb} dB and cuts fine PM2.5 particulates by ${pm25ReductionPct}%.`);
  }
  if (params.energyEfficiencyDeltaPct >= 10) {
    recommendations.push(`Building retrofits & smart sub-metering reduce peak load demand by ${params.energyEfficiencyDeltaPct}%, stabilizing grid stress.`);
  }

  return {
    baselineScore: baseResult.overallScore,
    projectedScore: projectedResult.overallScore,
    scoreDelta: parseFloat((projectedResult.overallScore - baseResult.overallScore).toFixed(1)),
    baselineCarbonKg,
    projectedCarbonKg,
    carbonSavedKg,
    carbonReductionPct,
    wasteDivertedAdditionalKg,
    noiseReductionDb,
    pm25ReductionPct,
    sdgImpacts: {
      sdg11Improvement: projectedResult.sdgs.sdg11.progressPct - baseResult.sdgs.sdg11.progressPct,
      sdg12Improvement: projectedResult.sdgs.sdg12.progressPct - baseResult.sdgs.sdg12.progressPct,
      sdg13Improvement: projectedResult.sdgs.sdg13.progressPct - baseResult.sdgs.sdg13.progressPct
    },
    recommendations
  };
}

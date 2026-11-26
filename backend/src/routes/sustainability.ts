import { Router, Request, Response } from 'express';
import { getDb } from '../database/db';
import { calculateSustainabilityScore, simulateWhatIfScenario, SustainabilityInputs, WhatIfScenarioParams } from '../services/sustainability';

export const sustainabilityRouter = Router();

// GET /api/v1/sustainability
sustainabilityRouter.get('/', (req: Request, res: Response) => {
  try {
    const db = getDb();

    // Fetch latest citywide readings across domains
    const airRow = db.prepare("SELECT metrics FROM telemetry_readings WHERE domain = 'air' ORDER BY timestamp DESC LIMIT 1").get() as any;
    const noiseRow = db.prepare("SELECT metrics FROM telemetry_readings WHERE domain = 'noise' ORDER BY timestamp DESC LIMIT 1").get() as any;
    const energyRow = db.prepare("SELECT metrics FROM telemetry_readings WHERE domain = 'energy' ORDER BY timestamp DESC LIMIT 1").get() as any;
    const wasteRow = db.prepare("SELECT metrics FROM telemetry_readings WHERE domain = 'waste' ORDER BY timestamp DESC LIMIT 1").get() as any;

    const air = airRow ? JSON.parse(airRow.metrics) : { aqi: 48, pm25: 18.5 };
    const noise = noiseRow ? JSON.parse(noiseRow.metrics) : { avgDb: 52.4, isNight: false, limitDb: 60 };
    const energy = energyRow ? JSON.parse(energyRow.metrics) : { renewablePct: 38, carbonIntensityGco2: 245, gridDemandKwh: 480 };
    const waste = wasteRow ? JSON.parse(wasteRow.metrics) : { diversionRatePct: 68.5, avgFillPercentage: 46 };

    const inputs: SustainabilityInputs = {
      aqi: air.aqi || 48,
      pm25: air.pm25 || 18.5,
      avgDb: noise.avgDb || 52.4,
      isNight: !!noise.isNight,
      nightLimit: 50,
      dayLimit: 60,
      renewablePct: energy.renewablePct || 38,
      carbonIntensityGco2: energy.carbonIntensityGco2 || 245,
      gridDemandKwh: energy.gridDemandKwh || 480,
      diversionRatePct: waste.diversionRatePct || 68.5,
      avgFillPercentage: waste.avgFillPercentage || 46
    };

    const result = calculateSustainabilityScore(inputs);

    // Curriculum & Program Outcome Mapping (PO1, PO2, PO3, PO4, PO5, PO10)
    const academicMapping = {
      programOutcomes: [
        { code: 'PO1', title: 'Engineering Knowledge', description: 'Multi-domain environmental physics, sensor instrumentation, and energy calculus applied to urban sustainability.' },
        { code: 'PO2', title: 'Problem Analysis', description: 'Quantitative assessment of air particulate matter, decibel acoustic thresholds, grid load peaks, and solid waste diversion.' },
        { code: 'PO3', title: 'Design/Development of Solutions', description: 'Integrated IoT telemetry pipeline, automated threshold alert engine, and What-If scenario policy optimization.' },
        { code: 'PO4', title: 'Investigation', description: 'Real-time telemetry stream analysis, correlation between rush-hour transit spikes and ambient AQI/dB surges.' },
        { code: 'PO5', title: 'Modern Tool Usage', description: 'Leaflet GIS spatial mapping, Recharts data visualization, Node.js SSE telemetry streaming, and SQLite time-series storage.' },
        { code: 'PO10', title: 'Communication', description: 'Executive sustainability reports, real-time alert broadcasts, and UN SDG policy compliance dashboards.' }
      ]
    };

    res.json({
      success: true,
      data: {
        ...result,
        academicMapping
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/sustainability/what-if
sustainabilityRouter.post('/what-if', (req: Request, res: Response) => {
  try {
    const {
      solarAdoptionDeltaPct = 0,
      wasteRecyclingDeltaPct = 0,
      cleanTransitDeltaPct = 0,
      energyEfficiencyDeltaPct = 0
    } = req.body;

    const db = getDb();
    const airRow = db.prepare("SELECT metrics FROM telemetry_readings WHERE domain = 'air' ORDER BY timestamp DESC LIMIT 1").get() as any;
    const noiseRow = db.prepare("SELECT metrics FROM telemetry_readings WHERE domain = 'noise' ORDER BY timestamp DESC LIMIT 1").get() as any;
    const energyRow = db.prepare("SELECT metrics FROM telemetry_readings WHERE domain = 'energy' ORDER BY timestamp DESC LIMIT 1").get() as any;
    const wasteRow = db.prepare("SELECT metrics FROM telemetry_readings WHERE domain = 'waste' ORDER BY timestamp DESC LIMIT 1").get() as any;

    const air = airRow ? JSON.parse(airRow.metrics) : { aqi: 48, pm25: 18.5 };
    const noise = noiseRow ? JSON.parse(noiseRow.metrics) : { avgDb: 52.4, isNight: false, limitDb: 60 };
    const energy = energyRow ? JSON.parse(energyRow.metrics) : { renewablePct: 38, carbonIntensityGco2: 245, gridDemandKwh: 480 };
    const waste = wasteRow ? JSON.parse(wasteRow.metrics) : { diversionRatePct: 68.5, avgFillPercentage: 46 };

    const currentInputs: SustainabilityInputs = {
      aqi: air.aqi || 48,
      pm25: air.pm25 || 18.5,
      avgDb: noise.avgDb || 52.4,
      isNight: !!noise.isNight,
      nightLimit: 50,
      dayLimit: 60,
      renewablePct: energy.renewablePct || 38,
      carbonIntensityGco2: energy.carbonIntensityGco2 || 245,
      gridDemandKwh: energy.gridDemandKwh || 480,
      diversionRatePct: waste.diversionRatePct || 68.5,
      avgFillPercentage: waste.avgFillPercentage || 46
    };

    const params: WhatIfScenarioParams = {
      solarAdoptionDeltaPct: Number(solarAdoptionDeltaPct),
      wasteRecyclingDeltaPct: Number(wasteRecyclingDeltaPct),
      cleanTransitDeltaPct: Number(cleanTransitDeltaPct),
      energyEfficiencyDeltaPct: Number(energyEfficiencyDeltaPct)
    };

    const simulation = simulateWhatIfScenario(currentInputs, params);

    res.json({
      success: true,
      data: simulation
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

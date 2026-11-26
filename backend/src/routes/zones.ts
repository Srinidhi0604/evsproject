import { Router, Request, Response } from 'express';
import { getDb } from '../database/db';

export const zonesRouter = Router();

zonesRouter.get('/', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const zones = db.prepare('SELECT * FROM zones ORDER BY name ASC').all();
    const sensors = db.prepare('SELECT * FROM sensors').all();
    const bins = db.prepare('SELECT * FROM smart_bins').all();

    const result = zones.map((z: any) => ({
      ...z,
      sensors: sensors.filter((s: any) => s.zone_id === z.id),
      bins: bins.filter((b: any) => b.zone_id === z.id)
    }));

    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

zonesRouter.get('/:id', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const zone = db.prepare('SELECT * FROM zones WHERE id = ?').get(req.params.id);
    if (!zone) {
      return res.status(404).json({ success: false, error: 'Zone not found' });
    }
    const sensors = db.prepare('SELECT * FROM sensors WHERE zone_id = ?').all(req.params.id);
    const bins = db.prepare('SELECT * FROM smart_bins WHERE zone_id = ?').all(req.params.id);

    res.json({ success: true, data: { ...zone, sensors, bins } });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

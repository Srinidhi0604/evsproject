import { Router, Request, Response } from 'express';
import { getDb } from '../database/db';
import { broadcastSse } from '../sse';

export const alertsRouter = Router();

// GET /api/v1/alerts
alertsRouter.get('/', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { status = 'all', domain, severity } = req.query;

    let query = `
      SELECT a.*, z.name as zone_name, z.code as zone_code
      FROM alerts a
      LEFT JOIN zones z ON a.zone_id = z.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (status === 'active') {
      query += ` AND a.resolved = 0`;
    } else if (status === 'resolved') {
      query += ` AND a.resolved = 1`;
    }

    if (domain) {
      query += ` AND a.domain = ?`;
      params.push(domain);
    }

    if (severity) {
      query += ` AND a.severity = ?`;
      params.push(severity);
    }

    query += ` ORDER BY a.timestamp DESC LIMIT 50`;

    const alerts = db.prepare(query).all(...params);
    res.json({ success: true, data: alerts });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/alerts/:id/resolve
alertsRouter.post('/:id/resolve', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const alertId = req.params.id;

    const result = db.prepare('UPDATE alerts SET resolved = 1 WHERE id = ?').run(alertId);

    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: 'Alert not found' });
    }

    broadcastSse('alert_resolved', { alertId });

    res.json({ success: true, message: `Alert ${alertId} marked as resolved` });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

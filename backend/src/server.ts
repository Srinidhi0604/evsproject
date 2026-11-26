import express, { Request, Response } from 'express';
import cors from 'cors';
import { CONFIG } from './config';
import { initDb } from './database/db';
import { seedDatabase } from './database/seed';
import { startSimulator, stopSimulator } from './services/simulator';
import { addSseClient } from './sse';
import { zonesRouter } from './routes/zones';
import { telemetryRouter } from './routes/telemetry';
import { sustainabilityRouter } from './routes/sustainability';
import { alertsRouter } from './routes/alerts';
import { exportRouter } from './routes/export';

const app = express();

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
}));

app.use(express.json());

// Initialize Database & Seeds
initDb();
seedDatabase();

// Health Check
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptimeSeconds: process.uptime(),
    version: '1.0.0'
  });
});

// Real-Time Server-Sent Events (SSE) Stream
app.get('/api/v1/stream', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  addSseClient(res);

  // Send initial handshake
  res.write(`event: connected\ndata: ${JSON.stringify({ message: 'Connected to Environmental Telemetry Stream', timestamp: new Date().toISOString() })}\n\n`);
});

// API Routes
app.use('/api/v1/zones', zonesRouter);
app.use('/api/v1/telemetry', telemetryRouter);
app.use('/api/v1/sustainability', sustainabilityRouter);
app.use('/api/v1/alerts', alertsRouter);
app.use('/api/v1/export', exportRouter);

// Start server
const server = app.listen(CONFIG.PORT, () => {
  console.log(`=======================================================`);
  console.log(`🌿 Smart Environmental Monitoring Dashboard API Server`);
  console.log(`🚀 Running at: http://localhost:${CONFIG.PORT}`);
  console.log(`📡 SSE Stream: http://localhost:${CONFIG.PORT}/api/v1/stream`);
  console.log(`=======================================================`);

  // Start background IoT simulator
  startSimulator();
});

// Graceful shutdown
const shutdown = () => {
  console.log('\nReceived terminate signal. Shutting down gracefully...');
  stopSimulator();
  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

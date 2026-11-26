import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export const CONFIG = {
  PORT: parseInt(process.env.PORT || '5001', 10),
  ENV: process.env.NODE_ENV || 'development',
  WAQI_TOKEN: process.env.WAQI_TOKEN || '',
  OPENAQ_API_KEY: process.env.OPENAQ_API_KEY || '',
  ELECTRICITYMAPS_API_KEY: process.env.ELECTRICITYMAPS_API_KEY || '',
  CACHE_TTL_MS: parseInt(process.env.CACHE_TTL_MS || '600000', 10), // 10 minutes
  SIMULATION_INTERVAL_MS: parseInt(process.env.SIMULATION_INTERVAL_MS || '5000', 10), // 5 seconds
  DB_PATH: process.env.DB_PATH || path.resolve(process.cwd(), 'database.sqlite')
};

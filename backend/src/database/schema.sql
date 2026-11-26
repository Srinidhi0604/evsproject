CREATE TABLE IF NOT EXISTS zones (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  population INTEGER NOT NULL,
  area_sqkm REAL NOT NULL,
  target_aqi INTEGER DEFAULT 50,
  day_noise_limit REAL DEFAULT 55,
  night_noise_limit REAL DEFAULT 45
);

CREATE TABLE IF NOT EXISTS sensors (
  id TEXT PRIMARY KEY,
  zone_id TEXT NOT NULL,
  type TEXT NOT NULL,
  name TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  status TEXT DEFAULT 'active',
  battery INTEGER DEFAULT 100,
  last_ping TEXT,
  FOREIGN KEY (zone_id) REFERENCES zones(id)
);

CREATE TABLE IF NOT EXISTS telemetry_readings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  zone_id TEXT NOT NULL,
  sensor_id TEXT NOT NULL,
  domain TEXT NOT NULL,
  timestamp TEXT NOT NULL,
  metrics TEXT NOT NULL,
  source TEXT NOT NULL,
  FOREIGN KEY (zone_id) REFERENCES zones(id)
);

CREATE INDEX IF NOT EXISTS idx_telemetry_timestamp ON telemetry_readings(timestamp);
CREATE INDEX IF NOT EXISTS idx_telemetry_zone_domain ON telemetry_readings(zone_id, domain);

CREATE TABLE IF NOT EXISTS smart_bins (
  id TEXT PRIMARY KEY,
  zone_id TEXT NOT NULL,
  bin_code TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  fill_percentage REAL NOT NULL DEFAULT 0,
  battery INTEGER DEFAULT 95,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  last_emptied TEXT,
  FOREIGN KEY (zone_id) REFERENCES zones(id)
);

CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  zone_id TEXT NOT NULL,
  domain TEXT NOT NULL,
  severity TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  metric_value REAL,
  threshold REAL,
  timestamp TEXT NOT NULL,
  resolved INTEGER DEFAULT 0,
  FOREIGN KEY (zone_id) REFERENCES zones(id)
);

CREATE TABLE IF NOT EXISTS sustainability_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  zone_id TEXT,
  timestamp TEXT NOT NULL,
  overall_score REAL NOT NULL,
  air_score REAL NOT NULL,
  noise_score REAL NOT NULL,
  energy_score REAL NOT NULL,
  waste_score REAL NOT NULL,
  carbon_kg_co2e REAL NOT NULL,
  renewable_pct REAL NOT NULL,
  diversion_pct REAL NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sustainability_ts ON sustainability_snapshots(timestamp);

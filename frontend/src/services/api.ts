import { Zone, ZoneSummary, SustainabilityResult, Alert, WhatIfScenarioParams, WhatIfScenarioResult, LiveLocationTelemetry } from '../types';

const API_BASE = '/api/v1';

export async function fetchZones(): Promise<Zone[]> {
  const res = await fetch(`${API_BASE}/zones`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Failed to fetch zones');
  return json.data;
}

export async function fetchLatestTelemetry(): Promise<{
  citywide: any;
  zones: ZoneSummary[];
}> {
  const res = await fetch(`${API_BASE}/telemetry/latest`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Failed to fetch latest telemetry');
  return json.data;
}

export async function fetchHistoricalTelemetry(
  timeRange: '24h' | '7d' | '30d' = '24h',
  domain: string = 'all',
  zoneId?: string
): Promise<{
  timeRange: string;
  readings: any[];
  sustainabilityHistory: any[];
}> {
  let url = `${API_BASE}/telemetry/history?timeRange=${timeRange}&domain=${domain}`;
  if (zoneId && zoneId !== 'all') {
    url += `&zoneId=${zoneId}`;
  }
  const res = await fetch(url);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Failed to fetch telemetry history');
  return json.data;
}

export async function fetchSustainability(): Promise<SustainabilityResult> {
  const res = await fetch(`${API_BASE}/sustainability`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Failed to fetch sustainability score');
  return json.data;
}

export async function runWhatIfSimulation(params: WhatIfScenarioParams): Promise<WhatIfScenarioResult> {
  const res = await fetch(`${API_BASE}/sustainability/what-if`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Failed to run scenario simulation');
  return json.data;
}

export async function fetchAlerts(status: 'all' | 'active' | 'resolved' = 'all'): Promise<Alert[]> {
  const res = await fetch(`${API_BASE}/alerts?status=${status}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Failed to fetch alerts');
  return json.data;
}

export async function resolveAlert(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/alerts/${id}/resolve`, {
    method: 'POST'
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Failed to resolve alert');
}

export async function fetchReport(): Promise<any> {
  const res = await fetch(`${API_BASE}/export/report`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Failed to fetch executive report');
  return json.data;
}

export function getExportCsvUrl(domain: string = 'all', limit: number = 1000): string {
  return `${API_BASE}/export/csv?domain=${domain}&limit=${limit}`;
}

export async function fetchLiveLocationTelemetry(lat: number, lng: number): Promise<LiveLocationTelemetry> {
  const res = await fetch(`${API_BASE}/telemetry/live-location?lat=${lat}&lng=${lng}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Failed to fetch live location telemetry');
  return json.data;
}

export async function fetchForecast(lat: number = 12.9716, lng: number = 77.5946): Promise<{ source: string; data: any[] }> {
  const res = await fetch(`${API_BASE}/telemetry/forecast?lat=${lat}&lng=${lng}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Failed to fetch forecast');
  return { source: json.source, data: json.data };
}

export async function sendTestIoTPayload(payload: any): Promise<any> {
  const res = await fetch(`${API_BASE}/telemetry/ingest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

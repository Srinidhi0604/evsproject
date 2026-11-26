import { useEffect, useState, useRef, useCallback } from 'react';
import { ZoneSummary, SustainabilityResult, Alert } from '../types';

export interface StreamData {
  timestamp: string;
  citywide: {
    sustainability: SustainabilityResult;
    weather: any;
    totalCarbonKgCo2e: number;
    averageRenewablePct: number;
    averageDiversionPct: number;
    activeAlertsCount: number;
  };
  zones: ZoneSummary[];
  alerts: Alert[];
}

export function useTelemetryStream(enabled: boolean = true) {
  const [data, setData] = useState<StreamData | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [lastTickTime, setLastTickTime] = useState<Date | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  const connect = useCallback(() => {
    if (!enabled) return;

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    try {
      const es = new EventSource('/api/v1/stream');
      eventSourceRef.current = es;

      es.addEventListener('connected', () => {
        setIsConnected(true);
      });

      es.addEventListener('telemetry_tick', (e: MessageEvent) => {
        try {
          const parsed = JSON.parse(e.data);
          setData(parsed);
          setLastTickTime(new Date());
          setIsConnected(true);
        } catch (err) {
          console.error('Error parsing SSE telemetry tick:', err);
        }
      });

      es.addEventListener('iot_ingest', (e: MessageEvent) => {
        try {
          // Trigger subtle visual pulse
          setLastTickTime(new Date());
        } catch (err) {
          console.error('Error parsing SSE iot_ingest event:', err);
        }
      });

      es.onerror = () => {
        setIsConnected(false);
      };
    } catch (e) {
      setIsConnected(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (enabled) {
      connect();
    } else {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      setIsConnected(false);
    }

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [enabled, connect]);

  return {
    streamData: data,
    isConnected,
    lastTickTime
  };
}

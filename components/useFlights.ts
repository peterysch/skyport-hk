"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FlightsResponse } from "@/lib/types";

export interface FlightsState {
  data: FlightsResponse | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  lastLoaded: Date | null;
  refresh: () => void;
}

export function useFlights(): FlightsState {
  const [data, setData] = useState<FlightsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastLoaded, setLastLoaded] = useState<Date | null>(null);
  const inFlight = useRef(false);

  const load = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setRefreshing(true);
    try {
      const response = await fetch("/api/flights", { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = (await response.json()) as FlightsResponse;
      if (!payload.ok) throw new Error("航班資料暫時未能更新");
      setData(payload);
      setError(null);
      setLastLoaded(new Date());
    } catch {
      setError("未能連接機場航班資料，稍後會自動重試。");
    } finally {
      inFlight.current = false;
      setRefreshing(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => {
      void load();
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [load]);

  const refresh = useCallback(() => {
    void load();
  }, [load]);

  return { data, loading, refreshing, error, lastLoaded, refresh };
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { PIN_STORAGE_KEY, parsePins, togglePin } from "@/lib/pins";
import type { PinRecord } from "@/lib/pins";
import type { Flight } from "@/lib/types";

export function usePins() {
  const [pins, setPins] = useState<PinRecord[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setPins(parsePins(window.localStorage.getItem(PIN_STORAGE_KEY)));
    } catch {
      setPins([]);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(PIN_STORAGE_KEY, JSON.stringify(pins));
    } catch {
      // Storage can be unavailable in private mode; pins simply stay in memory.
    }
  }, [pins, ready]);

  const toggle = useCallback((flight: Flight) => {
    setPins((current) => togglePin(current, flight));
  }, []);

  const remove = useCallback((id: string) => {
    setPins((current) => current.filter((pin) => pin.id !== id));
  }, []);

  const has = useCallback((id: string) => pins.some((pin) => pin.id === id), [pins]);

  return { pins, ready, toggle, remove, has, pinnedIds: new Set(pins.map((pin) => pin.id)) };
}

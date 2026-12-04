import type { Direction, Flight } from "./types";

export interface PinRecord {
  id: string;
  direction: Direction;
  number: string;
  time: string;
  placeCode: string;
  placeZh: string;
  gate: string;
  baggage: string;
  hall: string;
}

export const PIN_STORAGE_KEY = "skyport.pins.v1";

export function pinFromFlight(flight: Flight): PinRecord {
  return {
    id: flight.id,
    direction: flight.direction,
    number: flight.primaryNumber,
    time: flight.time,
    placeCode: flight.place.code,
    placeZh: flight.place.cityZh,
    gate: flight.gate || flight.stand,
    baggage: flight.baggage,
    hall: flight.hall,
  };
}

export function isPinRecord(value: unknown): value is PinRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    (record.direction === "departures" || record.direction === "arrivals") &&
    typeof record.number === "string" &&
    typeof record.time === "string" &&
    typeof record.placeCode === "string" &&
    typeof record.placeZh === "string" &&
    typeof record.gate === "string" &&
    typeof record.baggage === "string" &&
    typeof record.hall === "string"
  );
}

export function parsePins(raw: string | null | undefined): PinRecord[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isPinRecord).slice(0, 12);
  } catch {
    return [];
  }
}

export function togglePin(pins: PinRecord[], flight: Flight): PinRecord[] {
  if (pins.some((pin) => pin.id === flight.id)) {
    return pins.filter((pin) => pin.id !== flight.id);
  }
  return [pinFromFlight(flight), ...pins].slice(0, 12);
}

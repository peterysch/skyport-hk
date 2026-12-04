import { getAirline } from "./airlines";
import { getAirport } from "./airports";
import { classifyStatus, isAlert, toMinutes } from "./status";
import type { Direction, Flight, FlightsPayload } from "./types";

export interface RawFlightNumber {
  no: string;
  airline: string;
}

export interface RawFlight {
  time: string;
  flight: RawFlightNumber[];
  status: string;
  statusCode?: string | null;
  destination?: string[];
  origin?: string[];
  terminal?: string;
  aisle?: string;
  gate?: string;
  baggage?: string;
  hall?: string;
  stand?: string;
}

export interface RawDay {
  date: string;
  arrival: boolean;
  cargo?: boolean;
  list: RawFlight[];
  lastUpdatedTime?: string;
}

export const HKIA_ENDPOINT = "https://www.hongkongairport.com/flightinfo-rest/rest/flights/past";

export function buildHkiaUrl(date: string, direction: Direction): string {
  const arrival = direction === "arrivals" ? "true" : "false";
  return `${HKIA_ENDPOINT}?date=${date}&arrival=${arrival}&lang=zh_HK&cargo=false`;
}

/** The endpoint returns yesterday's late flights too; always show the requested day. */
export function pickDay(days: RawDay[], date: string): RawDay | null {
  if (!Array.isArray(days) || days.length === 0) return null;
  return days.find((day) => day.date === date) ?? days[days.length - 1] ?? null;
}

export function normalizeFlights(days: RawDay[], direction: Direction, date: string): Flight[] {
  const day = pickDay(days, date);
  if (!day || !Array.isArray(day.list)) return [];

  return day.list
    .map((raw) => normalizeFlight(raw, direction))
    .filter((flight): flight is Flight => flight !== null)
    .sort((a, b) => a.scheduledMinutes - b.scheduledMinutes || a.primaryNumber.localeCompare(b.primaryNumber));
}

export function normalizeFlight(raw: RawFlight, direction: Direction): Flight | null {
  const time = (raw.time ?? "").trim();
  const scheduledMinutes = toMinutes(time);
  if (scheduledMinutes === null) return null;

  const numbers = (raw.flight ?? [])
    .map((item) => ({ no: (item.no ?? "").trim().replace(/\s+/g, " "), airline: (item.airline ?? "").trim().toUpperCase() }))
    .filter((item) => item.no.length > 0);
  if (numbers.length === 0) return null;

  const primaryNumber = numbers[0].no;
  const airline = getAirline(numbers[0].airline);
  const placeCode = direction === "arrivals" ? (raw.origin ?? [])[0] : (raw.destination ?? [])[0];
  const place = getAirport(placeCode);
  const status = classifyStatus(raw.status ?? "", direction, time);

  return {
    id: `${direction}:${primaryNumber.replace(/\s+/g, "")}:${time}`,
    direction,
    time,
    scheduledMinutes,
    numbers,
    primaryNumber,
    airline,
    place,
    terminal: (raw.terminal ?? "").trim(),
    aisle: (raw.aisle ?? "").trim(),
    gate: (raw.gate ?? "").trim(),
    baggage: (raw.baggage ?? "").trim(),
    hall: (raw.hall ?? "").trim(),
    stand: (raw.stand ?? "").trim(),
    statusText: (raw.status ?? "").trim(),
    statusCode: status.code,
    statusLabelZh: status.labelZh,
    statusLabelEn: status.labelEn,
    tone: status.tone,
    expectedTime: status.expectedTime,
    delayMinutes: status.delayMinutes,
  };
}

export function dedupeFlights(flights: Flight[]): Flight[] {
  const seen = new Set<string>();
  const out: Flight[] = [];
  for (const flight of flights) {
    const key = `${flight.direction}:${flight.primaryNumber.replace(/\s+/g, "")}:${flight.time}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(flight);
  }
  return out;
}

function normalizedFlightNumber(value: string): string {
  return value.toUpperCase().replace(/[\s-]/g, "");
}

export function matchesQuery(flight: Flight, query: string): boolean {
  const raw = query.trim();
  if (!raw) return true;
  const upper = raw.toUpperCase();
  const compact = normalizedFlightNumber(raw);

  if (flight.numbers.some((number) => normalizedFlightNumber(number.no).includes(compact))) return true;
  if (flight.airline && normalizedFlightNumber(`${flight.airline.iata}${flight.airline.icao}`).includes(compact)) return true;
  if (flight.airline && (flight.airline.zh.includes(raw) || flight.airline.en.toUpperCase().includes(upper))) return true;
  if (flight.place.code.toUpperCase().includes(upper)) return true;
  if (flight.place.cityZh.includes(raw) || flight.place.cityEn.toUpperCase().includes(upper)) return true;
  if (flight.place.nameZh.includes(raw)) return true;
  if (flight.gate && flight.gate === raw.trim()) return true;
  return false;
}

export type StatusFilter = "all" | "soon" | "alert";

export interface FilterOptions {
  query?: string;
  filter?: StatusFilter;
  nowMinutes: number;
}

export function filterFlights(flights: Flight[], options: FilterOptions): Flight[] {
  const { query = "", filter = "all", nowMinutes } = options;
  const searched = query.trim() ? flights.filter((flight) => matchesQuery(flight, query)) : flights;
  if (filter === "all") return searched;
  if (filter === "alert") return searched.filter((flight) => isAlert(flight.statusCode, flight.delayMinutes));
  return searched.filter((flight) => isSoon(flight, nowMinutes));
}

export function isSoon(flight: Flight, nowMinutes: number): boolean {
  if (flight.statusCode === "cancelled" || flight.statusCode === "diverted") return false;

  if (flight.direction === "departures") {
    if (flight.statusCode === "departed") return false;
    if (["pre-boarding", "boarding", "final-call", "gate-closed"].includes(flight.statusCode)) return true;
    return flight.scheduledMinutes >= nowMinutes - 20 && flight.scheduledMinutes <= nowMinutes + 180;
  }

  if (["landed", "at-gate"].includes(flight.statusCode)) {
    return flight.scheduledMinutes >= nowMinutes - 45 && flight.scheduledMinutes <= nowMinutes + 30;
  }
  return flight.scheduledMinutes >= nowMinutes - 45 && flight.scheduledMinutes <= nowMinutes + 150;
}

/** Flights that use a given gate (departures) or stand (arrivals). */
export function flightsAtLocation(flights: Flight[], gate: string): Flight[] {
  const key = gate.trim().toUpperCase();
  return flights.filter((flight) => {
    if (flight.direction === "departures") return flight.gate.toUpperCase() === key;
    return flight.stand.toUpperCase() === key || flight.gate.toUpperCase() === key;
  });
}

export function toPayload(direction: Direction, flights: Flight[], date: string, lastUpdated: string): FlightsPayload {
  return { date, direction, flights, lastUpdated };
}

/** Minutes until a flight's scheduled time, relative to `nowMinutes`, in the range [-720, 720]. */
export function minutesUntil(flight: Flight, nowMinutes: number): number {
  let diff = flight.scheduledMinutes - nowMinutes;
  if (diff < -720) diff += 1440;
  if (diff > 720) diff -= 1440;
  return diff;
}

export function countdownLabel(flight: Flight, nowMinutes: number): string | null {
  if (["departed", "landed", "at-gate", "cancelled"].includes(flight.statusCode)) return null;
  const diff = minutesUntil(flight, nowMinutes);
  if (diff < -2) return null;
  if (diff <= 0) return "現在";
  if (diff < 60) return `${diff} 分鐘後`;
  const hours = Math.floor(diff / 60);
  const minutes = diff % 60;
  return minutes === 0 ? `${hours} 小時後` : `${hours} 小時 ${minutes} 分後`;
}

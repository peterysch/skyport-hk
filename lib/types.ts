export type Direction = "departures" | "arrivals";

export type StatusTone = "green" | "amber" | "red" | "neutral";

export type FlightStatusCode =
  | "on-time"
  | "pre-boarding"
  | "boarding"
  | "final-call"
  | "gate-closed"
  | "departed"
  | "expected"
  | "landed"
  | "at-gate"
  | "cancelled"
  | "diverted"
  | "unknown";

export interface AirlineInfo {
  icao: string;
  iata: string;
  zh: string;
  en: string;
}

export interface AirportInfo {
  code: string;
  cityZh: string;
  cityEn: string;
  nameZh: string;
  region: string;
}

export interface FlightNumber {
  no: string;
  airline: string;
}

export interface Flight {
  id: string;
  direction: Direction;
  time: string;
  scheduledMinutes: number;
  numbers: FlightNumber[];
  primaryNumber: string;
  airline: AirlineInfo | null;
  place: AirportInfo;
  terminal: string;
  aisle: string;
  gate: string;
  baggage: string;
  hall: string;
  stand: string;
  statusText: string;
  statusCode: FlightStatusCode;
  statusLabelZh: string;
  statusLabelEn: string;
  tone: StatusTone;
  expectedTime: string | null;
  delayMinutes: number | null;
}

export interface FlightsPayload {
  date: string;
  direction: Direction;
  flights: Flight[];
  lastUpdated: string;
}

export interface FlightsResponse {
  ok: boolean;
  date: string;
  fetchedAt: string;
  lastUpdated: string;
  departures: FlightsPayload;
  arrivals: FlightsPayload;
}

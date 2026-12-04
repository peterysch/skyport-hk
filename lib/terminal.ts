import type { Flight } from "./types";

export type ZoneId = "east" | "northeast" | "west" | "north-satellite" | "midfield" | "t2";

export interface Point {
  x: number;
  y: number;
}

export interface GateLocation {
  key: string;
  gate: string;
  label: string;
  zone: ZoneId;
  zoneZh: string;
  zoneEn: string;
  x: number;
  y: number;
  walkMinutes: number;
  apm: boolean;
  apmMinutes: number;
  known: boolean;
}

export const MAP_VIEWBOX = { width: 820, height: 700 };

export interface ZoneGeometry {
  id: ZoneId;
  zh: string;
  en: string;
  kind: "pier" | "block";
  from: Point;
  to: Point;
  width: number;
  label: Point;
}

export const ZONE_GEOMETRY: ZoneGeometry[] = [
  { id: "east", zh: "東客運廊", en: "East Concourse", kind: "pier", from: { x: 462, y: 330 }, to: { x: 790, y: 330 }, width: 30, label: { x: 626, y: 374 } },
  { id: "northeast", zh: "東北客運廊", en: "North-East Concourse", kind: "pier", from: { x: 470, y: 250 }, to: { x: 750, y: 115 }, width: 26, label: { x: 712, y: 196 } },
  { id: "west", zh: "西客運廊", en: "West Concourse", kind: "pier", from: { x: 290, y: 300 }, to: { x: 78, y: 196 }, width: 26, label: { x: 170, y: 340 } },
  { id: "north-satellite", zh: "北衛星客運廊", en: "North Satellite", kind: "block", from: { x: 300, y: 55 }, to: { x: 520, y: 150 }, width: 0, label: { x: 410, y: 110 } },
  { id: "midfield", zh: "中場客運廊", en: "Midfield Concourse", kind: "block", from: { x: 445, y: 480 }, to: { x: 785, y: 640 }, width: 0, label: { x: 615, y: 460 } },
  { id: "t2", zh: "二號客運大樓", en: "Terminal 2", kind: "block", from: { x: 90, y: 470 }, to: { x: 246, y: 556 }, width: 0, label: { x: 168, y: 516 } },
];

export const ZONE_LABELS: Record<ZoneId, { zh: string; en: string }> = {
  east: { zh: "東客運廊", en: "East Concourse" },
  northeast: { zh: "東北客運廊", en: "North-East Concourse" },
  west: { zh: "西客運廊", en: "West Concourse" },
  "north-satellite": { zh: "北衛星客運廊", en: "North Satellite" },
  midfield: { zh: "中場客運廊", en: "Midfield Concourse" },
  t2: { zh: "二號客運大樓", en: "Terminal 2" },
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function pointOn(from: Point, to: Point, t: number, offset: number, side: 1 | -1): Point {
  const x = lerp(from.x, to.x, t);
  const y = lerp(from.y, to.y, t);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: x - (dy / length) * offset * side, y: y + (dx / length) * offset * side };
}

function buildPierGates(
  zone: ZoneId,
  numbers: number[],
  from: Point,
  to: Point,
  offset: number,
  walkBase: number,
  walkStep: number,
  apm: boolean,
  apmMinutes: number,
): GateLocation[] {
  return numbers.map((gate, index) => {
    const t = numbers.length === 1 ? 0.5 : 0.08 + (index * 0.84) / (numbers.length - 1);
    const side: 1 | -1 = index % 2 === 0 ? 1 : -1;
    const point = pointOn(from, to, t, offset, side);
    const walk = Math.round(walkBase + index * walkStep);
    return {
      key: String(gate),
      gate: String(gate),
      label: String(gate),
      zone,
      zoneZh: ZONE_LABELS[zone].zh,
      zoneEn: ZONE_LABELS[zone].en,
      x: Math.round(point.x * 10) / 10,
      y: Math.round(point.y * 10) / 10,
      walkMinutes: walk + (apm ? apmMinutes : 0),
      apm,
      apmMinutes,
      known: true,
    };
  });
}

function buildBlockGates(
  zone: ZoneId,
  numbers: number[],
  block: { from: Point; to: Point },
  rows: number,
  walkBase: number,
  walkStep: number,
  apm: boolean,
  apmMinutes: number,
): GateLocation[] {
  const perRow = Math.ceil(numbers.length / rows);
  return numbers.map((gate, index) => {
    const row = Math.min(rows - 1, Math.floor(index / perRow));
    const column = index - row * perRow;
    const count = row < rows - 1 ? perRow : numbers.length - perRow * (rows - 1);
    const t = count <= 1 ? 0.5 : 0.06 + (column * 0.88) / (count - 1);
    const x = lerp(block.from.x, block.to.x, t);
    const y = rows === 1 ? block.from.y : lerp(block.from.y, block.to.y, row / (rows - 1));
    const walk = Math.round(walkBase + index * walkStep);
    return {
      key: String(gate),
      gate: String(gate),
      label: String(gate),
      zone,
      zoneZh: ZONE_LABELS[zone].zh,
      zoneEn: ZONE_LABELS[zone].en,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      walkMinutes: walk + (apm ? apmMinutes : 0),
      apm,
      apmMinutes,
      known: true,
    };
  });
}

const range = (start: number, end: number): number[] =>
  Array.from({ length: end - start + 1 }, (_, index) => start + index);

/** Gate bands in use at HKIA; 37–39, 51–59 and 72+ are not gate numbers. */
export const GATE_RANGES = [
  { start: 1, end: 19 },
  { start: 20, end: 36 },
  { start: 40, end: 50 },
  { start: 60, end: 71 },
  { start: 201, end: 230 },
];

export const GATE_LOCATIONS: GateLocation[] = [
  ...buildPierGates("east", range(1, 19), { x: 470, y: 330 }, { x: 790, y: 330 }, 18, 4, 0.25, false, 0),
  ...buildPierGates("northeast", range(20, 36), { x: 470, y: 250 }, { x: 750, y: 115 }, 22, 5, 0.3, false, 0),
  ...buildPierGates("west", range(40, 50), { x: 290, y: 300 }, { x: 78, y: 196 }, 16, 4, 0.2, true, 3),
  ...buildBlockGates("north-satellite", range(60, 71), { from: { x: 310, y: 55 }, to: { x: 510, y: 150 } }, 2, 6, 0.2, true, 4),
  ...buildBlockGates("midfield", range(201, 230), { from: { x: 445, y: 480 }, to: { x: 785, y: 640 } }, 3, 7, 0.22, true, 4),
];

export const GATE_INDEX: Record<string, GateLocation> = Object.fromEntries(
  GATE_LOCATIONS.map((gate) => [gate.gate, gate]),
);

const ZONE_ANCHORS: Record<ZoneId, Point> = {
  east: { x: 626, y: 330 },
  northeast: { x: 620, y: 190 },
  west: { x: 170, y: 250 },
  "north-satellite": { x: 410, y: 104 },
  midfield: { x: 615, y: 560 },
  t2: { x: 168, y: 512 },
};

function zoneOfGate(gate: string): ZoneId | null {
  const value = Number(gate);
  if (!Number.isFinite(value)) return null;
  if (value >= 1 && value <= 19) return "east";
  if (value >= 20 && value <= 36) return "northeast";
  if (value >= 40 && value <= 50) return "west";
  if (value >= 60 && value <= 71) return "north-satellite";
  if (value >= 201 && value <= 230) return "midfield";
  if (value >= 501 && value <= 599) return "t2";
  return null;
}

function unknownLocation(label: string): GateLocation {
  return {
    key: label,
    gate: label,
    label,
    zone: "east",
    zoneZh: ZONE_LABELS.east.zh,
    zoneEn: ZONE_LABELS.east.en,
    x: ZONE_ANCHORS.east.x,
    y: ZONE_ANCHORS.east.y,
    walkMinutes: 15,
    apm: false,
    apmMinutes: 0,
    known: false,
  };
}

/**
 * Resolve what a flight row points at on the map: a departure gate, or an
 * arrival stand (e.g. W69, D217). Stand letters map to the concourse they serve.
 */
export function resolveLocation(flight: Pick<Flight, "direction" | "gate" | "stand" | "terminal">): GateLocation {
  const raw = flight.direction === "departures" ? flight.gate : flight.stand || flight.gate;
  const value = (raw ?? "").trim().toUpperCase();
  if (!value) return unknownLocation("—");

  if (/^\d{1,3}$/.test(value)) {
    const direct = GATE_INDEX[value];
    if (direct) return direct;
    const zone = zoneOfGate(value);
    if (zone) {
      return {
        ...unknownLocation(value),
        zone,
        zoneZh: ZONE_LABELS[zone].zh,
        zoneEn: ZONE_LABELS[zone].en,
        ...ZONE_ANCHORS[zone],
        x: ZONE_ANCHORS[zone].x,
        y: ZONE_ANCHORS[zone].y,
      };
    }
    return unknownLocation(value);
  }

  const standMatch = /^([DNWRS])(\d+)/.exec(value);
  if (standMatch) {
    const [, letter, digits] = standMatch;
    if (letter === "D") {
      const midfieldGate = GATE_INDEX[String(Number(digits))];
      if (midfieldGate && midfieldGate.zone === "midfield") {
        return { ...midfieldGate, key: value, label: value };
      }
    }
    const zone: ZoneId =
      letter === "N" ? "north-satellite" : letter === "W" ? "west" : letter === "S" ? "east" : "t2";
    const apm = zone !== "east";
    return {
      key: value,
      gate: value,
      label: value,
      zone,
      zoneZh: ZONE_LABELS[zone].zh,
      zoneEn: ZONE_LABELS[zone].en,
      x: ZONE_ANCHORS[zone].x,
      y: ZONE_ANCHORS[zone].y,
      walkMinutes: apm ? 12 : 6,
      apm,
      apmMinutes: apm ? 4 : 0,
      known: true,
    };
  }

  return unknownLocation(value);
}

export function getGateByNumber(gate: string): GateLocation | null {
  const key = gate.trim();
  return GATE_INDEX[key] ?? null;
}

export function walkingSummary(location: GateLocation): string {
  if (!location.known) return "步行時間待定";
  const base = location.apm
    ? `安檢後步行約 ${location.walkMinutes - location.apmMinutes} 分鐘 + APM ${location.apmMinutes} 分鐘`
    : `安檢後步行約 ${location.walkMinutes} 分鐘`;
  return base;
}

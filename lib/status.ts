import type { Direction, FlightStatusCode, StatusTone } from "./types";

export interface StatusResult {
  code: FlightStatusCode;
  labelZh: string;
  labelEn: string;
  tone: StatusTone;
  expectedTime: string | null;
  /** Minutes later than schedule, when the status carries an expected/actual time. */
  delayMinutes: number | null;
  /** True when the time in the status refers to another calendar day (overnight flight). */
  crossDay: boolean;
}

const LABELS: Record<FlightStatusCode, { zh: string; en: string; tone: StatusTone }> = {
  "on-time": { zh: "準時", en: "ON TIME", tone: "green" },
  "pre-boarding": { zh: "預備登機", en: "GATE OPEN", tone: "amber" },
  boarding: { zh: "現正登機", en: "BOARDING", tone: "amber" },
  "final-call": { zh: "最後召集", en: "FINAL CALL", tone: "amber" },
  "gate-closed": { zh: "截止登機", en: "GATE CLOSED", tone: "red" },
  departed: { zh: "已啟航", en: "DEPARTED", tone: "neutral" },
  expected: { zh: "預計", en: "EXPECTED", tone: "amber" },
  landed: { zh: "已著陸", en: "LANDED", tone: "green" },
  "at-gate": { zh: "已到閘口", en: "AT GATE", tone: "green" },
  cancelled: { zh: "取消", en: "CANCELLED", tone: "red" },
  diverted: { zh: "轉飛", en: "DIVERTED", tone: "red" },
  unknown: { zh: "待定", en: "TBA", tone: "neutral" },
};

export function toMinutes(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function minutesToTime(total: number): string {
  const wrapped = ((total % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Extract HH:MM from a status line like "預計 10:18" or "啟航 00:13 (04/12/2026)". */
export function extractStatusTime(text: string): { time: string | null; crossDay: boolean } {
  const match = /(\d{1,2}:\d{2})/.exec(text);
  const crossDay = /\(\s*\d{2}\/\d{2}\/\d{4}\s*\)/.test(text);
  return { time: match ? match[1].padStart(5, "0") : null, crossDay };
}

function delayFrom(scheduled: string, actual: string | null, crossDay: boolean): number | null {
  if (!actual) return null;
  const a = toMinutes(scheduled);
  const b = toMinutes(actual);
  if (a === null || b === null) return null;
  let diff = b - a;
  if (crossDay) diff -= 1440;
  // Normalise into [-720, 720] so overnight times read as small slips.
  return ((diff + 720 + 1440) % 1440) - 720;
}

/**
 * Turn the free-text HKIA status into a stable code used for colour and filtering.
 * `direction` matters because the same wording maps differently for arrivals.
 */
export function classifyStatus(
  rawStatus: string,
  direction: Direction,
  scheduled: string,
): StatusResult {
  const text = (rawStatus ?? "").trim();
  const { time, crossDay } = extractStatusTime(text);

  const build = (code: FlightStatusCode): StatusResult => {
    const label = LABELS[code];
    return {
      code,
      labelZh: label.zh,
      labelEn: label.en,
      tone: label.tone,
      expectedTime: time,
      delayMinutes: delayFrom(scheduled, time, crossDay),
      crossDay,
    };
  };

  if (!text) return build("on-time");
  if (/取消/.test(text)) return build("cancelled");
  if (/轉飛|改飛|降落其他/.test(text)) return build("diverted");

  if (direction === "arrivals") {
    if (/到閘口|已到閘/.test(text)) return build("at-gate");
    if (/著陸/.test(text)) return build("landed");
    if (/預計|延誤|delay/i.test(text)) return build("expected");
    if (/準時|on time/i.test(text)) return build("on-time");
    return build("unknown");
  }

  if (/啟航|已起飛|出發/.test(text)) return build("departed");
  if (/截止登機|閘口關閉/.test(text)) return build("gate-closed");
  if (/最後召集/.test(text)) return build("final-call");
  if (/現正登機|登機中/.test(text)) return build("boarding");
  if (/預備登機/.test(text)) return build("pre-boarding");
  if (/預計|延誤|delay/i.test(text)) return build("expected");
  if (/準時|on time/i.test(text)) return build("on-time");
  return build("unknown");
}

export function statusLabel(code: FlightStatusCode): { zh: string; en: string; tone: StatusTone } {
  return LABELS[code];
}

export function isAlert(code: FlightStatusCode, delayMinutes: number | null): boolean {
  if (code === "cancelled" || code === "diverted") return true;
  if (code === "expected") return true;
  return delayMinutes !== null && delayMinutes >= 15;
}

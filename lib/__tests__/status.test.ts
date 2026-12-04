import { describe, expect, it } from "vitest";
import { classifyStatus, extractStatusTime, isAlert, minutesToTime, toMinutes } from "../status";

describe("toMinutes / minutesToTime", () => {
  it("parses valid clock times", () => {
    expect(toMinutes("00:00")).toBe(0);
    expect(toMinutes("9:05")).toBe(545);
    expect(toMinutes("23:59")).toBe(1439);
  });

  it("rejects malformed or impossible times", () => {
    expect(toMinutes("24:00")).toBeNull();
    expect(toMinutes("12:60")).toBeNull();
    expect(toMinutes("noon")).toBeNull();
  });

  it("wraps minutes back into a day", () => {
    expect(minutesToTime(1445)).toBe("00:05");
    expect(minutesToTime(-5)).toBe("23:55");
  });
});

describe("extractStatusTime", () => {
  it("reads the time and overnight marker from a status line", () => {
    expect(extractStatusTime("預計 10:18")).toEqual({ time: "10:18", crossDay: false });
    expect(extractStatusTime("啟航 00:13 (04/12/2026)")).toEqual({ time: "00:13", crossDay: true });
    expect(extractStatusTime("現正登機")).toEqual({ time: null, crossDay: false });
  });
});

describe("classifyStatus — departures", () => {
  const cases: [string, string, string, number | null][] = [
    ["", "10:00", "on-time", null],
    ["準時", "10:00", "on-time", null],
    ["預備登機", "10:00", "pre-boarding", null],
    ["現正登機", "10:00", "boarding", null],
    ["最後召集", "10:00", "final-call", null],
    ["截止登機", "10:00", "gate-closed", null],
    ["啟航 10:12", "10:00", "departed", 12],
    ["預計 10:40", "10:00", "expected", 40],
    ["取消", "10:00", "cancelled", null],
    ["轉飛 廈門", "10:00", "diverted", null],
  ];

  it.each(cases)("maps %s at %s to %s", (text, scheduled, code, delay) => {
    const result = classifyStatus(text, "departures", scheduled);
    expect(result.code).toBe(code);
    expect(result.delayMinutes).toBe(delay);
  });

  it("handles an overnight departure time", () => {
    const result = classifyStatus("啟航 23:56 (03/12/2026)", "departures", "00:05");
    expect(result.code).toBe("departed");
    expect(result.delayMinutes).toBe(-9);
    expect(result.crossDay).toBe(true);
  });

  it("assigns the expected tone per status", () => {
    expect(classifyStatus("現正登機", "departures", "10:00").tone).toBe("amber");
    expect(classifyStatus("取消", "departures", "10:00").tone).toBe("red");
    expect(classifyStatus("準時", "departures", "10:00").tone).toBe("green");
    expect(classifyStatus("啟航 10:12", "departures", "10:00").tone).toBe("neutral");
  });
});

describe("classifyStatus — arrivals", () => {
  it("maps arrival-specific wording", () => {
    expect(classifyStatus("到閘口 09:58", "arrivals", "10:00").code).toBe("at-gate");
    expect(classifyStatus("著陸於 09:50", "arrivals", "10:00").code).toBe("landed");
    expect(classifyStatus("預計 10:18", "arrivals", "10:20").code).toBe("expected");
    expect(classifyStatus("", "arrivals", "10:20").code).toBe("on-time");
  });

  it("does not treat arrival wording as a departure", () => {
    expect(classifyStatus("到閘口 09:58", "arrivals", "10:00").labelZh).toBe("已到閘口");
  });
});

describe("isAlert", () => {
  it("flags cancellations, expected delays and 15+ minute slips", () => {
    expect(isAlert("cancelled", null)).toBe(true);
    expect(isAlert("diverted", null)).toBe(true);
    expect(isAlert("expected", -2)).toBe(true);
    expect(isAlert("on-time", 20)).toBe(true);
    expect(isAlert("on-time", 3)).toBe(false);
  });
});

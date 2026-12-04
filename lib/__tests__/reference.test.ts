import { describe, expect, it } from "vitest";
import { getAirport } from "../airports";
import { airlineColor, getAirline } from "../airlines";
import { parsePins, pinFromFlight, togglePin } from "../pins";
import type { Flight } from "../types";

describe("airport reference", () => {
  it("translates major destinations into Chinese city and airport names", () => {
    expect(getAirport("NRT")).toMatchObject({ cityZh: "東京", nameZh: "成田國際機場", code: "NRT" });
    expect(getAirport("icn").cityZh).toBe("首爾");
    expect(getAirport("LHR").cityZh).toBe("倫敦");
    expect(getAirport("JFK").cityZh).toBe("紐約");
  });

  it("falls back to the raw code for an unmapped airport", () => {
    const airport = getAirport("ZZZ");
    expect(airport.code).toBe("ZZZ");
    expect(airport.cityZh).toBe("ZZZ");
  });
});

describe("airline reference", () => {
  it("maps ICAO designators from the HKIA feed to IATA codes and names", () => {
    expect(getAirline("CPA")).toMatchObject({ iata: "CX", zh: "國泰航空" });
    expect(getAirline("hke")).toMatchObject({ iata: "UO", zh: "香港快運" });
    expect(getAirline("ANA")).toMatchObject({ iata: "NH", zh: "全日空" });
    expect(getAirline("SIA")).toMatchObject({ iata: "SQ", zh: "新加坡航空" });
  });

  it("produces a deterministic badge colour", () => {
    expect(airlineColor("CPA")).toMatch(/^#[0-9A-F]{6}$/i);
    expect(airlineColor("ZZZ")).toBe("#3F4E63");
  });
});

const flight: Flight = {
  id: "departures:CX504:10:15",
  direction: "departures",
  time: "10:15",
  scheduledMinutes: 615,
  numbers: [{ no: "CX 504", airline: "CPA" }],
  primaryNumber: "CX 504",
  airline: { icao: "CPA", iata: "CX", zh: "國泰航空", en: "Cathay Pacific" },
  place: { code: "NRT", cityZh: "東京", cityEn: "Tokyo", nameZh: "成田國際機場", region: "日本" },
  terminal: "T1",
  aisle: "A",
  gate: "23",
  baggage: "",
  hall: "",
  stand: "",
  statusText: "現正登機",
  statusCode: "boarding",
  statusLabelZh: "現正登機",
  statusLabelEn: "BOARDING",
  tone: "amber",
  expectedTime: null,
  delayMinutes: null,
};

describe("pins", () => {
  it("snapshots the fields needed by a pin card", () => {
    expect(pinFromFlight(flight)).toMatchObject({ number: "CX 504", gate: "23", placeCode: "NRT" });
  });

  it("toggles a pin on and off", () => {
    const pinned = togglePin([], flight);
    expect(pinned).toHaveLength(1);
    expect(togglePin(pinned, flight)).toHaveLength(0);
  });

  it("ignores corrupt or foreign storage values", () => {
    expect(parsePins("not-json")).toEqual([]);
    expect(parsePins("null")).toEqual([]);
    expect(parsePins(JSON.stringify([{ id: 1 }]))).toEqual([]);
    expect(parsePins(JSON.stringify([pinFromFlight(flight)]))).toHaveLength(1);
  });
});

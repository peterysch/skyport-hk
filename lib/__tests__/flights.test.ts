import { describe, expect, it } from "vitest";
import {
  buildHkiaUrl,
  countdownLabel,
  dedupeFlights,
  filterFlights,
  matchesQuery,
  minutesUntil,
  normalizeFlights,
  pickDay,
} from "../flights";
import type { RawDay } from "../flights";

const days: RawDay[] = [
  {
    date: "2026-12-03",
    arrival: false,
    list: [
      { time: "23:35", flight: [{ no: "HX 767", airline: "CRK" }], status: "啟航 01:31 (04/12/2026)", destination: ["BKK"], gate: "205", terminal: "T2" },
    ],
    lastUpdatedTime: "2026-12-04T09:10:29+08:00",
  },
  {
    date: "2026-12-04",
    arrival: false,
    list: [
      { time: "10:45", flight: [{ no: "CX 902", airline: "CPA" }], status: "準時", destination: ["MNL"], gate: "36", aisle: "D", terminal: "T1" },
      {
        time: "10:15",
        flight: [
          { no: "CX 504", airline: "CPA" },
          { no: "JL 7042", airline: "JAL" },
        ],
        status: "現正登機",
        destination: ["NRT"],
        gate: "23",
        aisle: "A",
        terminal: "T1",
      },
      { time: "11:00", flight: [{ no: "U0 138", airline: "HKE" }], status: "預計 11:35", destination: ["ICN"], gate: "20", aisle: "H" },
      { time: "12:10", flight: [{ no: "CX 100", airline: "CPA" }], status: "取消", destination: ["SYD"], gate: "", aisle: "" },
    ],
    lastUpdatedTime: "2026-12-04T09:10:29+08:00",
  },
];

describe("pickDay / normalizeFlights", () => {
  it("selects the requested day instead of the previous evening", () => {
    const flights = normalizeFlights(days, "departures", "2026-12-04");
    expect(flights).toHaveLength(4);
    expect(flights[0].primaryNumber).toBe("CX 504");
  });

  it("sorts by scheduled time", () => {
    const flights = normalizeFlights(days, "departures", "2026-12-04");
    expect(flights.map((flight) => flight.time)).toEqual(["10:15", "10:45", "11:00", "12:10"]);
  });

  it("maps airline, airport, codeshares and status", () => {
    const flights = normalizeFlights(days, "departures", "2026-12-04");
    const cx504 = flights[0];
    expect(cx504.airline?.zh).toBe("國泰航空");
    expect(cx504.airline?.iata).toBe("CX");
    expect(cx504.place.cityZh).toBe("東京");
    expect(cx504.place.nameZh).toBe("成田國際機場");
    expect(cx504.numbers).toHaveLength(2);
    expect(cx504.statusCode).toBe("boarding");
    expect(cx504.tone).toBe("amber");
    expect(cx504.aisle).toBe("A");
    expect(cx504.gate).toBe("23");
  });

  it("computes delay for expected flights", () => {
    const flights = normalizeFlights(days, "departures", "2026-12-04");
    const delayed = flights.find((flight) => flight.primaryNumber === "U0 138")!;
    expect(delayed.statusCode).toBe("expected");
    expect(delayed.delayMinutes).toBe(35);
    expect(delayed.expectedTime).toBe("11:35");
  });

  it("keeps unknown airport codes readable", () => {
    const unknown: RawDay[] = [
      {
        date: "2026-12-04",
        arrival: false,
        list: [{ time: "08:00", flight: [{ no: "XX 1", airline: "ZZZ" }], status: "", destination: ["QQQ"] }],
      },
    ];
    const [flight] = normalizeFlights(unknown, "departures", "2026-12-04");
    expect(flight.place.cityZh).toBe("QQQ");
    expect(flight.airline?.iata).toBe("ZZ");
  });

  it("falls back to the last day group when the date is missing", () => {
    expect(pickDay(days, "2026-12-31")?.date).toBe("2026-12-04");
    expect(pickDay([], "2026-12-04")).toBeNull();
  });

  it("builds the official HKIA endpoint", () => {
    expect(buildHkiaUrl("2026-12-04", "arrivals")).toContain("arrival=true");
    expect(buildHkiaUrl("2026-12-04", "departures")).toContain("arrival=false");
    expect(buildHkiaUrl("2026-12-04", "departures")).toContain("lang=zh_HK");
  });
});

describe("search", () => {
  const flights = normalizeFlights(days, "departures", "2026-12-04");

  it("matches a flight number without spaces", () => {
    expect(flights.filter((flight) => matchesQuery(flight, "cx504")).map((flight) => flight.primaryNumber)).toEqual(["CX 504"]);
  });

  it("matches a codeshare number", () => {
    expect(flights.filter((flight) => matchesQuery(flight, "JL7042"))).toHaveLength(1);
  });

  it("matches a Chinese city, English city, IATA code or airline", () => {
    expect(flights.filter((flight) => matchesQuery(flight, "東京"))).toHaveLength(1);
    expect(flights.filter((flight) => matchesQuery(flight, "manila"))).toHaveLength(1);
    expect(flights.filter((flight) => matchesQuery(flight, "NRT"))).toHaveLength(1);
    expect(flights.filter((flight) => matchesQuery(flight, "國泰"))).toHaveLength(3);
  });

  it("matches a gate and treats an empty query as everything", () => {
    expect(flights.filter((flight) => matchesQuery(flight, "23"))).toHaveLength(1);
    expect(flights.every((flight) => matchesQuery(flight, "   "))).toBe(true);
  });
});

describe("filters", () => {
  const flights = normalizeFlights(days, "departures", "2026-12-04");

  it("returns every flight for the all filter", () => {
    expect(filterFlights(flights, { filter: "all", nowMinutes: 600 })).toHaveLength(4);
  });

  it("keeps imminent and boarding flights for soon", () => {
    const soon = filterFlights(flights, { filter: "soon", nowMinutes: 610 });
    expect(soon.map((flight) => flight.primaryNumber)).toContain("CX 504");
    expect(soon.map((flight) => flight.primaryNumber)).not.toContain("CX 100");
  });

  it("keeps delays and cancellations for alert", () => {
    const alert = filterFlights(flights, { filter: "alert", nowMinutes: 600 });
    expect(alert.map((flight) => flight.primaryNumber).sort()).toEqual(["CX 100", "U0 138"]);
  });

  it("combines a search query with a filter", () => {
    expect(filterFlights(flights, { query: "國泰", filter: "alert", nowMinutes: 600 })).toHaveLength(1);
  });
});

describe("time helpers", () => {
  const flights = normalizeFlights(days, "departures", "2026-12-04");

  it("measures minutes until a flight", () => {
    expect(minutesUntil(flights[0], 600)).toBe(15);
    expect(minutesUntil(flights[0], 700)).toBe(-85);
  });

  it("builds a readable countdown and skips finished flights", () => {
    expect(countdownLabel(flights[0], 600)).toBe("15 分鐘後");
    expect(countdownLabel(flights[0], 615)).toBe("現在");
    expect(countdownLabel(flights[3], 600)).toBeNull();
  });

  it("removes duplicate rows", () => {
    expect(dedupeFlights([...flights, flights[0]])).toHaveLength(4);
  });
});

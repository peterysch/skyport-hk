import { describe, expect, it } from "vitest";
import {
  GATE_INDEX,
  GATE_LOCATIONS,
  GATE_RANGES,
  MAP_VIEWBOX,
  getGateByNumber,
  resolveLocation,
  walkingSummary,
  ZONE_LABELS,
} from "../terminal";

describe("gate map coverage", () => {
  it("includes every gate band 1–71 and 201–230", () => {
    for (const band of GATE_RANGES) {
      for (let gate = band.start; gate <= band.end; gate += 1) {
        expect(GATE_INDEX[String(gate)], `gate ${gate}`).toBeDefined();
      }
    }
    expect(GATE_LOCATIONS).toHaveLength(
      GATE_RANGES.reduce((total, band) => total + (band.end - band.start + 1), 0),
    );
  });

  it("keeps every marker inside the map viewBox", () => {
    for (const gate of GATE_LOCATIONS) {
      expect(gate.x).toBeGreaterThan(0);
      expect(gate.x).toBeLessThan(MAP_VIEWBOX.width);
      expect(gate.y).toBeGreaterThan(0);
      expect(gate.y).toBeLessThan(MAP_VIEWBOX.height);
    }
  });

  it("assigns each gate the concourse it belongs to", () => {
    expect(getGateByNumber("1")?.zone).toBe("east");
    expect(getGateByNumber("19")?.zone).toBe("east");
    expect(getGateByNumber("20")?.zone).toBe("northeast");
    expect(getGateByNumber("36")?.zone).toBe("northeast");
    expect(getGateByNumber("40")?.zone).toBe("west");
    expect(getGateByNumber("50")?.zone).toBe("west");
    expect(getGateByNumber("60")?.zone).toBe("north-satellite");
    expect(getGateByNumber("71")?.zone).toBe("north-satellite");
    expect(getGateByNumber("217")?.zone).toBe("midfield");
  });

  it("uses readable zone labels", () => {
    expect(ZONE_LABELS.midfield.zh).toBe("中場客運廊");
    expect(ZONE_LABELS["north-satellite"].en).toBe("North Satellite");
  });
});

describe("walking estimates", () => {
  it("walks further along a concourse", () => {
    expect(getGateByNumber("1")!.walkMinutes).toBeLessThan(getGateByNumber("19")!.walkMinutes);
    expect(getGateByNumber("20")!.walkMinutes).toBeLessThan(getGateByNumber("36")!.walkMinutes);
  });

  it("requires the APM for the west, satellite and midfield concourses", () => {
    expect(getGateByNumber("23")!.apm).toBe(false);
    expect(getGateByNumber("45")!.apm).toBe(true);
    expect(getGateByNumber("65")!.apm).toBe(true);
    expect(getGateByNumber("215")!.apm).toBe(true);
  });

  it("reports a total time that includes the APM ride", () => {
    const gate = getGateByNumber("201")!;
    expect(gate.walkMinutes).toBeGreaterThan(gate.apmMinutes + 4);
    expect(gate.walkMinutes).toBeLessThanOrEqual(gate.apmMinutes + 12);
    expect(walkingSummary(gate)).toContain("APM 4 分鐘");
  });

  it("describes a walking-only gate without APM wording", () => {
    const summary = walkingSummary(getGateByNumber("23")!);
    expect(summary).toContain("步行約");
    expect(summary).not.toContain("APM");
  });
});

describe("resolveLocation", () => {
  it("resolves a departure gate", () => {
    const location = resolveLocation({ direction: "departures", gate: "23", stand: "", terminal: "T1" });
    expect(location.gate).toBe("23");
    expect(location.zone).toBe("northeast");
  });

  it("resolves a midfield arrival stand to its gate", () => {
    const location = resolveLocation({ direction: "arrivals", gate: "", stand: "D217", terminal: "" });
    expect(location.gate).toBe("217");
    expect(location.zone).toBe("midfield");
  });

  it("keeps a remote stand label while pointing at its concourse", () => {
    const location = resolveLocation({ direction: "arrivals", gate: "", stand: "W69", terminal: "" });
    expect(location.key).toBe("W69");
    expect(location.zone).toBe("west");
    expect(location.label).toBe("W69");
  });

  it("marks an unknown gate instead of pretending to know it", () => {
    const location = resolveLocation({ direction: "departures", gate: "999", stand: "", terminal: "" });
    expect(location.known).toBe(false);
    expect(location.gate).toBe("999");
  });

  it("handles a missing gate gracefully", () => {
    const location = resolveLocation({ direction: "departures", gate: "", stand: "", terminal: "" });
    expect(location.known).toBe(false);
    expect(walkingSummary(location)).toBe("步行時間待定");
  });
});

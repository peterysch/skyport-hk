import { describe, expect, it } from "vitest";
import {
  DEFAULT_TRAVEL_SETTINGS,
  TRAVEL_CURRENCIES,
  TRAVEL_STORAGE_KEY,
  cheatSheetAmounts,
  compareChannels,
  currencyByCode,
  fromHkd,
  latestRatesFromRecords,
  parseAmountInput,
  parseTravelSettings,
  scaledRate,
  toHkd,
} from "../travel-fx";

describe("travel currencies", () => {
  it("puts TWD first and keeps 17 HKMA currencies", () => {
    expect(TRAVEL_CURRENCIES).toHaveLength(17);
    expect(TRAVEL_CURRENCIES[0].code).toBe("TWD");
    expect(TRAVEL_CURRENCIES[0].popular).toBe(true);
    expect(TRAVEL_CURRENCIES.filter((currency) => currency.popular).map((currency) => currency.code)).toEqual([
      "TWD",
      "JPY",
      "CNY",
      "KRW",
      "THB",
      "USD",
      "EUR",
      "GBP",
    ]);
  });

  it("uses HK headline quote units", () => {
    expect(currencyByCode("JPY")?.unit).toBe(100);
    expect(currencyByCode("KRW")?.unit).toBe(1000);
    expect(currencyByCode("IDR")?.unit).toBe(10000);
    expect(currencyByCode("TWD")?.unit).toBe(1);
    expect(currencyByCode("XXX")).toBeUndefined();
  });
});

describe("conversion", () => {
  it("converts TWD both ways at HKD per unit", () => {
    // Illustrative rate only: HK$0.25 per NT$1.
    expect(toHkd(10000, 0.25)).toBe(2500);
    expect(fromHkd(2500, 0.25)).toBe(10000);
    expect(fromHkd(1, 0.25)).toBe(4);
  });

  it("scales headline quotes", () => {
    expect(scaledRate(0.052, 100)).toBeCloseTo(5.2);
    expect(scaledRate(0.0056, 1000)).toBeCloseTo(5.6);
  });

  it("rejects invalid rates and amounts", () => {
    expect(toHkd(100, 0)).toBeNaN();
    expect(toHkd(100, -1)).toBeNaN();
    expect(toHkd(-5, 0.25)).toBeNaN();
    expect(fromHkd(Number.NaN, 0.25)).toBeNaN();
    expect(scaledRate(0, 100)).toBeNaN();
  });

  it("parses typed amounts and rejects junk", () => {
    expect(parseAmountInput("10,000")).toBe(10000);
    expect(parseAmountInput(" 2500.5 ")).toBe(2500.5);
    expect(parseAmountInput("")).toBeNull();
    expect(parseAmountInput("abc")).toBeNull();
    expect(parseAmountInput("-100")).toBeNull();
    expect(parseAmountInput("Infinity")).toBeNull();
  });
});

describe("compareChannels", () => {
  const base = { midRate: 0.25, spreadPct: 0.6, fccPct: 1.95, cashbackPct: 0 };

  it("foreign mode: changer beats a no-cashback card", () => {
    const result = compareChannels({ ...base, mode: "foreign", amount: 10000 })!;
    expect(result.midHkdCost).toBe(2500);
    expect(result.changer.hkdCost).toBeCloseTo(2500 * 1.006);
    expect(result.card.hkdCost).toBeCloseTo(2500 * 1.0195);
    expect(result.winner).toBe("changer");
    expect(result.savingHkd).toBeCloseTo(2500 * (1.0195 - 1.006));
  });

  it("cashback can make the card win", () => {
    const result = compareChannels({ ...base, cashbackPct: 3, mode: "foreign", amount: 10000 })!;
    expect(result.card.hkdCost).toBeCloseTo(2500 * 1.0195 * 0.97);
    expect(result.card.feePct).toBeLessThan(0);
    expect(result.winner).toBe("card");
  });

  it("hkd mode: compares foreign received for a HKD budget", () => {
    const result = compareChannels({ ...base, mode: "hkd", amount: 2500 })!;
    expect(result.midForeignAmount).toBe(10000);
    expect(result.changer.foreignAmount).toBeCloseTo(2500 / (0.25 * 1.006));
    expect(result.card.foreignAmount).toBeCloseTo(2500 / (0.25 * 1.0195));
    expect(result.winner).toBe("changer");
    expect(result.extraForeign).toBeGreaterThan(0);
    expect(result.savingHkd).toBeCloseTo(result.extraForeign * 0.25);
  });

  it("zero fees tie, and invalid input returns null", () => {
    const tie = compareChannels({
      mode: "foreign",
      midRate: 7.8,
      spreadPct: 0,
      fccPct: 0,
      cashbackPct: 0,
      amount: 100,
    })!;
    expect(tie.winner).toBe("tie");
    expect(tie.savingHkd).toBe(0);
    expect(compareChannels({ ...base, mode: "foreign", amount: -1 })).toBeNull();
    expect(compareChannels({ ...base, midRate: 0, mode: "foreign", amount: 100 })).toBeNull();
    expect(compareChannels({ ...base, mode: "hkd", amount: Number.NaN })).toBeNull();
  });

  it("clamps extreme percentages instead of producing infinity", () => {
    const result = compareChannels({ ...base, cashbackPct: 100, mode: "hkd", amount: 2500 })!;
    expect(Number.isFinite(result.card.foreignAmount)).toBe(true);
    const negative = compareChannels({ ...base, spreadPct: -5, mode: "foreign", amount: 10000 })!;
    expect(negative.changer.feePct).toBe(0);
  });
});

describe("cheat sheet", () => {
  it("scales by currency magnitude", () => {
    expect(cheatSheetAmounts(currencyByCode("TWD")!)).toEqual([100, 500, 1000, 5000, 10000]);
    expect(cheatSheetAmounts(currencyByCode("JPY")!)).toEqual([1000, 5000, 10000, 50000, 100000]);
    expect(cheatSheetAmounts(currencyByCode("USD")!)).toEqual([10, 50, 100, 500, 1000]);
  });
});

describe("persisted settings", () => {
  it("uses the agreed storage key and TWD defaults", () => {
    expect(TRAVEL_STORAGE_KEY).toBe("skyport-travel-v1");
    expect(DEFAULT_TRAVEL_SETTINGS.code).toBe("TWD");
    expect(parseTravelSettings(null)).toEqual(DEFAULT_TRAVEL_SETTINGS);
    expect(parseTravelSettings("not json")).toEqual(DEFAULT_TRAVEL_SETTINGS);
  });

  it("round-trips valid settings and sanitises invalid fields", () => {
    const saved = JSON.stringify({
      code: "JPY",
      mode: "hkd",
      amount: "3000",
      spreadPct: 0.8,
      fccPct: 0,
      cashbackPct: 2,
    });
    expect(parseTravelSettings(saved)).toEqual({
      code: "JPY",
      mode: "hkd",
      amount: "3000",
      spreadPct: 0.8,
      fccPct: 0,
      cashbackPct: 2,
    });

    const dirty = JSON.stringify({
      code: "XXX",
      mode: "sideways",
      amount: "-50",
      spreadPct: -1,
      fccPct: "high",
      cashbackPct: 500,
    });
    expect(parseTravelSettings(dirty)).toEqual(DEFAULT_TRAVEL_SETTINGS);
  });
});

describe("latestRatesFromRecords (HKMA payload)", () => {
  it("picks the newest observation day and latest value per currency", () => {
    const result = latestRatesFromRecords([
      { end_of_day: "2026-12-17", twd: 0.249, jpy: 0.051 },
      { end_of_day: "2026-12-18", twd: 0.25, usd: 7.79 },
      { end_of_day: "bad-date", twd: 9.99 },
      { end_of_day: "2026-12-16", twd: 0.248 },
    ])!;
    expect(result.observationDate).toBe("2026-12-18");
    expect(result.rates.TWD).toBe(0.25);
    expect(result.rates.USD).toBe(7.79);
    // JPY missing on the newest day falls back to its most recent earlier value.
    expect(result.rates.JPY).toBe(0.051);
  });

  it("returns null for unusable payloads (no fake fallback)", () => {
    expect(latestRatesFromRecords(null)).toBeNull();
    expect(latestRatesFromRecords([])).toBeNull();
    expect(latestRatesFromRecords([{ end_of_day: "2026-12-18", twd: 0, jpy: -1 }])).toBeNull();
    expect(latestRatesFromRecords("nope")).toBeNull();
  });
});

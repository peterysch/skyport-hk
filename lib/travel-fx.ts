/**
 * Travel-mode currency helpers (外遊模式).
 *
 * Rates come from the Hong Kong Monetary Authority (HKMA) daily exchange-rate
 * series, quoted as HKD per 1 unit of foreign currency. These are daily
 * reference rates, not real-time dealing rates.
 */

export const TRAVEL_STORAGE_KEY = "skyport-travel-v1";

export interface TravelCurrency {
  code: string;
  nameZh: string;
  regionZh: string;
  symbol: string;
  /** Headline quote convention: HKD per this many units (e.g. JPY per 100). */
  unit: number;
  /** Decimals for the headline (per-`unit`) quote. */
  unitDecimals: number;
  /** First cheat-sheet amount; the sheet multiplies it by 1/5/10/50/100. */
  cheatBase: number;
  /** Shown as a quick-pick chip (TWD first). */
  popular: boolean;
}

/** TWD first (most-asked travel currency), then other popular, then the rest. */
export const TRAVEL_CURRENCIES: TravelCurrency[] = [
  { code: "TWD", nameZh: "新台幣", regionZh: "台灣", symbol: "NT$", unit: 1, unitDecimals: 4, cheatBase: 100, popular: true },
  { code: "JPY", nameZh: "日圓", regionZh: "日本", symbol: "¥", unit: 100, unitDecimals: 2, cheatBase: 1000, popular: true },
  { code: "CNY", nameZh: "人民幣", regionZh: "中國內地", symbol: "CN¥", unit: 1, unitDecimals: 4, cheatBase: 100, popular: true },
  { code: "KRW", nameZh: "韓元", regionZh: "韓國", symbol: "₩", unit: 1000, unitDecimals: 2, cheatBase: 10000, popular: true },
  { code: "THB", nameZh: "泰銖", regionZh: "泰國", symbol: "฿", unit: 1, unitDecimals: 4, cheatBase: 100, popular: true },
  { code: "USD", nameZh: "美元", regionZh: "美國", symbol: "$", unit: 1, unitDecimals: 4, cheatBase: 10, popular: true },
  { code: "EUR", nameZh: "歐元", regionZh: "歐元區", symbol: "€", unit: 1, unitDecimals: 4, cheatBase: 10, popular: true },
  { code: "GBP", nameZh: "英鎊", regionZh: "英國", symbol: "£", unit: 1, unitDecimals: 4, cheatBase: 10, popular: true },
  { code: "AUD", nameZh: "澳元", regionZh: "澳洲", symbol: "A$", unit: 1, unitDecimals: 4, cheatBase: 10, popular: false },
  { code: "CAD", nameZh: "加元", regionZh: "加拿大", symbol: "C$", unit: 1, unitDecimals: 4, cheatBase: 10, popular: false },
  { code: "SGD", nameZh: "新加坡元", regionZh: "新加坡", symbol: "S$", unit: 1, unitDecimals: 4, cheatBase: 10, popular: false },
  { code: "CHF", nameZh: "瑞士法郎", regionZh: "瑞士", symbol: "Fr", unit: 1, unitDecimals: 4, cheatBase: 10, popular: false },
  { code: "MYR", nameZh: "令吉", regionZh: "馬來西亞", symbol: "RM", unit: 1, unitDecimals: 4, cheatBase: 100, popular: false },
  { code: "PHP", nameZh: "披索", regionZh: "菲律賓", symbol: "₱", unit: 1, unitDecimals: 4, cheatBase: 100, popular: false },
  { code: "INR", nameZh: "盧比", regionZh: "印度", symbol: "₹", unit: 1, unitDecimals: 4, cheatBase: 100, popular: false },
  { code: "IDR", nameZh: "印尼盾", regionZh: "印尼", symbol: "Rp", unit: 10000, unitDecimals: 2, cheatBase: 100000, popular: false },
  { code: "ZAR", nameZh: "蘭特", regionZh: "南非", symbol: "R", unit: 1, unitDecimals: 4, cheatBase: 100, popular: false },
];

export const TRAVEL_CODES: string[] = TRAVEL_CURRENCIES.map((currency) => currency.code);

export function currencyByCode(code: string): TravelCurrency | undefined {
  return TRAVEL_CURRENCIES.find((currency) => currency.code === code);
}

export function isTravelCode(value: unknown): value is string {
  return typeof value === "string" && TRAVEL_CODES.includes(value);
}

export function isFinitePositive(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/** HKD needed for `foreignAmount` units at a mid rate quoted HKD per unit. NaN if invalid. */
export function toHkd(foreignAmount: number, ratePerUnit: number): number {
  if (!Number.isFinite(foreignAmount) || foreignAmount < 0 || !isFinitePositive(ratePerUnit)) return NaN;
  return foreignAmount * ratePerUnit;
}

/** Foreign units obtainable with `hkd` at a mid rate quoted HKD per unit. NaN if invalid. */
export function fromHkd(hkd: number, ratePerUnit: number): number {
  if (!Number.isFinite(hkd) || hkd < 0 || !isFinitePositive(ratePerUnit)) return NaN;
  return hkd / ratePerUnit;
}

/** HKMA quotes HKD per 1 unit; scale up for the per-100 / 1,000 / 10,000 convention. */
export function scaledRate(ratePerUnit: number, unit: number): number {
  if (!isFinitePositive(ratePerUnit) || !isFinitePositive(unit)) return NaN;
  return ratePerUnit * unit;
}

/** Parse a user-typed amount. Returns null for empty/invalid/negative input. */
export function parseAmountInput(raw: string): number | null {
  const cleaned = raw.replace(/[\s,]/g, "");
  if (!cleaned) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0) return null;
  return value;
}

export type TravelModeKind = "foreign" | "hkd";

export interface ChannelResult {
  /** HKD that leaves the account. */
  hkdCost: number;
  /** Foreign currency received. */
  foreignAmount: number;
  /** All-in HKD paid per 1 unit of foreign currency. */
  effectiveRate: number;
  /** All-in fee over the mid rate, in percent (can be negative with cashback). */
  feePct: number;
}

export interface ChannelComparison {
  mode: TravelModeKind;
  /** Mid-market value of the request, for reference. */
  midForeignAmount: number;
  midHkdCost: number;
  /** Money changer / bank cash exchange. */
  changer: ChannelResult;
  /** Credit card overseas spend. */
  card: ChannelResult;
  winner: "changer" | "card" | "tie";
  /** HKD saved by the better channel (>= 0; in hkd mode, valued at mid rate). */
  savingHkd: number;
  /** In hkd mode, extra foreign units the better channel delivers (>= 0). */
  extraForeign: number;
}

export interface CompareInput {
  mode: TravelModeKind;
  /** Mid-market HKD per 1 foreign unit (HKMA daily rate). */
  midRate: number;
  /** Money-changer / bank spread over mid, percent (e.g. 0.6). */
  spreadPct: number;
  /** Credit-card foreign-currency conversion charge, percent (typical 1.95). */
  fccPct: number;
  /** Card cashback on overseas spend, percent. */
  cashbackPct: number;
  /** foreign mode: foreign currency needed. hkd mode: HKD budget. */
  amount: number;
}

function clampPct(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(max, Math.max(0, value));
}

/**
 * Money changer vs credit card, following the hkfx-pulse formulas:
 *   changer = foreign × mid × (1 + spread%)
 *   card    = foreign × mid × (1 + FCC%) × (1 − cashback%)
 * Returns null when the rate or amount is unusable.
 */
export function compareChannels(input: CompareInput): ChannelComparison | null {
  const { mode, midRate, amount } = input;
  if (!isFinitePositive(midRate) || !Number.isFinite(amount) || amount < 0) return null;

  const spread = clampPct(input.spreadPct, 50) / 100;
  const fcc = clampPct(input.fccPct, 50) / 100;
  // Cap below 100% so the effective card rate can never reach zero/infinity.
  const cashback = clampPct(input.cashbackPct, 99) / 100;

  const changerRate = midRate * (1 + spread);
  const cardRate = midRate * (1 + fcc) * (1 - cashback);

  if (mode === "hkd") {
    const changerForeign = amount / changerRate;
    const cardForeign = amount / cardRate;
    const extra = cardForeign - changerForeign;
    return {
      mode,
      midForeignAmount: amount / midRate,
      midHkdCost: amount,
      changer: { hkdCost: amount, foreignAmount: changerForeign, effectiveRate: changerRate, feePct: spread * 100 },
      card: {
        hkdCost: amount,
        foreignAmount: cardForeign,
        effectiveRate: cardRate,
        feePct: (cardRate / midRate - 1) * 100,
      },
      winner: extra > 1e-9 ? "card" : extra < -1e-9 ? "changer" : "tie",
      savingHkd: Math.abs(extra) * midRate,
      extraForeign: Math.abs(extra),
    };
  }

  const changerCost = amount * changerRate;
  const cardCost = amount * cardRate;
  const diff = changerCost - cardCost;
  return {
    mode,
    midForeignAmount: amount,
    midHkdCost: amount * midRate,
    changer: { hkdCost: changerCost, foreignAmount: amount, effectiveRate: changerRate, feePct: spread * 100 },
    card: {
      hkdCost: cardCost,
      foreignAmount: amount,
      effectiveRate: cardRate,
      feePct: (cardRate / midRate - 1) * 100,
    },
    winner: diff > 1e-9 ? "card" : diff < -1e-9 ? "changer" : "tie",
    savingHkd: Math.abs(diff),
    extraForeign: 0,
  };
}

/** Cheat-sheet foreign amounts for a currency, e.g. TWD: 100/500/1,000/5,000/10,000. */
export function cheatSheetAmounts(currency: TravelCurrency): number[] {
  return [1, 5, 10, 50, 100].map((factor) => currency.cheatBase * factor);
}

export interface TravelSettings {
  code: string;
  mode: TravelModeKind;
  /** Amount as typed (foreign units in foreign mode, HKD in hkd mode). */
  amount: string;
  spreadPct: number;
  fccPct: number;
  cashbackPct: number;
}

export const DEFAULT_TRAVEL_SETTINGS: TravelSettings = {
  code: "TWD",
  mode: "foreign",
  amount: "10000",
  spreadPct: 0.6,
  fccPct: 1.95,
  cashbackPct: 0,
};

function sanePct(value: unknown, fallback: number, max: number): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= max ? value : fallback;
}

/** Parse persisted settings defensively; anything unusable falls back to defaults. */
export function parseTravelSettings(raw: string | null | undefined): TravelSettings {
  if (!raw) return { ...DEFAULT_TRAVEL_SETTINGS };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return { ...DEFAULT_TRAVEL_SETTINGS };
    const record = parsed as Record<string, unknown>;
    return {
      code: isTravelCode(record.code) ? record.code : DEFAULT_TRAVEL_SETTINGS.code,
      mode: record.mode === "hkd" ? "hkd" : "foreign",
      amount:
        typeof record.amount === "string" &&
        record.amount.length <= 20 &&
        (record.amount === "" || parseAmountInput(record.amount) !== null)
          ? record.amount
          : DEFAULT_TRAVEL_SETTINGS.amount,
      spreadPct: sanePct(record.spreadPct, DEFAULT_TRAVEL_SETTINGS.spreadPct, 50),
      fccPct: sanePct(record.fccPct, DEFAULT_TRAVEL_SETTINGS.fccPct, 50),
      cashbackPct: sanePct(record.cashbackPct, DEFAULT_TRAVEL_SETTINGS.cashbackPct, 99),
    };
  } catch {
    return { ...DEFAULT_TRAVEL_SETTINGS };
  }
}

export interface HkmaRecord {
  end_of_day?: unknown;
  [key: string]: unknown;
}

export interface LatestRates {
  /** Newest observation date in the payload (YYYY-MM-DD). */
  observationDate: string;
  /** HKD per 1 unit, latest available value per currency. */
  rates: Record<string, number>;
}

/**
 * Extract the latest rate per travel currency from HKMA daily records.
 * Records may arrive in any order; a currency missing on the newest day
 * falls back to its most recent earlier value. Returns null if no usable row.
 */
export function latestRatesFromRecords(records: unknown): LatestRates | null {
  if (!Array.isArray(records)) return null;
  const rows = records
    .filter(
      (record): record is HkmaRecord =>
        typeof record === "object" &&
        record !== null &&
        typeof (record as HkmaRecord).end_of_day === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test((record as HkmaRecord).end_of_day as string),
    )
    .sort((a, b) => String(b.end_of_day).localeCompare(String(a.end_of_day)));
  if (rows.length === 0) return null;

  const rates: Record<string, number> = {};
  for (const code of TRAVEL_CODES) {
    for (const row of rows) {
      const value = row[code.toLowerCase()];
      if (isFinitePositive(value)) {
        rates[code] = value;
        break;
      }
    }
  }
  if (Object.keys(rates).length === 0) return null;
  return { observationDate: String(rows[0].end_of_day), rates };
}

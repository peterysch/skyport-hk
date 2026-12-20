"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_TRAVEL_SETTINGS,
  TRAVEL_CURRENCIES,
  TRAVEL_STORAGE_KEY,
  cheatSheetAmounts,
  compareChannels,
  currencyByCode,
  fromHkd,
  isFinitePositive,
  parseAmountInput,
  parseTravelSettings,
  scaledRate,
  toHkd,
} from "@/lib/travel-fx";
import type { TravelSettings } from "@/lib/travel-fx";
import { RefreshIcon } from "./Icons";

interface RatesResponse {
  ok: boolean;
  observationDate?: string;
  fetchedAt?: string;
  stale?: boolean;
  rates?: Record<string, number>;
  error?: string;
}

const fmt = (value: number, maxDecimals = 2): string =>
  Number.isFinite(value)
    ? value.toLocaleString("zh-HK", { minimumFractionDigits: 0, maximumFractionDigits: maxDecimals })
    : "—";

const fmtMoney = (value: number): string =>
  Number.isFinite(value)
    ? value.toLocaleString("zh-HK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : "—";

/** Trimmed value for the derived side of the bidirectional converter. */
const fmtInput = (value: number): string => {
  if (!Number.isFinite(value)) return "";
  return String(Math.round(value * 100) / 100);
};

export function TravelMode() {
  const [settings, setSettings] = useState<TravelSettings>(DEFAULT_TRAVEL_SETTINGS);
  const [ready, setReady] = useState(false);
  const [rates, setRates] = useState<RatesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    try {
      setSettings(parseTravelSettings(window.localStorage.getItem(TRAVEL_STORAGE_KEY)));
    } catch {
      setSettings(DEFAULT_TRAVEL_SETTINGS);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(TRAVEL_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Storage can be unavailable in private mode; settings stay in memory.
    }
  }, [settings, ready]);

  const loadRates = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch("/api/rates", { headers: { Accept: "application/json" } });
      const payload = (await response.json()) as RatesResponse;
      if (!response.ok || !payload.ok || !payload.rates) {
        throw new Error(payload.error || `HTTP ${response.status}`);
      }
      setRates(payload);
    } catch {
      setRates(null);
      setLoadError("暫未能取得匯率，請稍後再試。航班看板不受影響。");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRates();
  }, [loadRates]);

  const currency = currencyByCode(settings.code) ?? TRAVEL_CURRENCIES[0];
  const rate = rates?.rates?.[currency.code];
  const hasRate = isFinitePositive(rate);
  const amount = parseAmountInput(settings.amount);

  const foreignValue = useMemo(() => {
    if (amount === null || !hasRate) return NaN;
    return settings.mode === "foreign" ? amount : fromHkd(amount, rate);
  }, [amount, hasRate, rate, settings.mode]);

  const hkdValue = useMemo(() => {
    if (amount === null || !hasRate) return NaN;
    return settings.mode === "hkd" ? amount : toHkd(amount, rate);
  }, [amount, hasRate, rate, settings.mode]);

  const comparison = useMemo(() => {
    if (amount === null || !hasRate) return null;
    return compareChannels({
      mode: settings.mode,
      midRate: rate,
      spreadPct: settings.spreadPct,
      fccPct: settings.fccPct,
      cashbackPct: settings.cashbackPct,
      amount,
    });
  }, [amount, hasRate, rate, settings]);

  const update = (patch: Partial<TravelSettings>) => setSettings((current) => ({ ...current, ...patch }));

  const reset = () => {
    setSettings({ ...DEFAULT_TRAVEL_SETTINGS });
    try {
      window.localStorage.removeItem(TRAVEL_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const pctInput = (label: string, key: "spreadPct" | "fccPct" | "cashbackPct", hint: string) => (
    <label className="block min-w-0">
      <span className="mb-1 block text-[10px] font-medium text-muted">{label}</span>
      <span className="flex items-center gap-1 rounded-lg border border-line bg-paper px-2 py-1.5 focus-within:border-sky">
        <input
          type="number"
          inputMode="decimal"
          min={0}
          step={0.05}
          value={settings[key]}
          onChange={(event) => {
            const value = Number.parseFloat(event.target.value);
            update({ [key]: Number.isFinite(value) && value >= 0 ? value : 0 } as Partial<TravelSettings>);
          }}
          className="tnum w-full min-w-0 bg-transparent text-[13px] font-semibold text-navy outline-none"
          aria-label={label}
        />
        <span className="text-[11px] text-muted">%</span>
      </span>
      <span className="mt-0.5 block text-[9px] leading-snug text-faint">{hint}</span>
    </label>
  );

  return (
    <section aria-label="外遊模式匯率換算" className="rounded-[14px] border border-line bg-white p-4 shadow-card sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[8.5px] font-semibold uppercase tracking-[0.26em] text-muted">
            Travel Mode · Currency
          </div>
          <h2 className="mt-1 text-[18px] font-bold tracking-tight text-navy">外遊模式 · 匯率換算</h2>
          <p className="mt-1 text-[11px] text-muted">
            {rates?.observationDate
              ? `香港金管局每日匯率 · 觀察日 ${rates.observationDate} · 非即時匯率，實際以找換店／銀行為準`
              : "香港金管局每日匯率 · 非即時匯率，實際以找換店／銀行為準"}
          </p>
          {rates?.stale && (
            <p className="mt-1 inline-block rounded-full border border-[#F2C879] bg-[#FDF7EA] px-2 py-0.5 text-[10px] font-medium text-[#8A6114]">
              金管局暫時未能更新，現顯示上次成功取得嘅匯率（觀察日 {rates.observationDate}）
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={reset}
          className="rounded-full border border-line px-3 py-1 text-[11px] font-medium text-muted transition-colors hover:bg-paper hover:text-navy"
        >
          重設
        </button>
      </div>

      {/* Currency picker — TWD first and prominent */}
      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        {TRAVEL_CURRENCIES.filter((item) => item.popular).map((item) => {
          const active = item.code === currency.code;
          return (
            <button
              key={item.code}
              type="button"
              onClick={() => update({ code: item.code })}
              aria-pressed={active}
              className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                active
                  ? "border-navy bg-navy text-white"
                  : "border-line bg-paper text-navy hover:border-navy/40"
              } ${item.code === "TWD" ? "px-4 py-2 text-[13px]" : ""}`}
            >
              {item.regionZh} {item.code}
              <span className={`ml-1 font-normal ${active ? "text-white/70" : "text-muted"}`}>{item.nameZh}</span>
            </button>
          );
        })}
        <label className="ml-auto flex items-center gap-1.5 text-[11px] text-muted">
          其他貨幣
          <select
            value={currency.code}
            onChange={(event) => update({ code: event.target.value })}
            className="max-w-[170px] rounded-lg border border-line bg-paper px-2 py-1.5 text-[12px] font-medium text-navy outline-none focus:border-sky"
            aria-label="選擇目的地貨幣"
          >
            {TRAVEL_CURRENCIES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.regionZh} · {item.nameZh} {item.code}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading && !rates ? (
        <p className="mt-5 rounded-lg bg-paper px-4 py-6 text-center text-[12px] text-muted">載入匯率中…</p>
      ) : loadError || !hasRate ? (
        <div className="mt-5 rounded-lg border border-[#F2C879] bg-[#FDF7EA] px-4 py-5 text-center">
          <p className="text-[13px] font-semibold text-[#8A6114]">{loadError ?? "暫未能取得匯率，請稍後再試。"}</p>
          <button
            type="button"
            onClick={() => void loadRates()}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-navy px-4 py-2 text-[11px] font-medium text-white transition-opacity hover:opacity-90"
          >
            <RefreshIcon className="h-3.5 w-3.5" /> 重試
          </button>
        </div>
      ) : (
        <>
          <p className="tnum mt-4 text-[12px] text-muted">
            每 {fmt(currency.unit, 0)} {currency.code}（{currency.nameZh}）≈{" "}
            <span className="font-mono text-[14px] font-bold text-navy">
              HK${fmt(scaledRate(rate, currency.unit), currency.unitDecimals)}
            </span>
            <span className="mx-2 text-line">|</span>
            HK$1 ≈ {fmt(fromHkd(1, rate), 4)} {currency.code}
          </p>

          {/* Bidirectional converter */}
          <div className="mt-3 grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <label className="block min-w-0">
              <span className="mb-1 block text-[10px] font-medium text-muted">
                {currency.regionZh} · {currency.nameZh} {currency.code}
              </span>
              <span className="flex items-center gap-1.5 rounded-xl border border-line bg-paper px-3 py-2.5 focus-within:border-sky">
                <span className="text-[12px] font-semibold text-muted">{currency.symbol}</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={settings.mode === "foreign" ? settings.amount : fmtInput(foreignValue)}
                  onChange={(event) => update({ mode: "foreign", amount: event.target.value })}
                  className="tnum w-full min-w-0 bg-transparent text-[16px] font-bold text-navy outline-none"
                  aria-label={`${currency.nameZh}金額`}
                />
              </span>
            </label>
            <div className="hidden pb-3 text-center text-[16px] font-bold text-faint sm:block" aria-hidden="true">
              ⇄
            </div>
            <label className="block min-w-0">
              <span className="mb-1 block text-[10px] font-medium text-muted">港元 HKD</span>
              <span className="flex items-center gap-1.5 rounded-xl border border-line bg-paper px-3 py-2.5 focus-within:border-sky">
                <span className="text-[12px] font-semibold text-muted">HK$</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={settings.mode === "hkd" ? settings.amount : fmtInput(hkdValue)}
                  onChange={(event) => update({ mode: "hkd", amount: event.target.value })}
                  className="tnum w-full min-w-0 bg-transparent text-[16px] font-bold text-navy outline-none"
                  aria-label="港元金額"
                />
              </span>
            </label>
          </div>
          <p className="mt-1.5 text-[10px] text-faint">
            兩邊都可以輸入，另一邊會即時換算（以金管局每日中間價計，未計任何費用）。
            {amount === null && <span className="ml-1 font-medium text-[#C2410C]">請輸入有效金額。</span>}
          </p>

          {/* Money changer vs credit card */}
          <div className="mt-5 border-t border-line pt-4">
            <h3 className="text-[13px] font-bold text-navy">找換店 vs 信用卡，邊樣抵啲？</h3>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
              {pctInput("找換店／銀行價差", "spreadPct", "高於中間價嘅幅度，常見約 0.6%")}
              {pctInput("信用卡外幣手續費 FCC", "fccPct", "常見 1.95%，部分卡 0%")}
              {pctInput("信用卡海外回贈", "cashbackPct", "例如 2% 現金回贈")}
            </div>

            {comparison && amount !== null && amount > 0 ? (
              <>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {(
                    [
                      { key: "changer" as const, title: "找換店／銀行換現金", result: comparison.changer },
                      { key: "card" as const, title: "信用卡海外簽賬", result: comparison.card },
                    ]
                  ).map(({ key, title, result }) => {
                    const winner = comparison.winner === key;
                    return (
                      <div
                        key={key}
                        className={`min-w-0 rounded-xl border px-3.5 py-3 ${
                          winner ? "border-green bg-[#F0FAF4]" : "border-line bg-paper"
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[12px] font-bold text-navy">{title}</span>
                          {winner && (
                            <span className="rounded-full bg-green px-2 py-0.5 text-[9px] font-bold text-white">
                              較抵
                            </span>
                          )}
                        </div>
                        {settings.mode === "foreign" ? (
                          <p className="tnum mt-1.5 text-[15px] font-bold text-navy">
                            需付 HK${fmtMoney(result.hkdCost)}
                          </p>
                        ) : (
                          <p className="tnum mt-1.5 text-[15px] font-bold text-navy">
                            可得 {currency.symbol}
                            {fmtMoney(result.foreignAmount)} {currency.code}
                          </p>
                        )}
                        <p className="tnum mt-0.5 text-[10px] leading-relaxed text-muted">
                          實際匯率 每 {fmt(currency.unit, 0)} {currency.code} = HK$
                          {fmt(scaledRate(result.effectiveRate, currency.unit), currency.unitDecimals)} · 費用{" "}
                          {result.feePct >= 0 ? "+" : ""}
                          {fmt(result.feePct)}%（相對中間價）
                        </p>
                      </div>
                    );
                  })}
                </div>
                <p className="tnum mt-2 text-[11px] font-medium text-navy">
                  {comparison.winner === "tie"
                    ? "兩者成本相同。"
                    : settings.mode === "foreign"
                      ? `用${comparison.winner === "card" ? "信用卡" : "找換店／銀行"}可省約 HK$${fmtMoney(comparison.savingHkd)}。`
                      : `用${comparison.winner === "card" ? "信用卡" : "找換店／銀行"}可多得約 ${fmt(comparison.extraForeign)} ${currency.code}（約值 HK$${fmtMoney(comparison.savingHkd)}）。`}
                </p>
              </>
            ) : (
              <p className="mt-3 text-[11px] text-muted">輸入有效金額後會顯示比較結果。</p>
            )}
          </div>

          {/* Cheat sheet */}
          <div className="mt-5 border-t border-line pt-4">
            <h3 className="text-[13px] font-bold text-navy">
              速查表 · {currency.nameZh} {currency.code}
            </h3>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <table className="w-full text-[12px]">
                <thead>
                  <tr className="border-b border-line text-left text-[10px] text-muted">
                    <th className="py-1 pr-2 font-medium">{currency.code}</th>
                    <th className="py-1 text-right font-medium">約合港元</th>
                  </tr>
                </thead>
                <tbody>
                  {cheatSheetAmounts(currency).map((value) => (
                    <tr key={value} className="border-b border-line/60 last:border-0">
                      <td className="tnum py-1.5 pr-2 font-semibold text-navy">
                        {currency.symbol}
                        {fmt(value, 0)}
                      </td>
                      <td className="tnum py-1.5 text-right text-muted">HK${fmtMoney(toHkd(value, rate))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <table className="w-full text-[12px]">
                <thead>
                  <tr className="border-b border-line text-left text-[10px] text-muted">
                    <th className="py-1 pr-2 font-medium">港元</th>
                    <th className="py-1 text-right font-medium">約合 {currency.code}</th>
                  </tr>
                </thead>
                <tbody>
                  {[100, 500, 1000, 5000, 10000].map((value) => (
                    <tr key={value} className="border-b border-line/60 last:border-0">
                      <td className="tnum py-1.5 pr-2 font-semibold text-navy">HK${fmt(value, 0)}</td>
                      <td className="tnum py-1.5 text-right text-muted">
                        {currency.symbol}
                        {fmt(fromHkd(value, rate))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[9.5px] leading-relaxed text-faint">
              速查表以金管局每日中間價計算，未計找換店價差或信用卡費用；設定會儲存於此裝置瀏覽器（localStorage），可按「重設」清除。
            </p>
          </div>
        </>
      )}
    </section>
  );
}

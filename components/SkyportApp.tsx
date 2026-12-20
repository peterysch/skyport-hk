"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GATE_INDEX, resolveLocation } from "@/lib/terminal";
import type { GateLocation } from "@/lib/terminal";
import { formatDateZh, formatUpdated, hktDate, hktNow } from "@/lib/hkt";
import { filterFlights, isSoon, matchesQuery } from "@/lib/flights";
import { isAlert } from "@/lib/status";
import type { StatusFilter } from "@/lib/flights";
import type { Direction, Flight } from "@/lib/types";
import { BoardPanel } from "./BoardPanel";
import { CompactBoard } from "./CompactBoard";
import { Controls } from "./Controls";
import { Header } from "./Header";
import { PinnedFlights } from "./PinnedFlights";
import { TerminalMap } from "./TerminalMap";
import { TravelMode } from "./TravelMode";
import { useFlights } from "./useFlights";
import { usePins } from "./usePins";
import { RefreshIcon } from "./Icons";

export default function SkyportApp() {
  const { data, loading, refreshing, error, refresh } = useFlights();
  const { pins, toggle, remove, pinnedIds } = usePins();

  const [direction, setDirection] = useState<Direction>("departures");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedGate, setSelectedGate] = useState<string | null>(null);
  const [nowMinutes, setNowMinutes] = useState<number | null>(null);
  const autoSelected = useRef(false);

  useEffect(() => {
    const tick = () => setNowMinutes(hktNow().minutes);
    tick();
    const timer = window.setInterval(tick, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const departures = data?.departures.flights ?? EMPTY;
  const arrivals = data?.arrivals.flights ?? EMPTY;
  const boardFlights = direction === "departures" ? departures : arrivals;
  const otherFlights = direction === "departures" ? arrivals : departures;

  const allFlights = useMemo(() => [...departures, ...arrivals], [departures, arrivals]);
  const lookup = useMemo(() => new Map(allFlights.map((flight) => [flight.id, flight])), [allFlights]);
  const minutes = nowMinutes ?? 0;

  const filtered = useMemo(
    () => filterFlights(boardFlights, { query, filter, nowMinutes: minutes }),
    [boardFlights, query, filter, minutes],
  );

  const counts = useMemo(() => {
    const searched = query.trim() ? boardFlights.filter((flight) => matchesQuery(flight, query)) : boardFlights;
    return {
      all: searched.length,
      soon: searched.filter((flight) => isSoon(flight, minutes)).length,
      alert: searched.filter((flight) => isAlert(flight.statusCode, flight.delayMinutes)).length,
    };
  }, [boardFlights, query, minutes]);

  const alertCount = useMemo(
    () => allFlights.filter((flight) => isAlert(flight.statusCode, flight.delayMinutes)).length,
    [allFlights],
  );

  const selectedFlight = useMemo(
    () => (selectedId ? allFlights.find((flight) => flight.id === selectedId) ?? null : null),
    [allFlights, selectedId],
  );

  const location: GateLocation | null = useMemo(() => {
    if (selectedGate) {
      const gate = GATE_INDEX[selectedGate];
      if (gate) return gate;
    }
    if (selectedFlight) return resolveLocation(selectedFlight);
    return null;
  }, [selectedGate, selectedFlight]);

  useEffect(() => {
    if (autoSelected.current || boardFlights.length === 0) return;
    const next = boardFlights.find((flight) => isSoon(flight, minutes) && flight.gate);
    if (next?.gate) setSelectedGate(next.gate);
    autoSelected.current = true;
  }, [boardFlights, minutes]);

  const selectFlight = useCallback(
    (flight: Flight) => {
      setSelectedId(flight.id);
      setSelectedGate(null);
      if (flight.direction !== direction) setDirection(flight.direction);
    },
    [direction],
  );

  const selectGate = useCallback((gate: string | null) => {
    setSelectedGate(gate);
    setSelectedId(null);
  }, []);

  const resetFilters = useCallback(() => {
    setQuery("");
    setFilter("all");
  }, []);

  const switchDirection = useCallback(() => {
    setDirection((current) => (current === "departures" ? "arrivals" : "departures"));
  }, []);

  const dateLabel = data?.date ? formatDateZh(data.date) : formatDateZh(hktDate());
  const updatedLabel = data?.lastUpdated ? formatUpdated(data.lastUpdated) : "—";

  return (
    <>
      <Header />
      <main id="top" className="mx-auto max-w-[1560px] px-4 pb-10 pt-5 md:px-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[8.5px] font-semibold uppercase tracking-[0.26em] text-muted">
              Hong Kong International Airport · HKG
            </div>
            <h1 className="mt-1 text-[24px] font-bold tracking-tight text-navy sm:text-[28px]">香港機場實況</h1>
            <p className="mt-1 text-[11px] text-muted">
              {dateLabel} · 即時離港／抵港航班、閘口位置同安檢後步行時間。
            </p>
          </div>

          <div className="flex flex-wrap items-stretch gap-2">
            <Stat label="今日離港" en="DEPARTURES" value={departures.length} />
            <Stat label="今日抵港" en="ARRIVALS" value={arrivals.length} />
            <Stat label="延誤或取消" en="IRREGULAR" value={alertCount} tone={alertCount > 0 ? "alert" : "calm"} />
          </div>
        </div>

        <div className="mb-5">
          <Controls
            direction={direction}
            onDirection={setDirection}
            query={query}
            onQuery={setQuery}
            filter={filter}
            onFilter={setFilter}
            counts={counts}
            totalAll={boardFlights.length}
            refreshing={refreshing}
            onRefresh={refresh}
            updatedLabel={updatedLabel}
          />
        </div>

        {error && (
          <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-[#F2C879] bg-[#FDF7EA] px-3.5 py-2 text-[10.5px] text-[#8A6114]">
            <span className="font-semibold">{error}</span>
            {data && <span className="text-[#A98545]">現正顯示 {updatedLabel} 嘅最後資料。</span>}
            <button
              type="button"
              onClick={refresh}
              className="ml-auto flex items-center gap-1 rounded-full border border-[#E2BE7C] px-2 py-0.5 font-medium transition-colors hover:bg-white"
            >
              <RefreshIcon className="h-3 w-3" /> 重試
            </button>
          </div>
        )}

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)] xl:items-start">
          <div className="min-w-0 space-y-5">
            <PinnedFlights
              pins={pins}
              lookup={lookup}
              nowMinutes={minutes}
              onRemove={remove}
              onSelect={selectFlight}
            />

            {error && !data ? (
              <div className="rounded-[14px] border border-line bg-white px-6 py-14 text-center shadow-card">
                <p className="text-[14px] font-semibold text-navy">未能載入航班資料</p>
                <p className="mt-1 text-[11px] text-muted">機場資料服務暫時未能連接，請稍後再試。</p>
                <button
                  type="button"
                  onClick={refresh}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-navy px-4 py-2 text-[11px] font-medium text-white transition-opacity hover:opacity-90"
                >
                  <RefreshIcon className="h-3.5 w-3.5" /> 重新載入
                </button>
              </div>
            ) : (
              <BoardPanel
                direction={direction}
                flights={filtered}
                totalCount={boardFlights.length}
                pinnedIds={pinnedIds}
                selectedId={selectedId}
                onSelect={selectFlight}
                onTogglePin={toggle}
                loading={loading}
                listKey={`${direction}:${filter}:${query}`}
                nowMinutes={minutes}
                onResetFilters={resetFilters}
              />
            )}

            <CompactBoard
              direction={direction === "departures" ? "arrivals" : "departures"}
              flights={otherFlights}
              nowMinutes={minutes}
              onSwitch={switchDirection}
              onOpen={selectFlight}
            />
          </div>

          <div className="min-w-0 xl:sticky xl:top-[92px]">
            <TerminalMap
              direction={direction}
              onDirection={setDirection}
              flights={boardFlights}
              location={location}
              selectedFlight={selectedFlight}
              onSelectGate={selectGate}
              onSelectFlight={selectFlight}
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-0.5 text-[9px] text-muted">
              <span>步行時間由 T1 安檢閘口起計，實際時間因步速及 APM 班次而異。</span>
              <span className="flex items-center gap-1.5">
                <span className="h-[5px] w-[5px] rounded-full bg-[#2FBF71]" />
                機場管理局實時資料
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <TravelMode />
        </div>

        <footer className="mt-8 border-t border-line pt-4 text-[9.5px] leading-relaxed text-muted">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p>
              資料來源：香港機場管理局（HKIA）、香港金融管理局（HKMA，每日匯率）· 所有時間均為香港時間 HKT ·
              航班及匯率資料僅供參考，實際安排以機場、航空公司及找換店／銀行公佈為準。
            </p>
            <p className="font-medium text-navy/60">SkyPort HK · 香港機場實況通</p>
          </div>
        </footer>
      </main>
    </>
  );
}

const EMPTY: Flight[] = [];

function Stat({
  label,
  en,
  value,
  tone = "default",
}: {
  label: string;
  en: string;
  value: number;
  tone?: "default" | "alert" | "calm";
}) {
  return (
    <div className="flex min-w-[88px] flex-col justify-center rounded-xl border border-line bg-white px-3 py-2 shadow-card">
      <span className="flex items-baseline gap-1.5 text-[8px] font-semibold uppercase tracking-[0.14em] text-muted">
        {label}
        <span className="hidden text-[6.5px] text-muted/60 sm:inline">{en}</span>
      </span>
      <span
        className={`tnum font-mono text-[19px] font-semibold leading-tight ${
          tone === "alert" ? "text-[#C2410C]" : "text-navy"
        }`}
      >
        {String(value).padStart(3, "0")}
      </span>
    </div>
  );
}

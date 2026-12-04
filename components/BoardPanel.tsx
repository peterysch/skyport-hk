"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Flight } from "@/lib/types";
import { FlightRow } from "./FlightRow";
import { PlaneIcon } from "./Icons";

function useRowMetrics() {
  const [metrics, setMetrics] = useState({ rowHeight: 54, viewRows: 8 });
  useEffect(() => {
    const media = window.matchMedia("(min-width: 640px)");
    const apply = () =>
      setMetrics(media.matches ? { rowHeight: 54, viewRows: 8 } : { rowHeight: 68, viewRows: 6 });
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);
  return metrics;
}

interface BoardPanelProps {
  direction: Flight["direction"];
  flights: Flight[];
  totalCount: number;
  pinnedIds: Set<string>;
  selectedId: string | null;
  onSelect: (flight: Flight) => void;
  onTogglePin: (flight: Flight) => void;
  loading: boolean;
  listKey: string;
  nowMinutes: number;
  onResetFilters: () => void;
}

const LABELS = {
  departures: {
    zh: "即時離港",
    en: "LIVE DEPARTURES",
    place: "目的地",
    placeEn: "TO",
    counter: "登記櫃位",
    counterEn: "CHECK-IN",
    gate: "閘口",
    gateEn: "GATE",
  },
  arrivals: {
    zh: "即時抵港",
    en: "LIVE ARRIVALS",
    place: "來自",
    placeEn: "FROM",
    counter: "行李認領",
    counterEn: "BAGGAGE",
    gate: "大堂",
    gateEn: "HALL",
  },
};

export function BoardPanel({
  direction,
  flights,
  totalCount,
  pinnedIds,
  selectedId,
  onSelect,
  onTogglePin,
  loading,
  listKey,
  nowMinutes,
  onResetFilters,
}: BoardPanelProps) {
  const { rowHeight, viewRows } = useRowMetrics();
  const viewportRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const labels = LABELS[direction];
  const height = rowHeight * viewRows;

  const lastAnchor = useRef("");

  useEffect(() => {
    const node = viewportRef.current;
    if (!node || flights.length === 0) return;
    const key = `${listKey}:${rowHeight}`;
    if (lastAnchor.current === key) return;
    lastAnchor.current = key;

    // Land on the flight leaving/landing around now instead of 00:05.
    const anchorIndex = flights.findIndex((flight) => flight.scheduledMinutes >= nowMinutes - 15);
    const index = anchorIndex < 0 ? 0 : Math.max(0, anchorIndex - 1);
    const target = index * rowHeight + 1;
    node.scrollTop = target;
    setScrollTop(target);
  }, [flights, listKey, nowMinutes, rowHeight]);

  const start = Math.max(0, Math.floor(scrollTop / rowHeight) - 2);
  const end = Math.min(flights.length, Math.ceil((scrollTop + height) / rowHeight) + 3);
  const visible = useMemo(() => flights.slice(start, end), [flights, start, end]);

  return (
    <section id="flights" aria-labelledby={`board-${direction}`} className="min-w-0">
      <div className="mb-2.5 flex items-end justify-between gap-3 px-0.5">
        <div className="flex items-center gap-2.5">
          <PlaneIcon className="h-[22px] w-[22px] -rotate-45 text-sky" />
          <h2 id={`board-${direction}`} className="flex items-baseline gap-2.5">
            <span className="text-[20px] font-bold tracking-tight text-navy sm:text-[22px]">{labels.zh}</span>
            <span className="text-[9px] font-semibold uppercase tracking-[0.24em] text-muted">{labels.en}</span>
          </h2>
        </div>
        <div className="flex items-baseline gap-2 text-[10px] text-muted">
          <span className="tnum font-mono text-[11px] font-semibold text-navy/80">{flights.length}</span>
          <span>/ {totalCount} 班</span>
        </div>
      </div>

      <div className="board-shell overflow-hidden rounded-[14px]">
        <div className="row-grid border-b border-white/10 bg-white/[0.02] px-3 py-2 text-[8px] font-semibold uppercase tracking-[0.16em] text-white/30 sm:px-4 sm:text-[8.5px]">
          <div style={{ gridArea: "time" }}>
            時間<span className="hidden sm:inline"> TIME</span>
          </div>
          <div style={{ gridArea: "flight" }}>航班 FLIGHT</div>
          <div style={{ gridArea: "place" }} className="hidden sm:block">
            {labels.place} {labels.placeEn}
          </div>
          <div style={{ gridArea: "aisle" }} className="hidden sm:block">
            {labels.counterEn}
          </div>
          <div style={{ gridArea: "gate" }} className="hidden sm:block">
            {labels.gateEn}
          </div>
          <div style={{ gridArea: "status" }} className="pl-1">
            狀態 STATUS
          </div>
        </div>

        <div
          ref={viewportRef}
          onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
          className="board-scroll overflow-y-auto"
          style={{ height }}
          data-testid={`board-${direction}`}
        >
          {loading && flights.length === 0 ? (
            <div className="space-y-0">
              {Array.from({ length: 7 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-4 border-b border-white/5 px-4"
                  style={{ height: rowHeight }}
                >
                  <div className="h-4 w-12 animate-pulse rounded bg-white/10" />
                  <div className="h-4 w-24 animate-pulse rounded bg-white/[0.07]" />
                  <div className="h-4 flex-1 animate-pulse rounded bg-white/[0.05]" />
                  <div className="h-4 w-14 animate-pulse rounded bg-white/[0.07]" />
                </div>
              ))}
            </div>
          ) : flights.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
              <p className="text-[13px] font-medium text-white/70">搵唔到符合嘅航班</p>
              <p className="text-[10.5px] text-white/35">試下清除搜尋或者轉去「全部」狀態</p>
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-1 rounded-full border border-white/15 px-3 py-1 text-[10.5px] text-white/70 transition-colors hover:border-white/35 hover:text-white"
              >
                清除篩選
              </button>
            </div>
          ) : (
            <div style={{ height: flights.length * rowHeight, position: "relative" }}>
              <div style={{ position: "absolute", top: start * rowHeight, left: 0, right: 0 }}>
                {visible.map((flight) => (
                  <FlightRow
                    key={flight.id}
                    flight={flight}
                    selected={flight.id === selectedId}
                    pinned={pinnedIds.has(flight.id)}
                    onSelect={onSelect}
                    onTogglePin={onTogglePin}
                    height={rowHeight}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/10 bg-white/[0.02] px-3 py-2 text-[9px] text-white/30 sm:px-4">
          <span className="truncate">
            {flights.length > 0 ? `顯示 ${Math.min(flights.length, end)} / ${flights.length} 班 · 捲動查看全日` : "—"}
          </span>
          <span className="hidden items-center gap-1.5 sm:flex">
            <span className="h-1 w-1 rounded-full bg-[#4BD8A0]" />
            香港時間 HKT
          </span>
        </div>
      </div>
    </section>
  );
}

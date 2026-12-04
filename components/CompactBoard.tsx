"use client";

import { useMemo } from "react";
import { minutesUntil, isSoon } from "@/lib/flights";
import type { Flight } from "@/lib/types";
import { ChevronRightIcon, PlaneIcon } from "./Icons";
import { StatusDot, toneTextColor } from "./StatusBadge";

interface CompactBoardProps {
  direction: Flight["direction"];
  flights: Flight[];
  nowMinutes: number;
  onSwitch: () => void;
  onOpen: (flight: Flight) => void;
}

export function CompactBoard({ direction, flights, nowMinutes, onSwitch, onOpen }: CompactBoardProps) {
  const upcoming = useMemo(() => {
    const soon = flights.filter((flight) => isSoon(flight, nowMinutes));
    const pool = soon.length > 0 ? soon : flights;
    return [...pool].sort((a, b) => Math.abs(minutesUntil(a, nowMinutes)) - Math.abs(minutesUntil(b, nowMinutes))).slice(0, 5);
  }, [flights, nowMinutes]);

  const isDeparture = direction === "departures";

  return (
    <section className="overflow-hidden rounded-[14px] border border-line bg-white shadow-card">
      <div className="flex items-center justify-between gap-3 border-b border-line px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <PlaneIcon className={`h-[16px] w-[16px] -rotate-45 ${isDeparture ? "text-sky" : "text-[#8B5CF6]"}`} />
          <h2 className="flex items-baseline gap-2">
            <span className="text-[13px] font-bold text-navy">即時{isDeparture ? "離港" : "抵港"}</span>
            <span className="text-[7px] font-semibold uppercase tracking-[0.2em] text-muted">
              {isDeparture ? "DEPARTURES" : "ARRIVALS"}
            </span>
          </h2>
        </div>
        <button
          type="button"
          onClick={onSwitch}
          className="flex items-center gap-0.5 text-[9.5px] font-medium text-sky transition-colors hover:text-navy"
        >
          查看全部
          <ChevronRightIcon className="h-3 w-3" />
        </button>
      </div>

      <div className="divide-y divide-line/70">
        {upcoming.length === 0 ? (
          <p className="px-3.5 py-4 text-[10.5px] text-muted">今日暫時未有航班資料。</p>
        ) : (
          upcoming.map((flight) => (
            <button
              key={flight.id}
              type="button"
              onClick={() => onOpen(flight)}
              className="grid w-full grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-2 px-3.5 py-2 text-left transition-colors hover:bg-paper sm:grid-cols-[54px_minmax(0,1fr)_minmax(0,0.8fr)_auto]"
            >
              <span className="tnum font-mono text-[12.5px] font-semibold text-navy">{flight.time}</span>
              <span className="min-w-0">
                <span className="block truncate text-[11.5px] font-semibold text-navy">{flight.primaryNumber}</span>
                <span className="block truncate text-[9px] text-muted">{flight.airline?.zh}</span>
              </span>
              <span className="hidden min-w-0 truncate text-[10px] text-muted sm:block">
                {isDeparture ? "往 " : "來自 "}
                {flight.place.cityZh}
                <span className="ml-1 text-[8.5px] text-muted/70">{flight.place.code}</span>
              </span>
              <span className={`flex items-center gap-1 text-[9.5px] font-semibold ${toneTextColor(flight.tone)}`}>
                <StatusDot tone={flight.tone} />
                <span className="hidden sm:inline">{flight.statusLabelZh}</span>
                <span className="sm:hidden">
                  {isDeparture
                    ? flight.gate
                      ? `閘 ${flight.gate}`
                      : "—"
                    : flight.baggage
                      ? `行李 ${flight.baggage}`
                      : "—"}
                </span>
              </span>
            </button>
          ))
        )}
      </div>
    </section>
  );
}

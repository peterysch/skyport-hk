"use client";

import { countdownLabel } from "@/lib/flights";
import type { PinRecord } from "@/lib/pins";
import type { Flight } from "@/lib/types";
import { CloseIcon, StarIcon } from "./Icons";
import { StatusDot, toneTextColor } from "./StatusBadge";

interface PinnedFlightsProps {
  pins: PinRecord[];
  lookup: Map<string, Flight>;
  nowMinutes: number;
  onRemove: (id: string) => void;
  onSelect: (flight: Flight) => void;
}

export function PinnedFlights({ pins, lookup, nowMinutes, onRemove, onSelect }: PinnedFlightsProps) {
  return (
    <section id="pinned" aria-label="我的航班" className="scroll-mt-24">
      {pins.length === 0 ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-line bg-white/60 px-3.5 py-2.5 text-[10.5px] text-muted">
          <StarIcon className="h-3.5 w-3.5 text-[#F0A11B]" />
          <span>
            按航班右邊嘅 <span className="font-semibold text-navy/80">★</span> 釘選航班，一眼睇到閘口、行李帶同倒數。
          </span>
        </div>
      ) : (
        <div>
          <div className="mb-2 flex items-baseline justify-between px-0.5">
            <h2 className="flex items-baseline gap-2">
              <span className="text-[13px] font-bold text-navy">我的航班</span>
              <span className="text-[7.5px] font-semibold uppercase tracking-[0.22em] text-muted">MY FLIGHTS</span>
            </h2>
            <span className="text-[9.5px] text-muted">{pins.length} 班追蹤中</span>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1 [scrollbar-width:thin]">
            {pins.map((pin) => {
              const flight = lookup.get(pin.id);
              const countdown = flight ? countdownLabel(flight, nowMinutes) : null;
              return (
                <article
                  key={pin.id}
                  className="group relative w-[228px] shrink-0 rounded-xl border border-line bg-white p-3 shadow-card transition-shadow hover:shadow-float"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[8px] font-semibold uppercase tracking-[0.16em] text-muted">
                      <span className={`h-1.5 w-1.5 rounded-full ${pin.direction === "departures" ? "bg-sky" : "bg-[#8B5CF6]"}`} />
                      {pin.direction === "departures" ? "離港 DEP" : "抵港 ARR"}
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(pin.id)}
                      aria-label={`取消釘選 ${pin.number}`}
                      className="rounded p-0.5 text-muted/50 transition-colors hover:text-navy"
                    >
                      <CloseIcon className="h-3 w-3" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => flight && onSelect(flight)}
                    className="mt-1 block w-full text-left"
                    aria-label={`查看 ${pin.number}`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-[15.5px] font-bold tracking-wide text-navy">{pin.number}</div>
                        <div className="truncate text-[10.5px] text-muted">
                          {pin.placeZh} <span className="text-[9px] text-muted/70">{pin.placeCode}</span>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="tnum font-mono text-[14px] font-semibold text-navy">{flight?.time ?? pin.time}</div>
                        {countdown && <div className="text-[8.5px] font-medium text-[#C07A08]">{countdown}</div>}
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2 border-t border-line/70 pt-2">
                      <div className="flex items-center gap-1.5">
                        {pin.direction === "departures" ? (
                          <span className="rounded bg-[#F0F3F7] px-1.5 py-[2px] text-[9px] font-medium text-navy/75">
                            閘 {flight?.gate || pin.gate || "—"}
                          </span>
                        ) : (
                          <>
                            <span className="rounded bg-[#F0F3F7] px-1.5 py-[2px] text-[9px] font-medium text-navy/75">
                              行李 {flight?.baggage || pin.baggage || "—"}
                            </span>
                            <span className="rounded bg-[#F0F3F7] px-1.5 py-[2px] text-[9px] font-medium text-navy/75">
                              Hall {(flight?.hall || pin.hall || "—")}
                            </span>
                          </>
                        )}
                      </div>
                      {flight ? (
                        <span className={`flex items-center gap-1 text-[9.5px] font-semibold ${toneTextColor(flight.tone)}`}>
                          <StatusDot tone={flight.tone} />
                          {flight.statusLabelZh}
                        </span>
                      ) : (
                        <span className="text-[9px] text-muted/70">今日航班已完結</span>
                      )}
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

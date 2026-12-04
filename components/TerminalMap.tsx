"use client";

import { useMemo, useState } from "react";
import type { Flight } from "@/lib/types";
import type { GateLocation } from "@/lib/terminal";
import { GATE_LOCATIONS, MAP_VIEWBOX, resolveLocation, walkingSummary } from "@/lib/terminal";
import { ChevronRightIcon, CloseIcon, MinusIcon, PlaneIcon, PlusIcon, TargetIcon, TrainIcon, WalkIcon } from "./Icons";
import { StatusDot, toneTextColor } from "./StatusBadge";

interface TerminalMapProps {
  direction: Flight["direction"];
  onDirection: (direction: Flight["direction"]) => void;
  flights: Flight[];
  location: GateLocation | null;
  selectedFlight: Flight | null;
  onSelectGate: (gate: string | null) => void;
  onSelectFlight: (flight: Flight) => void;
}

const MAP_BG = "#F1F6FB";

function GateMarker({
  gate,
  active,
  selected,
  onSelect,
}: {
  gate: GateLocation;
  active: boolean;
  selected: boolean;
  onSelect: (gate: GateLocation) => void;
}) {
  const fill = selected ? "#F0A11B" : active ? "#D9EAFF" : "#FFFFFF";
  const stroke = selected ? "#B87A0C" : active ? "#8FB6DE" : "#D5E1ED";
  const color = selected ? "#FFFFFF" : active ? "#1E4266" : "#7C90A8";
  const compact = gate.zone === "midfield";
  const width = gate.gate.length > 2 ? (compact ? 23 : 27) : 27;
  const height = compact ? 15 : 17;

  return (
    <g
      className="gate-marker"
      role="button"
      tabIndex={0}
      aria-label={`${gate.gate} 號閘口，${gate.zoneZh}，步行約 ${gate.walkMinutes} 分鐘`}
      aria-pressed={selected}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(gate);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect(gate);
        }
      }}
    >
      {selected && (
        <circle cx={gate.x} cy={gate.y} r={11} fill="none" stroke="#F0A11B" strokeWidth={2} className="pulse-ring" />
      )}
      <rect
        x={gate.x - width / 2 - 5}
        y={gate.y - height / 2 - 5}
        width={width + 10}
        height={height + 10}
        fill="transparent"
      />
      <rect
        x={gate.x - width / 2}
        y={gate.y - height / 2}
        width={width}
        height={height}
        rx={4}
        fill={fill}
        stroke={stroke}
        strokeWidth={selected ? 1.6 : 1}
      />
      <text
        x={gate.x}
        y={gate.y + (compact ? 2.7 : 3)}
        textAnchor="middle"
        fontSize={gate.gate.length > 2 ? 7.6 : 8.8}
        fontWeight={selected || active ? 700 : 500}
        fill={color}
        fontFamily="SFMono-Regular, Menlo, Consolas, monospace"
      >
        {gate.gate}
      </text>
    </g>
  );
}

export function TerminalMap({
  direction,
  onDirection,
  flights,
  location,
  selectedFlight,
  onSelectGate,
  onSelectFlight,
}: TerminalMapProps) {
  const [zoom, setZoom] = useState(1);

  const inUse = useMemo(() => {
    const gates = new Set<string>();
    for (const flight of flights) {
      if (flight.direction === "departures") {
        if (flight.gate) gates.add(flight.gate.trim());
      } else if (flight.stand) {
        const resolved = resolveLocation(flight);
        if (/^\d+$/.test(resolved.gate)) gates.add(resolved.gate);
      }
    }
    return gates;
  }, [flights]);

  const gateFlights = useMemo(() => {
    if (!location) return [];
    const key = location.gate.toUpperCase();
    return flights
      .filter((flight) => {
        if (flight.direction === "departures") return flight.gate.toUpperCase() === key;
        return flight.stand.toUpperCase() === location.key.toUpperCase();
      })
      .slice(0, 3);
  }, [flights, location]);

  const displayFlight = selectedFlight ?? gateFlights[0] ?? null;
  const origin = location
    ? `${(location.x / MAP_VIEWBOX.width) * 100}% ${(location.y / MAP_VIEWBOX.height) * 100}%`
    : "50% 50%";

  return (
    <section id="map" aria-labelledby="map-title" className="scroll-mt-24">
      <div className="mb-2.5 flex items-end justify-between gap-3 px-0.5">
        <h2 id="map-title" className="flex items-baseline gap-2.5">
          <span className="text-[20px] font-bold tracking-tight text-navy sm:text-[22px]">航廈地圖</span>
          <span className="text-[9px] font-semibold uppercase tracking-[0.24em] text-muted">TERMINAL MAP</span>
        </h2>
        <div className="flex rounded-full bg-white p-0.5 shadow-sm ring-1 ring-line">
          {(
            [
              { id: "departures", zh: "出發" },
              { id: "arrivals", zh: "抵達" },
            ] as { id: Flight["direction"]; zh: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onDirection(item.id)}
              aria-pressed={direction === item.id}
              className={`rounded-full px-2.5 py-[3px] text-[9.5px] font-medium transition-colors ${
                direction === item.id ? "bg-navy text-white" : "text-muted hover:text-navy"
              }`}
            >
              {item.zh}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-[14px] border border-line bg-white shadow-card">
        <div className="relative">
          <div className="absolute left-2.5 top-2.5 z-10 flex flex-col overflow-hidden rounded-lg border border-line bg-white/95 shadow-sm backdrop-blur">
            <button
              type="button"
              onClick={() => setZoom((value) => Math.min(2.4, Math.round((value + 0.35) * 100) / 100))}
              aria-label="放大航廈地圖"
              className="flex h-7 w-7 items-center justify-center text-navy/70 transition-colors hover:bg-paper hover:text-navy"
            >
              <PlusIcon className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((value) => Math.max(1, Math.round((value - 0.35) * 100) / 100))}
              aria-label="縮小航廈地圖"
              className="flex h-7 w-7 items-center justify-center border-y border-line text-navy/70 transition-colors hover:bg-paper hover:text-navy"
            >
              <MinusIcon className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              aria-label="重設地圖縮放"
              className="flex h-7 w-7 items-center justify-center text-navy/70 transition-colors hover:bg-paper hover:text-navy"
            >
              <TargetIcon className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="overflow-hidden" style={{ aspectRatio: `${MAP_VIEWBOX.width} / ${MAP_VIEWBOX.height}` }}>
            <svg
              viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`}
              className="h-full w-full transition-transform duration-300 ease-out"
              style={{ transform: `scale(${zoom})`, transformOrigin: origin }}
              role="img"
              aria-label="香港國際機場一號客運大樓、衛星客運廊及中場客運廊閘口分佈圖"
              onClick={() => onSelectGate(null)}
            >
              <defs>
                <pattern id="map-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <circle cx="1" cy="1" r="0.9" fill="#D7E3EF" />
                </pattern>
              </defs>
              <rect width={MAP_VIEWBOX.width} height={MAP_VIEWBOX.height} fill={MAP_BG} />
              <rect width={MAP_VIEWBOX.width} height={MAP_VIEWBOX.height} fill="url(#map-grid)" opacity="0.55" />

              {/* Automated People Mover routes */}
              <g fill="none" stroke="#C9A46B" strokeWidth="2" strokeDasharray="5 4" opacity="0.8" strokeLinecap="round">
                <path d="M300 388 L246 388 L176 318 L120 246" />
                <path d="M408 238 L408 160" />
                <path d="M444 420 L470 450 L470 470" />
                <path d="M288 434 L258 470" />
              </g>
              <g fill="#A98545" fontSize="6.6" fontWeight={700} letterSpacing="0.12em" fontFamily="Helvetica Neue, Arial, sans-serif">
                <text x="232" y="382">APM</text>
                <text x="414" y="204">APM</text>
                <text x="478" y="438">APM</text>
              </g>

              {/* Concourse structures */}
              <g stroke="#C6D7E8" strokeWidth="1.4">
                <line x1="462" y1="330" x2="790" y2="330" stroke="#D6E4F2" strokeWidth="44" strokeLinecap="round" />
                <line x1="462" y1="330" x2="790" y2="330" stroke="#F7FBFF" strokeWidth="24" strokeLinecap="round" />
                <line x1="470" y1="250" x2="750" y2="115" stroke="#D6E4F2" strokeWidth="38" strokeLinecap="round" />
                <line x1="470" y1="250" x2="750" y2="115" stroke="#F7FBFF" strokeWidth="20" strokeLinecap="round" />
                <line x1="290" y1="300" x2="78" y2="196" stroke="#D6E4F2" strokeWidth="32" strokeLinecap="round" />
                <line x1="290" y1="300" x2="78" y2="196" stroke="#F7FBFF" strokeWidth="16" strokeLinecap="round" />

                <rect x="288" y="238" width="176" height="184" rx="16" fill="#E4EEF9" />
                <rect x="298" y="248" width="156" height="164" rx="11" fill="#F4F9FE" stroke="none" />

                <rect x="300" y="55" width="220" height="95" rx="12" fill="#E4EEF9" />
                <rect x="309" y="64" width="202" height="77" rx="8" fill="#F4F9FE" stroke="none" />

                <rect x="430" y="470" width="370" height="180" rx="12" fill="#E4EEF9" />
                <rect x="439" y="479" width="352" height="162" rx="8" fill="#F4F9FE" stroke="none" />

                <rect x="90" y="470" width="156" height="86" rx="10" fill="#EDF3F9" strokeDasharray="4 3" />
              </g>

              {/* Main terminal labels */}
              <g fontFamily="Helvetica Neue, Arial, PingFang HK, sans-serif">
                <text x="376" y="306" textAnchor="middle" fontSize="16" fontWeight={700} fill="#24425F" letterSpacing="0.06em">
                  T1
                </text>
                <text x="376" y="321" textAnchor="middle" fontSize="7.4" fontWeight={600} fill="#5F7893" letterSpacing="0.14em">
                  客運大樓
                </text>
                <text x="376" y="331" textAnchor="middle" fontSize="5.3" fill="#8AA0B6" letterSpacing="0.2em">
                  MAIN TERMINAL
                </text>
                <g transform="translate(354 358)">
                  <circle cx="0" cy="0" r="8.5" fill="#FFFFFF" stroke="#AFC5DA" strokeWidth="1.2" />
                  <path d="M-3.4 0.2  -0.8 2.8  3.6 -2.2" fill="none" stroke="#4C7CA6" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                </g>
                <text x="368" y="361" fontSize="6.8" fontWeight={600} fill="#5F7893">
                  安檢 SECURITY
                </text>
              </g>

              {/* Zone labels */}
              <g fontFamily="Helvetica Neue, Arial, PingFang HK, sans-serif" textAnchor="middle">
                <text x="626" y="378" fontSize="9.4" fontWeight={700} fill="#3E5C7A" letterSpacing="0.08em">東客運廊</text>
                <text x="626" y="388" fontSize="5.4" fill="#8AA0B6" letterSpacing="0.16em">EAST CONCOURSE</text>

                <text x="648" y="84" fontSize="9.2" fontWeight={700} fill="#3E5C7A" letterSpacing="0.08em" transform="rotate(-27 648 84)">東北客運廊</text>

                <text x="170" y="340" fontSize="9.2" fontWeight={700} fill="#3E5C7A" letterSpacing="0.08em">西客運廊</text>
                <text x="170" y="350" fontSize="5.2" fill="#8AA0B6" letterSpacing="0.14em">WEST CONCOURSE</text>

                <text x="410" y="105" fontSize="8.8" fontWeight={700} fill="#3E5C7A" letterSpacing="0.06em">北衛星客運廊</text>
                <text x="410" y="114" fontSize="5.1" fill="#8AA0B6" letterSpacing="0.13em">NORTH SATELLITE</text>

                <text x="615" y="454" fontSize="9.2" fontWeight={700} fill="#3E5C7A" letterSpacing="0.08em">中場客運廊</text>
                <text x="615" y="464" fontSize="5.2" fill="#8AA0B6" letterSpacing="0.15em">MIDFIELD CONCOURSE</text>

                <text x="168" y="512" fontSize="8.8" fontWeight={700} fill="#5A718C" letterSpacing="0.06em">二號客運大樓</text>
                <text x="168" y="521" fontSize="5.1" fill="#8AA0B6" letterSpacing="0.14em">TERMINAL 2 · 5XX</text>
              </g>

              {/* Gates */}
              <g>
                {GATE_LOCATIONS.map((gate) => (
                  <GateMarker
                    key={gate.gate}
                    gate={gate}
                    active={inUse.has(gate.gate)}
                    selected={location?.gate === gate.gate && location.zone === gate.zone}
                    onSelect={(selected) => onSelectGate(selected.gate)}
                  />
                ))}
              </g>

              {/* Selected arrival stand that is not a numbered gate */}
              {location && location.known && !/^\d+$/.test(location.gate) && (
                <g>
                  <circle cx={location.x} cy={location.y} r="12" fill="none" stroke="#F0A11B" strokeWidth="2" className="pulse-ring" />
                  <circle cx={location.x} cy={location.y} r="5" fill="#F0A11B" stroke="#FFFFFF" strokeWidth="1.5" />
                  <text
                    x={location.x}
                    y={location.y - 18}
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight={700}
                    fill="#B87A0C"
                    fontFamily="SFMono-Regular, Menlo, monospace"
                  >
                    {location.key}
                  </text>
                </g>
              )}

              {/* North arrow */}
              <g transform="translate(776 40)" fill="#5F7893" fontFamily="Helvetica Neue, Arial, sans-serif">
                <path d="M0 -12 4 -2 0 -5 -4 -2Z" fill="#5F7893" />
                <text x="0" y="9" textAnchor="middle" fontSize="6.4" fontWeight={700} letterSpacing="0.1em">N</text>
              </g>
            </svg>
          </div>
        </div>

        {/* Gate detail */}
        <div className="relative mx-2.5 -mt-4 mb-2.5 rounded-xl border border-line bg-white/95 p-3 shadow-float backdrop-blur">
          {location ? (
            <>
              <button
                type="button"
                onClick={() => onSelectGate(null)}
                aria-label="關閉閘口詳情"
                className="absolute right-2 top-2 rounded p-1 text-muted/60 transition-colors hover:text-navy"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F0A11B]/12 text-[#C07A08]">
                  <PlaneIcon className="h-[18px] w-[18px] -rotate-45" />
                </span>
                <div className="min-w-0 flex-1 pr-5">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <h3 className="text-[15px] font-bold tracking-tight text-navy">
                      {/^\d+$/.test(location.gate) ? `${location.gate} 號閘口` : `停機位 ${location.key}`}
                    </h3>
                    <span className="text-[8.5px] font-medium uppercase tracking-[0.14em] text-muted">{location.zoneEn}</span>
                  </div>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[9.5px] text-muted">
                    <span className="flex items-center gap-1">
                      <WalkIcon className="h-[11px] w-[11px]" />
                      {walkingSummary(location)}
                    </span>
                    {location.apm && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF3E3] px-1.5 py-[1px] text-[8.5px] font-semibold text-[#A9741A]">
                        <TrainIcon className="h-[10px] w-[10px]" /> 需乘 APM
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {displayFlight ? (
                <div className="mt-2 border-t border-line/80 pt-2">
                  <div className="mb-1 flex items-center justify-between text-[8px] font-semibold uppercase tracking-[0.16em] text-muted/80">
                    <span>{gateFlights.length > 0 ? "此閘口航班" : "已選航班"}</span>
                    <span>{direction === "departures" ? "GATE FLIGHTS" : "ARRIVALS"}</span>
                  </div>
                  <div className="space-y-1">
                    {(gateFlights.length > 0 ? gateFlights : [displayFlight]).map((flight) => (
                      <button
                        key={flight.id}
                        type="button"
                        onClick={() => onSelectFlight(flight)}
                        className="flex w-full items-center gap-2 rounded-md px-1 py-1 text-left transition-colors hover:bg-paper"
                      >
                        <span className="tnum w-9 shrink-0 font-mono text-[10.5px] font-semibold text-navy">{flight.time}</span>
                        <span className="w-[62px] shrink-0 truncate text-[10.5px] font-bold text-navy">{flight.primaryNumber}</span>
                        <span className="min-w-0 flex-1 truncate text-[10px] text-muted">
                          {flight.place.cityZh} {flight.place.code}
                        </span>
                        <span className={`flex shrink-0 items-center gap-1 text-[9px] font-semibold ${toneTextColor(flight.tone)}`}>
                          <StatusDot tone={flight.tone} />
                          {flight.statusLabelZh}
                        </span>
                        <ChevronRightIcon className="h-3 w-3 shrink-0 text-muted/40" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-2 border-t border-line/80 pt-2 text-[9.5px] text-muted">
                  今日呢個位置暫時未見航班。
                </p>
              )}
            </>
          ) : (
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky/10 text-sky">
                <WalkIcon className="h-[18px] w-[18px]" />
              </span>
              <div>
                <h3 className="text-[12.5px] font-semibold text-navy">點擊閘口或航班</h3>
                <p className="text-[9.5px] text-muted">睇清楚位置、安檢後步行時間同是否需要搭 APM。</p>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-1.5 border-t border-line px-3 py-2 text-[8.5px] text-muted sm:grid-cols-4">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-3 rounded-[2px] border border-[#8FB6DE] bg-[#D9EAFF]" /> 使用中
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-3 rounded-[2px] border border-[#D5E1ED] bg-white" /> 閘口
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-3 rounded-[2px] bg-[#F0A11B]" /> 已選
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-[2px] w-3 border-t-2 border-dashed border-[#C9A46B]" /> APM 路線
          </span>
        </div>
      </div>
    </section>
  );
}

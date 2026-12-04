import { airlineColor } from "@/lib/airlines";
import type { Flight } from "@/lib/types";
import { StarIcon } from "./Icons";
import { StatusBadge } from "./StatusBadge";

interface FlightRowProps {
  flight: Flight;
  selected: boolean;
  pinned: boolean;
  onSelect: (flight: Flight) => void;
  onTogglePin: (flight: Flight) => void;
  height: number;
}

function AirlineBadge({ flight }: { flight: Flight }) {
  return (
    <span
      className="flex h-[18px] w-[26px] shrink-0 items-center justify-center rounded-[3px] text-[9px] font-bold tracking-wide text-white"
      style={{ backgroundColor: airlineColor(flight.airline?.icao) }}
      aria-hidden="true"
    >
      {flight.airline?.iata ?? flight.primaryNumber.slice(0, 2)}
    </span>
  );
}

export function FlightRow({ flight, selected, pinned, onSelect, onTogglePin, height }: FlightRowProps) {
  const codeshares = flight.numbers.slice(1).map((number) => number.no);
  const isDeparture = flight.direction === "departures";
  const counterLabel = isDeparture
    ? `櫃 ${flight.aisle || "—"}`
    : `行李 ${flight.baggage || "—"}${flight.hall ? ` · Hall ${flight.hall}` : ""}`;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${flight.primaryNumber} ${flight.place.cityZh} ${flight.time} ${flight.statusLabelZh}`}
      aria-pressed={selected}
      data-selected={selected}
      data-flight-id={flight.id}
      onClick={() => onSelect(flight)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect(flight);
        }
      }}
      className="board-row row-grid relative cursor-pointer px-3 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#F0A11B] sm:px-4"
      style={{ height }}
    >
      <div style={{ gridArea: "time" }} className="tnum font-mono text-[17px] font-semibold leading-none text-white/90 sm:text-[19px]">
        {flight.time}
      </div>

      <div style={{ gridArea: "flight" }} className="min-w-0">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <AirlineBadge flight={flight} />
          <span className="truncate text-[13.5px] font-semibold tracking-[0.02em] text-white sm:text-[15px]">
            {flight.primaryNumber}
          </span>
          {codeshares.length > 0 && (
            <span className="hidden truncate text-[9px] font-medium tracking-wide text-white/35 md:inline">
              {codeshares.slice(0, 2).join(" · ")}
              {codeshares.length > 2 ? ` +${codeshares.length - 2}` : ""}
            </span>
          )}
        </div>
        <div className="truncate text-[9px] text-white/35 sm:text-[9.5px]">{flight.airline?.zh}</div>
      </div>

      <div style={{ gridArea: "place" }} className="hidden min-w-0 sm:block">
        <div className="flex items-baseline gap-1.5 truncate">
          <span className="truncate text-[13.5px] font-medium text-white/90">{flight.place.cityZh}</span>
          <span className="shrink-0 text-[9.5px] font-medium tracking-wide text-white/40">{flight.place.code}</span>
        </div>
        <div className="truncate text-[8.5px] uppercase tracking-[0.13em] text-white/30">{flight.place.cityEn}</div>
      </div>

      <div style={{ gridArea: "aisle" }} className="hidden sm:block">
        <span className="inline-flex h-[22px] min-w-[24px] items-center justify-center rounded-[4px] border border-white/10 bg-white/[0.03] px-1 font-mono text-[11.5px] text-white/70">
          {isDeparture ? flight.aisle || "—" : flight.baggage || "—"}
        </span>
        <div className="mt-0.5 text-[7.5px] uppercase tracking-[0.12em] text-white/25">
          {isDeparture ? "CHECK-IN" : "BAGGAGE"}
        </div>
      </div>

      <div style={{ gridArea: "gate" }} className="hidden sm:block">
        <span
          className={`inline-flex h-[22px] min-w-[28px] items-center justify-center rounded-[4px] px-1 font-mono text-[13px] font-semibold ${
            flight.tone === "amber" ? "bg-[#F0A11B]/15 text-[#F7B84B]" : "bg-white/[0.04] text-white/80"
          }`}
        >
          {flight.gate || flight.stand || "—"}
        </span>
        <div className="mt-0.5 text-[7.5px] uppercase tracking-[0.12em] text-white/25">
          {isDeparture ? "GATE" : "HALL " + (flight.hall || "—")}
        </div>
      </div>

      <div style={{ gridArea: "status" }} className="flex min-w-0 items-center justify-between gap-1 pl-1">
        <StatusBadge flight={flight} />
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onTogglePin(flight);
          }}
          aria-label={pinned ? `取消釘選 ${flight.primaryNumber}` : `釘選 ${flight.primaryNumber}`}
          aria-pressed={pinned}
          className={`shrink-0 rounded-md p-[3px] transition-colors sm:p-1 ${
            pinned ? "text-[#F0A11B]" : "text-white/20 hover:text-white/60"
          }`}
        >
          <StarIcon filled={pinned} className="h-[15px] w-[15px]" />
        </button>
      </div>

      <div
        style={{ gridArea: "meta" }}
        className="flex min-w-0 items-center gap-1.5 truncate text-[10px] text-white/45 sm:hidden"
      >
        <span className="truncate font-medium text-white/65">
          {flight.place.cityZh} {flight.place.code}
        </span>
        <span className="text-white/20">·</span>
        <span className="shrink-0">{counterLabel}</span>
        {isDeparture && flight.gate && (
          <>
            <span className="text-white/20">·</span>
            <span className="shrink-0">閘 {flight.gate}</span>
          </>
        )}
      </div>
    </div>
  );
}

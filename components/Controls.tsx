"use client";

import type { StatusFilter } from "@/lib/flights";
import type { Direction } from "@/lib/types";
import { CloseIcon, RefreshIcon, SearchIcon } from "./Icons";

interface ControlsProps {
  direction: Direction;
  onDirection: (direction: Direction) => void;
  query: string;
  onQuery: (query: string) => void;
  filter: StatusFilter;
  onFilter: (filter: StatusFilter) => void;
  counts: { all: number; soon: number; alert: number };
  totalAll: number;
  refreshing: boolean;
  onRefresh: () => void;
  updatedLabel: string;
}

const FILTERS: { id: StatusFilter; zh: string; en: string }[] = [
  { id: "all", zh: "全部", en: "ALL" },
  { id: "soon", zh: "即將起飛／抵港", en: "UPCOMING" },
  { id: "alert", zh: "延誤或取消", en: "DELAYED" },
];

export function Controls({
  direction,
  onDirection,
  query,
  onQuery,
  filter,
  onFilter,
  counts,
  totalAll,
  refreshing,
  onRefresh,
  updatedLabel,
}: ControlsProps) {
  const countFor = (id: StatusFilter) => (id === "all" ? counts.all : id === "soon" ? counts.soon : counts.alert);

  return (
    <div className="rounded-[14px] border border-line bg-white p-3 shadow-card sm:p-3.5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <div className="flex shrink-0 rounded-lg bg-[#F0F3F7] p-1" role="tablist" aria-label="航班方向">
          {(
            [
              { id: "departures", zh: "離港", en: "DEPARTURES" },
              { id: "arrivals", zh: "抵港", en: "ARRIVALS" },
            ] as { id: Direction; zh: string; en: string }[]
          ).map((item) => {
            const active = direction === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                aria-selected={active}
                onClick={() => onDirection(item.id)}
                className={`flex items-baseline gap-1.5 rounded-md px-3 py-[7px] transition-all ${
                  active ? "bg-navy text-white shadow-sm" : "text-muted hover:text-navy"
                }`}
              >
                <span className="text-[12.5px] font-semibold">{item.zh}</span>
                <span className={`text-[7px] font-semibold uppercase tracking-[0.14em] ${active ? "text-white/55" : "text-muted/60"}`}>
                  {item.en}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative min-w-0 flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-[15px] w-[15px] -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            placeholder="搜尋航班編號、城市或航空公司（CX504 / 東京 / 國泰）"
            aria-label="搜尋航班"
            className="h-[42px] w-full rounded-lg border border-line bg-[#FBFCFD] pl-9 pr-9 text-[12.5px] text-ink outline-none transition-colors placeholder:text-[11px] placeholder:text-muted/70 focus:border-sky/60 focus:bg-white focus:ring-2 focus:ring-sky/10"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQuery("")}
              aria-label="清除搜尋"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-navy"
            >
              <CloseIcon className="h-[14px] w-[14px]" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {FILTERS.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onFilter(item.id)}
                aria-pressed={active}
                className={`flex items-center gap-1.5 rounded-full border px-2.5 py-[6px] text-[10.5px] font-medium transition-colors ${
                  active
                    ? "border-navy bg-navy text-white"
                    : "border-line bg-white text-muted hover:border-navy/30 hover:text-navy"
                }`}
              >
                {item.zh}
                <span
                  className={`tnum rounded-full px-1 font-mono text-[9px] ${
                    active ? "bg-white/15 text-white/80" : "bg-[#F0F3F7] text-muted"
                  }`}
                >
                  {countFor(item.id)}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-[8px] text-[10.5px] font-medium text-muted transition-colors hover:border-navy/25 hover:text-navy disabled:opacity-60"
          aria-label="重新整理航班資料"
        >
          <RefreshIcon className={`h-[14px] w-[14px] ${refreshing ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">更新</span>
        </button>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9.5px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-[5px] w-[5px] rounded-full bg-[#2FBF71]" />
          最後更新 {updatedLabel} HKT · 每 30 秒自動更新
        </span>
        <span className="text-line">|</span>
        <span>
          今日共 <span className="tnum font-mono font-semibold text-navy/80">{totalAll}</span> 班
        </span>
        <span className="text-line">|</span>
        <span>資料來源：香港機場管理局</span>
      </div>
    </div>
  );
}

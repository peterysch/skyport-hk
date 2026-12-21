"use client";

import { useEffect, useState } from "react";
import { formatDateZh, formatHktClock, hktDate, hktNow } from "@/lib/hkt";
import { PlaneIcon } from "./Icons";

const NAV = [
  { href: "#flights", zh: "航班實況", en: "FLIGHTS" },
  { href: "#map", zh: "航廈地圖", en: "TERMINAL MAP" },
  { href: "#pinned", zh: "我的航班", en: "MY FLIGHTS" },
];

export function Header() {
  const [clock, setClock] = useState<string | null>(null);
  const [weekday, setWeekday] = useState("");
  const [dateLabel, setDateLabel] = useState("");

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setClock(formatHktClock(now));
      setWeekday(hktNow(now).weekday);
      setDateLabel(formatDateZh(hktDate(now)));
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-navy text-white shadow-[0_1px_0_rgba(255,255,255,0.08)_inset,0_10px_30px_-18px_rgba(11,30,54,0.8)]">
      <div className="mx-auto flex h-[64px] max-w-[1560px] items-center gap-5 px-4 sm:h-[72px] md:px-6">
        <a href="#top" className="flex min-w-0 items-center gap-3" aria-label="SkyPort HK 首頁">
          <PlaneIcon className="h-[26px] w-[26px] shrink-0 -rotate-45 text-white sm:h-[28px] sm:w-[28px]" />
          <span className="min-w-0">
            <span className="flex items-baseline gap-1.5 whitespace-nowrap sm:gap-2">
              <span className="whitespace-nowrap text-[17px] font-semibold tracking-[0.16em] sm:text-[19px]">
                SKYPORT HK
              </span>
              <span className="whitespace-nowrap text-[10px] font-medium tracking-[0.08em] text-white/70 sm:text-[11px] sm:tracking-[0.12em]">
                香港機場實況通
              </span>
              <span className="hidden rounded-[3px] bg-white/10 px-1.5 py-[1px] text-[8px] font-semibold tracking-[0.18em] text-white/70 sm:inline">
                LIVE
              </span>
            </span>
            <span className="mt-[1px] block truncate text-[7px] font-medium uppercase tracking-[0.12em] text-white/45 sm:text-[8px] sm:tracking-[0.26em]">
              香港國際機場 · HONG KONG INTERNATIONAL AIRPORT
            </span>
          </span>
        </a>

        <nav className="ml-6 hidden items-center gap-7 lg:flex" aria-label="主要導覽">
          {NAV.map((item, index) => (
            <a
              key={item.href}
              href={item.href}
              className={`group relative flex flex-col gap-[3px] py-2 transition-colors ${
                index === 0 ? "text-white" : "text-white/55 hover:text-white/90"
              }`}
            >
              <span className="text-[13px] font-medium tracking-wide">{item.zh}</span>
              <span className="text-[7.5px] font-semibold uppercase tracking-[0.2em] text-white/35 group-hover:text-white/55">
                {item.en}
              </span>
              {index === 0 && <span className="absolute inset-x-0 -bottom-[16px] h-[2px] bg-white" />}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3 sm:gap-5">
          <div className="hidden items-center gap-2 sm:flex">
            <span className="h-[6px] w-[6px] animate-pulseDot rounded-full bg-[#4BD8A0] shadow-[0_0_10px_rgba(75,216,160,0.9)]" />
            <span className="text-[8px] font-semibold uppercase tracking-[0.2em] text-white/50">LIVE</span>
          </div>
          <div className="text-right">
            <div className="tnum font-mono text-[16px] font-semibold tracking-wide sm:text-[18px]">
              {clock ?? "--:--"}
            </div>
            <div className="text-[7.5px] font-medium uppercase tracking-[0.16em] text-white/40 sm:text-[8px]">
              HKT · {weekday || "香港時間"}
            </div>
          </div>
          <div className="hidden border-l border-white/15 pl-4 text-[10px] leading-tight text-white/55 md:block">
            {dateLabel || "香港國際機場"}
            <div className="text-[8px] uppercase tracking-[0.16em] text-white/30">Hong Kong</div>
          </div>
        </div>
      </div>
    </header>
  );
}

import type { Flight } from "@/lib/types";

const TONES: Record<Flight["tone"], { text: string; dot: string; glow: string }> = {
  green: { text: "text-[#4BD8A0]", dot: "bg-[#4BD8A0]", glow: "shadow-[0_0_9px_rgba(75,216,160,0.65)]" },
  amber: { text: "text-[#F7B84B]", dot: "bg-[#F7B84B]", glow: "shadow-[0_0_9px_rgba(247,184,75,0.6)]" },
  red: { text: "text-[#FF7A7F]", dot: "bg-[#FF7A7F]", glow: "shadow-[0_0_9px_rgba(255,122,127,0.6)]" },
  neutral: { text: "text-[#93A7C4]", dot: "bg-[#93A7C4]", glow: "" },
};

export function StatusBadge({ flight, size = "desktop" }: { flight: Flight; size?: "desktop" | "compact" }) {
  const tone = TONES[flight.tone];
  const zh =
    flight.statusCode === "expected" && flight.expectedTime
      ? `${flight.statusLabelZh} ${flight.expectedTime}`
      : flight.statusLabelZh;
  const en =
    flight.statusCode === "expected" && flight.expectedTime
      ? `${flight.statusLabelEn} ${flight.expectedTime}`
      : flight.statusLabelEn;

  return (
    <span className={`flex min-w-0 flex-col gap-[2px] leading-tight ${tone.text}`}>
      <span className="flex items-center gap-1.5">
        <span className={`h-[5px] w-[5px] shrink-0 rounded-full ${tone.dot} ${tone.glow}`} aria-hidden="true" />
        <span
          className={`truncate font-semibold tracking-wide ${size === "compact" ? "text-[10.5px]" : "text-[10.5px] sm:text-[12px]"}`}
        >
          {zh}
        </span>
      </span>
      <span className="hidden pl-[11px] text-[7.5px] font-medium uppercase tracking-[0.16em] text-white/30 sm:block">
        {en}
      </span>
    </span>
  );
}

export function StatusDot({ tone }: { tone: Flight["tone"] }) {
  const style = TONES[tone];
  return <span className={`inline-block h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />;
}

export function toneTextColor(tone: Flight["tone"]): string {
  return TONES[tone].text;
}

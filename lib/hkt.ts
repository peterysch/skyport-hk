const HK_TIME_ZONE = "Asia/Hong_Kong";

const dateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: HK_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: HK_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const weekdayFormatter = new Intl.DateTimeFormat("zh-HK", {
  timeZone: HK_TIME_ZONE,
  weekday: "long",
});

export interface HktNow {
  date: string;
  time: string;
  minutes: number;
  weekday: string;
}

export function hktNow(now: Date = new Date()): HktNow {
  const date = dateFormatter.format(now);
  const time = timeFormatter.format(now);
  const [hours, minutes] = time.split(":").map(Number);
  return { date, time, minutes: hours * 60 + minutes, weekday: weekdayFormatter.format(now) };
}

export function hktDate(now: Date = new Date()): string {
  return dateFormatter.format(now);
}

export function formatHktClock(now: Date, withSeconds = false): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: HK_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    ...(withSeconds ? { second: "2-digit" as const } : {}),
    hourCycle: "h23",
  }).format(now);
}

export function formatUpdated(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return formatHktClock(date);
}

export function formatDateZh(date: string): string {
  const [year, month, day] = date.split("-");
  return `${year} 年 ${Number(month)} 月 ${Number(day)} 日`;
}

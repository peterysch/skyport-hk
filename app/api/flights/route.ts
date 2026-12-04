import { NextResponse } from "next/server";
import { buildHkiaUrl, normalizeFlights, toPayload } from "@/lib/flights";
import type { RawDay } from "@/lib/flights";
import { hktNow } from "@/lib/hkt";
import type { Direction } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const preferredRegion = "hkg1";

async function fetchDirection(direction: Direction, date: string) {
  const response = await fetch(buildHkiaUrl(date, direction), {
    headers: {
      Accept: "application/json",
      "Accept-Language": "zh-HK,zh;q=0.9,en;q=0.8",
      "User-Agent": "SkyPortHK/1.0 (+https://skyport-hk.vercel.app)",
      Referer: "https://www.hongkongairport.com/",
    },
    next: { revalidate: 30 },
    signal: AbortSignal.timeout(12000),
  });

  if (!response.ok) {
    throw new Error(`HKIA ${direction} responded ${response.status}`);
  }

  const payload = (await response.json()) as RawDay[];
  const flights = normalizeFlights(payload, direction, date);
  const lastUpdated =
    payload.find((day) => day.date === date)?.lastUpdatedTime ??
    payload[payload.length - 1]?.lastUpdatedTime ??
    new Date().toISOString();

  return toPayload(direction, flights, date, lastUpdated);
}

export async function GET() {
  const { date } = hktNow();

  try {
    const [departures, arrivals] = await Promise.all([
      fetchDirection("departures", date),
      fetchDirection("arrivals", date),
    ]);

    return NextResponse.json(
      {
        ok: true,
        date,
        fetchedAt: new Date().toISOString(),
        lastUpdated: departures.lastUpdated,
        departures,
        arrivals,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
        },
      },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to reach HKIA";
    return NextResponse.json(
      { ok: false, date, error: message },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}

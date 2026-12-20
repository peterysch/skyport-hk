import { NextResponse } from "next/server";
import { latestRatesFromRecords } from "@/lib/travel-fx";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const preferredRegion = "hkg1";

/**
 * HKMA daily HKD exchange rates (外遊模式).
 * Server-side proxy with an 8s timeout and a 10-minute in-memory cache.
 * Honest failure handling: if HKMA is unreachable we serve the last
 * successful fetch clearly marked `stale: true`, and if there is none we
 * return 502 — there is no bundled/fake fallback rate.
 */
const HKMA_ENDPOINT =
  "https://api.hkma.gov.hk/public/market-data-and-statistics/monthly-statistical-bulletin/er-ir/er-eeri-daily";
const PAGE_SIZE = 120;
const CACHE_TTL_MS = 10 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;

interface RatesPayload {
  ok: true;
  source: "HKMA";
  mode: "live" | "cache";
  /** HKMA observation day (YYYY-MM-DD) — daily rate, not real-time. */
  observationDate: string;
  fetchedAt: string;
  /** True only when HKMA refresh failed and an older fetch is being served. */
  stale: boolean;
  note?: string;
  /** HKD per 1 unit of foreign currency. */
  rates: Record<string, number>;
}

let cache: { payload: RatesPayload; fetchedAtMs: number } | null = null;

async function fetchFromHkma(): Promise<RatesPayload> {
  const response = await fetch(`${HKMA_ENDPOINT}?pagesize=${PAGE_SIZE}`, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "User-Agent": "SkyPortHK/1.1 (+https://skyport-hk.vercel.app)",
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`HKMA responded ${response.status}`);
  }
  const body = (await response.json()) as {
    header?: { success?: boolean; err_msg?: string };
    result?: { records?: unknown };
  };
  if (!body.header?.success) {
    throw new Error(body.header?.err_msg || "HKMA returned an unsuccessful response");
  }
  const latest = latestRatesFromRecords(body.result?.records);
  if (!latest) {
    throw new Error("HKMA returned no usable rate rows");
  }
  return {
    ok: true,
    source: "HKMA",
    mode: "live",
    observationDate: latest.observationDate,
    fetchedAt: new Date().toISOString(),
    stale: false,
    rates: latest.rates,
  };
}

export async function GET() {
  const now = Date.now();
  if (cache && now - cache.fetchedAtMs < CACHE_TTL_MS) {
    return NextResponse.json(
      { ...cache.payload, mode: "cache" },
      { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1800" } },
    );
  }

  try {
    const payload = await fetchFromHkma();
    cache = { payload, fetchedAtMs: now };
    return NextResponse.json(payload, {
      headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1800" },
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown error";
    if (cache) {
      // Serve the last successful fetch, clearly marked stale — never pretend it is fresh.
      return NextResponse.json(
        {
          ...cache.payload,
          mode: "cache",
          stale: true,
          note: `HKMA refresh failed (${reason}); showing the last successful fetch.`,
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.json(
      { ok: false, source: "HKMA", error: `Unable to reach HKMA (${reason})` },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}

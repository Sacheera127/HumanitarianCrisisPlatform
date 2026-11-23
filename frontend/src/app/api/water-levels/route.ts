import { NextResponse } from "next/server";

interface WaterLevelsLkRecord {
  station?: string;
  river?: string;
  town?: string;
  level?: number;
  unit?: string;
  marks?: {
    alert?: number;
    minor?: number;
    major?: number;
  };
  status?: string;
  trend?: string;
  observedAt?: string;
  ageMinutes?: number;
  nextHour?: {
    low_ft?: number;
    high_ft?: number;
    change?: number;
    direction?: string;
    rain_risks?: string[];
  };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const riverFilter = searchParams.get("river");
  const stationFilter = searchParams.get("station");

  try {
    let targetUrl = "https://waterlevels.lk/api/levels";
    if (stationFilter) {
      targetUrl = `https://waterlevels.lk/api/levels?station=${encodeURIComponent(stationFilter)}`;
    } else if (riverFilter) {
      targetUrl = `https://waterlevels.lk/api/levels?river=${encodeURIComponent(riverFilter)}`;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const res = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "DisasterManagementSystem-SriLanka/1.0",
      },
      next: { revalidate: 60 }, // Cache on edge/server for 60 seconds
    });
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`waterlevels.lk responded with ${res.status}`);
    }

    const data = await res.json();
    return NextResponse.json({
      success: true,
      source: "waterlevels.lk",
      license: "Department of Irrigation / Open Data",
      keyRequired: false,
      timestamp: new Date().toISOString(),
      data,
    });
  } catch (err) {
    // If external endpoint is unreachable or timing out, return graceful fallback flag
    return NextResponse.json({
      success: false,
      source: "fallback-irrigation-cache",
      keyRequired: false,
      message: (err as Error).message,
      data: null,
    });
  }
}

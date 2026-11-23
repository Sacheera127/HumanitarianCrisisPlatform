import { NextResponse } from "next/server";

export async function GET() {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const res = await fetch("https://waterlevels.lk/api/reservoirs", {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "DisasterManagementSystem-SriLanka/1.0",
      },
      next: { revalidate: 300 }, // 5 min cache
    });
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`waterlevels.lk responded with ${res.status}`);
    }

    const data = await res.json();
    return NextResponse.json({
      success: true,
      source: "waterlevels.lk",
      timestamp: new Date().toISOString(),
      data,
    });
  } catch (err) {
    return NextResponse.json({
      success: false,
      message: (err as Error).message,
      data: null,
    });
  }
}

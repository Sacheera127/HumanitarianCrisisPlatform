"use client";

import { useEffect, useState } from "react";
import { API_BASE, TOKEN_KEY } from "@/lib/config";

interface GeoCoordinates {
  lat: number;
  lng: number;
  accuracy?: number;
  timestamp: number;
  source: "default" | "device";
}

// Baseline Default (Sri Lanka Ratnapura Disaster Coordination Hub)
export const SRI_LANKA_DEFAULT_LAT = 6.6828;
export const SRI_LANKA_DEFAULT_LNG = 80.3992;

export default function AutoLocationTracker() {
  const [coords, setCoords] = useState<GeoCoordinates | null>(null);
  const [status, setStatus] = useState<"idle" | "requesting" | "active">("idle");
  const [minimized, setMinimized] = useState(false);

  useEffect(() => {
    // 1. Initial baseline default: Sri Lanka (0ms immediate display)
    const storedLat = localStorage.getItem("hcm_live_lat");
    const storedLng = localStorage.getItem("hcm_live_lng");

    let initialLat = SRI_LANKA_DEFAULT_LAT;
    let initialLng = SRI_LANKA_DEFAULT_LNG;
    let initialSource: "default" | "device" = "default";

    // If cached coords are in Australia or outside Sri Lanka, clear them to enforce Sri Lanka default
    if (storedLat && storedLng) {
      const numLat = Number(storedLat);
      const numLng = Number(storedLng);
      if (numLat >= 5.5 && numLat <= 10.0 && numLng >= 79.0 && numLng <= 82.5) {
        initialLat = numLat;
        initialLng = numLng;
        initialSource = "device";
      } else {
        try {
          localStorage.removeItem("hcm_live_lat");
          localStorage.removeItem("hcm_live_lng");
          localStorage.removeItem("hcm_user_location");
        } catch {}
      }
    }

    const initialCoords: GeoCoordinates = {
      lat: Number(initialLat.toFixed(5)),
      lng: Number(initialLng.toFixed(5)),
      accuracy: 20,
      timestamp: Date.now(),
      source: initialSource,
    };
    setCoords(initialCoords);
    setStatus("active");

    function applyCoords(lat: number, lng: number, acc: number, src: "default" | "device") {
      const c: GeoCoordinates = {
        lat: Number(lat.toFixed(5)),
        lng: Number(lng.toFixed(5)),
        accuracy: Math.round(acc),
        timestamp: Date.now(),
        source: src,
      };

      setCoords(c);
      setStatus("active");

      try {
        localStorage.setItem("hcm_live_lat", String(c.lat));
        localStorage.setItem("hcm_live_lng", String(c.lng));
        localStorage.setItem("hcm_user_location", JSON.stringify(c));
      } catch {}

      window.dispatchEvent(
        new CustomEvent("hcm:location", {
          detail: c,
        })
      );

      // Sync real-time device location to backend for all personas
      const token =
        localStorage.getItem(TOKEN_KEY) ||
        localStorage.getItem("hcm_token") ||
        localStorage.getItem("token");

      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      fetch("/api/auth/location", {
        method: "POST",
        headers,
        body: JSON.stringify({ lat: c.lat, lng: c.lng }),
      }).catch(() => {
        fetch(`${API_BASE}/api/auth/location`, {
          method: "POST",
          headers,
          body: JSON.stringify({ lat: c.lat, lng: c.lng }),
        }).catch(() => {});
      });
    }

    // 2. Automatically capture device's real-time location immediately
    if (typeof window !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          applyCoords(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, "device");
        },
        () => {
          // If device location fails or denied, keep baseline
          applyCoords(initialLat, initialLng, 25, initialSource);
        },
        { enableHighAccuracy: true, timeout: 6000, maximumAge: 30000 }
      );

      // Watch for continuous real-time movement updates
      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
          applyCoords(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, "device");
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 15000 }
      );

      return () => {
        if (watchId !== undefined) navigator.geolocation.clearWatch(watchId);
      };
    }
  }, []);

  if (status === "idle" || !coords) return null;

  return (
    <aside
      aria-label="Real-time device location status"
      className="fixed bottom-4 left-4 z-[9999] max-w-sm transition-all duration-300 select-none"
    >
      <div className="flex items-center gap-2.5 rounded-full border border-emerald-500/30 bg-slate-900/95 px-3.5 py-1.5 text-xs text-slate-200 shadow-xl shadow-slate-950/40 backdrop-blur-md">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
        </span>
        {!minimized ? (
          <span className="font-mono text-[11px] font-medium text-slate-200">
            📍 Real-time Device GPS:{" "}
            <span className="font-bold text-emerald-400">
              {coords.lat}°N, {coords.lng}°E
            </span>
            <span className="text-slate-400 text-[10px] ml-1">
              {coords.source === "device" ? "(Device Live)" : "(Default SL)"}
            </span>
          </span>
        ) : (
          <span className="font-semibold text-emerald-400">Live Device GPS</span>
        )}
        <button
          onClick={() => setMinimized(!minimized)}
          className="ml-1 text-[11px] text-slate-400 hover:text-slate-100"
          title={minimized ? "Expand" : "Collapse"}
        >
          {minimized ? "➕" : "➖"}
        </button>
      </div>
    </aside>
  );
}

"use client";

import { useEffect, useState } from "react";
import { API_BASE, TOKEN_KEY } from "@/lib/config";

interface GeoCoordinates {
  lat: number;
  lng: number;
  accuracy?: number;
  timestamp: number;
}

/**
 * AutoLocationTracker
 * Automatically triggers browser geolocation on page mount using useEffect.
 * Works seamlessly for ALL visitors (citizens on landing page/portal,
 * as well as logged-in staff, coordinators, and volunteers).
 */
export default function AutoLocationTracker() {
  const [coords, setCoords] = useState<GeoCoordinates | null>(null);
  const [status, setStatus] = useState<"idle" | "requesting" | "active" | "denied">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [minimized, setMinimized] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setStatus("denied");
      setErrorMsg("Geolocation is not supported by your browser");
      return;
    }

    setStatus("requesting");

    // Automatic trigger on component mount (NO button click required)
    const geoOptions: PositionOptions = {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 30000,
    };

    function handleSuccess(pos: GeolocationPosition) {
      const { latitude, longitude, accuracy } = pos.coords;
      const newCoords: GeoCoordinates = {
        lat: Number(latitude.toFixed(5)),
        lng: Number(longitude.toFixed(5)),
        accuracy: Math.round(accuracy),
        timestamp: Date.now(),
      };

      setCoords(newCoords);
      setStatus("active");
      setErrorMsg(null);

      // 1. Store in localStorage for instant access across all frontend forms (e.g. assistance requests)
      try {
        localStorage.setItem("hcm_live_lat", String(newCoords.lat));
        localStorage.setItem("hcm_live_lng", String(newCoords.lng));
        localStorage.setItem("hcm_user_location", JSON.stringify(newCoords));
      } catch {
        // ignore storage quota errors
      }

      // 2. Broadcast custom event to notify any open forms or GIS maps
      window.dispatchEvent(
        new CustomEvent("hcm:location", {
          detail: newCoords,
        })
      );

      // 3. Sync real-time coordinates to backend (works for authenticated staff/volunteers and guest visitors)
      const token =
        localStorage.getItem(TOKEN_KEY) ||
        localStorage.getItem("hcm_token") ||
        localStorage.getItem("token");

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      fetch("/api/auth/location", {
        method: "POST",
        headers,
        body: JSON.stringify({
          lat: newCoords.lat,
          lng: newCoords.lng,
        }),
      }).catch(() => {
        // Fallback to absolute URL if relative rewrite is bypassed
        fetch(`${API_BASE}/api/auth/location`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            lat: newCoords.lat,
            lng: newCoords.lng,
          }),
        }).catch(() => {});
      });
    }

    function handleError(err: GeolocationPositionError) {
      setStatus("denied");
      let msg = "Location access unavailable";
      if (err.code === err.PERMISSION_DENIED) {
        msg = "Location permission denied. Default regional coordinates applied.";
      } else if (err.code === err.TIMEOUT) {
        msg = "Location request timed out.";
      }
      setErrorMsg(msg);
    }

    // Initial immediate fetch
    navigator.geolocation.getCurrentPosition(handleSuccess, handleError, geoOptions);

    // Watch for continuous updates when moving (ideal for first responders & field staff)
    const watchId = navigator.geolocation.watchPosition(handleSuccess, handleError, geoOptions);

    return () => {
      if (watchId !== undefined) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, []);

  if (status === "idle") return null;

  return (
    <aside
      aria-label="Real-time location status"
      className="fixed bottom-4 left-4 z-[9999] max-w-sm transition-all duration-300"
    >
      <div className="flex items-center gap-2.5 rounded-full border border-slate-200/80 bg-white/95 px-3.5 py-1.5 text-xs text-slate-700 shadow-lg shadow-slate-900/10 backdrop-blur-md">
        {status === "active" && coords ? (
          <>
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
            </span>
            {!minimized ? (
              <span className="font-mono text-[11px] font-medium text-slate-800">
                📍 Live GPS: <span className="font-bold text-emerald-700">{coords.lat}°N, {coords.lng}°E</span>
                {coords.accuracy && <span className="text-slate-600"> (±{coords.accuracy}m)</span>}
              </span>
            ) : (
              <span className="font-semibold text-emerald-700">GPS Active</span>
            )}
            <button
              onClick={() => setMinimized(!minimized)}
              className="ml-1 text-[10px] text-slate-600 hover:text-slate-800"
              title={minimized ? "Expand" : "Collapse"}
            >
              {minimized ? "➕" : "➖"}
            </button>
          </>
        ) : status === "requesting" ? (
          <>
            <span className="h-2 w-2 animate-spin rounded-full border-2 border-rose-500 border-t-transparent" />
            <span className="text-slate-700">Acquiring real-time location…</span>
          </>
        ) : (
          <>
            <span className="text-amber-500">⚠️</span>
            <span className="text-[11px] text-slate-700">{errorMsg || "Location disabled"}</span>
          </>
        )}
      </div>
    </aside>
  );
}


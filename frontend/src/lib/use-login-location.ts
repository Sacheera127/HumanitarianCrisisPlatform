"use client";

import { useEffect, useState } from "react";

export interface LoginLocation {
  lat: number;
  lng: number;
  accuracy: number;
  address: string;
  city: string;
  country: string;
  capturedAt: string;
}

/**
 * Hook that reads the user's login location from localStorage.
 * Falls back to live GPS from the AutoLocationTracker if login location is absent.
 * Returns null if no location is available at all.
 */
export function useLoginLocation(): LoginLocation | null {
  const [location, setLocation] = useState<LoginLocation | null>(null);

  useEffect(() => {
    function readLocation(): LoginLocation | null {
      try {
        // 1. Prefer the full login-location object (captured on sign-in)
        const raw = localStorage.getItem("hcm_login_location");
        if (raw) {
          const parsed = JSON.parse(raw) as LoginLocation;
          if (parsed.lat && parsed.lng) return parsed;
        }

        // 2. Fall back to live GPS coordinates stored by AutoLocationTracker
        const lat = Number(localStorage.getItem("hcm_live_lat"));
        const lng = Number(localStorage.getItem("hcm_live_lng"));
        if (lat && lng) {
          return {
            lat,
            lng,
            accuracy: 50,
            address: `${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E`,
            city: "",
            country: "Sri Lanka",
            capturedAt: new Date().toISOString(),
          };
        }
      } catch {}
      return null;
    }

    setLocation(readLocation());

    // Re-read when other tabs update localStorage
    function onStorage(e: StorageEvent) {
      if (e.key === "hcm_login_location" || e.key === "hcm_live_lat") {
        setLocation(readLocation());
      }
    }
    // Re-read on custom location event from AutoLocationTracker
    function onGps() {
      setLocation((prev) => prev ?? readLocation());
    }

    window.addEventListener("storage", onStorage);
    window.addEventListener("hcm:location", onGps);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("hcm:location", onGps);
    };
  }, []);

  return location;
}

/**
 * Returns a MapMarker-compatible object for the user's login location,
 * ready to be spread into any CrisisMap markers[] array.
 */
export function buildUserLocationMarker(
  loc: LoginLocation,
  userName?: string
): {
  lat: number;
  lng: number;
  label: string;
  color: string;
  kind: string;
} {
  const name = userName ? `<b>📍 ${userName}</b>` : "<b>📍 Your Sign-In Location</b>";
  return {
    lat: loc.lat,
    lng: loc.lng,
    label: `
      <div style="font-family:inherit;min-width:200px;padding:2px;">
        <div style="display:inline-block;background:#d1fae5;color:#065f46;font-size:10px;font-weight:bold;padding:2px 8px;border-radius:9999px;text-transform:uppercase;margin-bottom:4px;">
          ✓ Login Location
        </div>
        ${name}<br/>
        <span style="font-size:11px;color:#475569;">${loc.address}</span><br/>
        <span style="font-size:10px;font-family:monospace;color:#64748b;">
          ${loc.lat}°N, ${loc.lng}°E · ±${loc.accuracy}m
        </span>
        <br/><span style="font-size:10px;color:#94a3b8;">
          Signed in ${new Date(loc.capturedAt).toLocaleTimeString()}
        </span>
      </div>
    `,
    color: "#10b981",   // emerald-500 — distinct from all other marker colours
    kind: "user-login",
  };
}

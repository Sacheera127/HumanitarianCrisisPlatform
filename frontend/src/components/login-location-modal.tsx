"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

// ─── Types ───────────────────────────────────────────────────────────────────
export interface LoginLocation {
  lat: number;
  lng: number;
  accuracy: number;
  address: string;
  city: string;
  country: string;
  capturedAt: string;
}

interface LoginLocationModalProps {
  userName: string;
  userPicture?: string;
  onDone: (location: LoginLocation | null) => void;
}

// Lazy-load the map (Leaflet is SSR-incompatible)
const CrisisMap = dynamic(() => import("@/components/map"), { ssr: false });

// ─── Reverse-geocode via OpenStreetMap Nominatim (no API key needed) ─────────
async function reverseGeocode(lat: number, lng: number): Promise<{ address: string; city: string; country: string }> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`;
    const res = await fetch(url, { headers: { "Accept-Language": "en" } });
    if (!res.ok) throw new Error("Nominatim error");
    const data = await res.json();
    const a = data.address || {};
    const city =
      a.city || a.town || a.village || a.county || a.state_district || a.state || "";
    const country = a.country || "";
    const road = a.road || a.suburb || "";
    const houseNumber = a.house_number ? `${a.house_number} ` : "";
    const address = data.display_name || `${houseNumber}${road}, ${city}, ${country}`;
    return { address, city, country };
  } catch {
    return { address: `${lat.toFixed(4)}, ${lng.toFixed(4)}`, city: "", country: "" };
  }
}

// ─── Main Modal Component ─────────────────────────────────────────────────────
export default function LoginLocationModal({ userName, userPicture, onDone }: LoginLocationModalProps) {
  const [phase, setPhase] = useState<"requesting" | "locating" | "ready" | "denied">("requesting");
  const [location, setLocation] = useState<LoginLocation | null>(null);
  const [countdown, setCountdown] = useState(8);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const resolvedRef = useRef(false);

  // ── Grab GPS then reverse-geocode ────────────────────────────────────────
  useEffect(() => {
    setPhase("requesting");

    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setPhase("denied");
      return;
    }

    setPhase("locating");

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng, accuracy } = pos.coords;
        const geo = await reverseGeocode(lat, lng);
        const loc: LoginLocation = {
          lat: Number(lat.toFixed(5)),
          lng: Number(lng.toFixed(5)),
          accuracy: Math.round(accuracy),
          address: geo.address,
          city: geo.city,
          country: geo.country,
          capturedAt: new Date().toISOString(),
        };
        // Persist to localStorage alongside the session
        try {
          localStorage.setItem("hcm_login_location", JSON.stringify(loc));
          localStorage.setItem("hcm_live_lat", String(loc.lat));
          localStorage.setItem("hcm_live_lng", String(loc.lng));
        } catch {}
        setLocation(loc);
        setPhase("ready");
      },
      () => {
        setPhase("denied");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  // ── Auto-dismiss countdown once location is ready ─────────────────────────
  useEffect(() => {
    if (phase !== "ready" && phase !== "denied") return;
    setCountdown(8);

    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          if (!resolvedRef.current) {
            resolvedRef.current = true;
            onDone(location);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => { if (timerRef.current) clearInterval(timerRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  function handleConfirm() {
    if (resolvedRef.current) return;
    resolvedRef.current = true;
    if (timerRef.current) clearInterval(timerRef.current);
    onDone(location);
  }

  // ─── Loading / locating spinner ───────────────────────────────────────────
  if (phase === "requesting" || phase === "locating") {
    return (
      <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm">
        <div className="relative mx-4 w-full max-w-sm rounded-3xl bg-white p-8 shadow-2xl text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 ring-4 ring-emerald-100">
            <span className="text-3xl animate-bounce">📍</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            Detecting your location…
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Please allow location access when prompted by your browser.
          </p>
          <div className="mt-6 flex justify-center">
            <span className="inline-flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="h-2 w-2 rounded-full bg-emerald-500 animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // ─── Location denied / unavailable ───────────────────────────────────────
  if (phase === "denied") {
    return (
      <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm">
        <div className="relative mx-4 w-full max-w-sm rounded-3xl bg-white p-8 shadow-2xl text-center">
          {/* User avatar */}
          {userPicture && (
            <img src={userPicture} alt={userName} className="mx-auto mb-4 h-14 w-14 rounded-full ring-4 ring-amber-100 object-cover" />
          )}
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 ring-4 ring-amber-100 text-2xl">
            ⚠️
          </div>
          <h2 className="text-lg font-bold text-slate-900">Location Unavailable</h2>
          <p className="mt-2 text-sm text-slate-500 leading-relaxed">
            Welcome, <strong>{userName}</strong>! Location access was denied or is unavailable.
            You can enable it in browser settings for real-time disaster proximity alerts.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Proceeding in {countdown}s…
          </p>
          <button
            onClick={handleConfirm}
            className="mt-6 w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-700 transition"
          >
            Continue to Dashboard →
          </button>
        </div>
      </div>
    );
  }

  // ─── Location ready — show full map modal ─────────────────────────────────
  if (phase === "ready" && location) {
    return (
      <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
        <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl overflow-hidden animate-fade-up">

          {/* ── Header ── */}
          <div className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900 px-6 pt-6 pb-4 text-white">
            {/* Pulsing location icon */}
            <div className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/20 ring-2 ring-emerald-400/40">
              <span className="relative flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
              </span>
            </div>

            <div className="flex items-center gap-3 mb-3">
              {userPicture ? (
                <img
                  src={userPicture}
                  alt={userName}
                  className="h-12 w-12 rounded-full ring-2 ring-emerald-400/50 object-cover shrink-0"
                />
              ) : (
                <div className="h-12 w-12 rounded-full bg-emerald-700 ring-2 ring-emerald-400/50 flex items-center justify-center text-xl font-bold shrink-0">
                  {userName?.charAt(0)?.toUpperCase() || "?"}
                </div>
              )}
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
                  Login Verified ✓
                </p>
                <h2 className="text-lg font-bold leading-tight">
                  Welcome, {userName}!
                </h2>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Your sign-in location has been detected and recorded for real-time disaster proximity alerts.
            </p>
          </div>

          {/* ── Location Details Strip ── */}
          <div className="bg-emerald-50 border-b border-emerald-100 px-6 py-3">
            <div className="flex items-start gap-2">
              <span className="mt-0.5 text-emerald-600 shrink-0">📍</span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-0.5">
                  Exact Sign-In Location
                </p>
                <p className="text-sm font-semibold text-slate-900 leading-snug truncate" title={location.address}>
                  {location.address}
                </p>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-slate-500 font-mono">
                  <span>
                    <span className="font-semibold text-slate-700">Lat:</span> {location.lat}°
                  </span>
                  <span>
                    <span className="font-semibold text-slate-700">Lng:</span> {location.lng}°
                  </span>
                  {location.accuracy && (
                    <span>
                      <span className="font-semibold text-slate-700">Accuracy:</span> ±{location.accuracy}m
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ── Leaflet Map ── */}
          <div className="px-4 pt-3 pb-2">
            <CrisisMap
              center={{ lat: location.lat, lng: location.lng }}
              zoom={15}
              height={240}
              markers={[
                {
                  lat: location.lat,
                  lng: location.lng,
                  label: `<b>📍 ${userName}</b><br/><span style="font-size:11px">${location.address}</span>`,
                  color: "#10b981",
                  kind: "login",
                },
              ]}
            />
          </div>

          {/* ── Footer / CTA ── */}
          <div className="px-6 pb-5 pt-2 flex items-center justify-between gap-3">
            <p className="text-xs text-slate-400">
              Proceeding in <span className="font-bold text-slate-600">{countdown}s</span>…
            </p>
            <button
              onClick={handleConfirm}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-900/20"
            >
              <span>Continue to Dashboard</span>
              <span>→</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

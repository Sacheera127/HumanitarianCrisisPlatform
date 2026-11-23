"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { api, useApi } from "@/lib/api-client";
import { useLoginLocation, buildUserLocationMarker } from "@/lib/use-login-location";
import { Button, Field, inputCls } from "@/components/ui";
import {
  IconAlertTriangle,
  IconClock,
  IconHome,
  IconMapPin,
  IconPackage,
  IconRefresh,
  IconSearch,
  IconLayers,
  IconCompass,
  IconActivity,
} from "@/components/citizen/icons";

const CrisisMap = dynamic(() => import("@/components/map"), { ssr: false });

interface Crisis {
  id: number;
  name: string;
  centerLat: number;
  centerLng: number;
  radiusKm: number;
  severity: number;
  status: string;
  areas?: { id: number; name: string; centerLat: number; centerLng: number; radiusKm: number }[];
}

interface Req {
  id: number;
  title: string;
  lat: number;
  lng: number;
  priorityScore: number | null;
  status: string;
  referenceCode: string;
  category: string;
}

interface Shelter {
  id: number;
  name: string;
  lat: number;
  lng: number;
  capacity: number;
  occupancy: number;
}

interface Res {
  id: number;
  name: string;
  lat?: number;
  lng?: number;
  warehouseName: string;
  quantityAvailable: number;
  unit: string;
}

const DISTRICT_PRESETS = [
  { name: "Ratnapura (Coordination Hub)", lat: 6.6828, lng: 80.3992, zoom: 12 },
  { name: "Colombo (National HQ)", lat: 6.9271, lng: 79.8612, zoom: 12 },
  { name: "Kalutara (Lowland Basin)", lat: 6.5854, lng: 79.9607, zoom: 12 },
  { name: "Galle (Southern Coast)", lat: 6.0535, lng: 80.221, zoom: 12 },
  { name: "Matara (Nilwala Basin)", lat: 5.9549, lng: 80.555, zoom: 12 },
  { name: "Kandy (Central Highlands)", lat: 7.2906, lng: 80.6337, zoom: 12 },
];

export default function MapPage() {
  const { data: crises, reload: reloadCrises } = useApi<Crisis[]>("/api/crises");
  const { data: reqs, reload: reloadReqs, loading: loadingReqs } = useApi<Req[]>("/api/requests?status=open");
  const { data: shelters, reload: reloadShelters } = useApi<Shelter[]>("/api/shelters");
  const { data: res, reload: reloadRes } = useApi<Res[]>("/api/resources");

  // ── User login location marker ──────────────────────────────────────────
  const loginLocation = useLoginLocation();

  const [layers, setLayers] = useState({
    requests: true,
    shelters: true,
    resources: true,
    areas: true,
  });

  const [q, setQ] = useState("");
  const [geo, setGeo] = useState<string | null>(null);
  const [geocoding, setGeocoding] = useState(false);

  const [route, setRoute] = useState<{ distanceKm: number; etaMinutes: number } | null>(null);
  const [routeErr, setRouteErr] = useState<string | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [rf, setRf] = useState({ from: "6.6828,80.3992", to: "6.5854,79.9607" });

  const [selectedDistrict, setSelectedDistrict] = useState<string>("");
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>({ lat: 6.68, lng: 80.15 });
  const [mapZoom, setMapZoom] = useState(8);

  // Auto-center on user's login location when it first becomes available
  useEffect(() => {
    if (loginLocation) {
      setMapCenter({ lat: loginLocation.lat, lng: loginLocation.lng });
      setMapZoom(13);
    }
  }, [loginLocation?.lat, loginLocation?.lng]);

  // Live Clock & Date matching other command dashboards
  const [currentTime, setCurrentTime] = useState("");
  const [currentDate, setCurrentDate] = useState("");

  useEffect(() => {
    function updateClock() {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("en-US", {
          hour12: true,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
      setCurrentDate(
        now.toLocaleDateString("en-US", {
          weekday: "short",
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      );
    }
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  const pc = (p: number | null) =>
    p == null ? "#64748b" : p >= 75 ? "#dc2626" : p >= 55 ? "#f59e0b" : "#2563eb";

  const markers = [
    ...(layers.requests
      ? (reqs ?? [])
          .filter((r) => r && r.lat != null && r.lng != null && !isNaN(r.lat) && !isNaN(r.lng))
          .map((r) => ({
            lat: r.lat,
            lng: r.lng,
            label: `<b>${r.referenceCode}</b><br/>${r.title}<br/>Priority ${r.priorityScore ?? "—"} · ${r.status}`,
            color: pc(r.priorityScore),
          }))
      : []),
    ...(layers.shelters
      ? (shelters ?? [])
          .filter((s) => s && s.lat != null && s.lng != null && !isNaN(s.lat) && !isNaN(s.lng))
          .map((s) => ({
            lat: s.lat,
            lng: s.lng,
            label: `🏠 <b>${s.name}</b><br/>${s.capacity - (s.occupancy || 0)} free of ${s.capacity} beds`,
            color: "#059669",
          }))
      : []),
    ...(layers.resources
      ? (res ?? [])
          .filter((r) => r && r.lat != null && r.lng != null && !isNaN(r.lat) && !isNaN(r.lng))
          .map((r) => ({
            lat: r.lat!,
            lng: r.lng!,
            label: `📦 <b>${r.warehouseName}</b><br/>${r.name}: ${r.quantityAvailable} ${r.unit}`,
            color: "#7c3aed",
          }))
      : []),
    ...(selectedDistrict
      ? [
          {
            lat: mapCenter.lat,
            lng: mapCenter.lng,
            label: `🎯 <b>${selectedDistrict}</b><br/>Operational Focus Hub`,
            color: "#005288",
          },
        ]
      : []),
    // ── User's login location (emerald pin, always on top) ──────────────
    ...(loginLocation ? [buildUserLocationMarker(loginLocation)] : []),
  ];

  const circles = [
    ...(layers.areas
      ? (crises ?? [])
          .filter((c) => c && c.centerLat != null && c.centerLng != null && !isNaN(c.centerLat) && !isNaN(c.centerLng))
          .flatMap((c) => [
            {
              lat: c.centerLat,
              lng: c.centerLng,
              radiusKm: c.radiusKm || 25,
              label: `<b>${c.name}</b> (Severity ${c.severity})`,
              color: "#dc2626",
            },
            ...(Array.isArray(c.areas) ? c.areas : [])
              .filter((a) => a && a.centerLat != null && a.centerLng != null)
              .map((a) => ({
                lat: a.centerLat,
                lng: a.centerLng,
                radiusKm: a.radiusKm || 10,
                label: `Operational area: ${a.name}`,
                color: "#f59e0b",
              })),
          ])
      : []),
    ...(selectedDistrict
      ? [
          {
            lat: mapCenter.lat,
            lng: mapCenter.lng,
            radiusKm: 8,
            label: `Focus Area: ${selectedDistrict}`,
            color: "#005288",
          },
        ]
      : []),
  ];

  const validShelters = (shelters ?? []).filter((s) => s.lat != null && s.lng != null);
  const validReqs = (reqs ?? []).filter((r) => r.lat != null && r.lng != null);

  const coverage =
    validShelters.length && validReqs.length
      ? Math.round(
          (validReqs.filter((r) =>
            validShelters.some(
              (s) =>
                Math.hypot(
                  (s.lat - r.lat) * 111,
                  (s.lng - r.lng) * 111 * Math.cos((r.lat * Math.PI) / 180)
                ) <= 10
            )
          ).length /
            validReqs.length) *
            100
        )
      : 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* ── 1. Top GIS Command Header ── */}
      <div className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs">
        {/* Subtle decorative top accent line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-[#005288] to-emerald-500" />

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          {/* Left: Custom SVG Tactical GIS Icon + Title */}
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            <div className="relative shrink-0 h-[64px] w-[64px]">
              <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-lg">
                <rect width="64" height="64" rx="18" fill="url(#gisBg)" />
                <rect width="64" height="64" rx="18" fill="url(#gisShine)" />
                <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="17.25" stroke="white" strokeOpacity="0.16" strokeWidth="1.5" />

                {/* Map Fold Lines */}
                <path d="M15 22L26 17V47L15 52V22Z" fill="#38BDF8" fillOpacity="0.3" stroke="#38BDF8" strokeWidth="1.5" />
                <path d="M26 17L38 22V52L26 47V17Z" fill="#38BDF8" fillOpacity="0.15" stroke="#38BDF8" strokeWidth="1.5" />
                <path d="M38 22L49 17V47L38 52V22Z" fill="#38BDF8" fillOpacity="0.3" stroke="#38BDF8" strokeWidth="1.5" />

                {/* Waypoint Marker in Center */}
                <circle cx="32" cy="28" r="6" fill="#005288" />
                <circle cx="32" cy="28" r="2.5" fill="white" />
                <path d="M32 34V39" stroke="#005288" strokeWidth="2.5" strokeLinecap="round" />

                {/* Hazard Circle */}
                <circle cx="43" cy="26" r="3.5" stroke="#EF4444" strokeWidth="1.5" strokeDasharray="2 2" />

                <defs>
                  <linearGradient id="gisBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#0F172A" />
                    <stop offset="1" stopColor="#1E293B" />
                  </linearGradient>
                  <linearGradient id="gisShine" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                    <stop stopColor="white" stopOpacity="0.12" />
                    <stop offset="1" stopColor="white" stopOpacity="0" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#0F172A] whitespace-nowrap">
                  Tactical Operational GIS Map
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/90 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live Geospatial Telemetry
                </span>
                <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-200/90 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                  OpenStreetMap Vectors
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-[#64748B] leading-relaxed max-w-2xl">
                Real-time spatial visualization of emergency distress calls, evacuation shelters, relief supply depots, and flood hazard boundaries.
              </p>
            </div>
          </div>

          {/* Right: District Preset Dropdown & Live Clock */}
          <div className="flex flex-wrap items-center gap-2.5 xl:justify-end shrink-0">
            {/* Quick District Focus Dropdown */}
            <select
              value={selectedDistrict}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedDistrict(val);
                const d = DISTRICT_PRESETS.find((p) => p.name === val);
                if (d) {
                  setMapCenter({ lat: d.lat, lng: d.lng });
                  setMapZoom(d.zoom);
                }
              }}
              className="h-10 rounded-2xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-xs font-bold text-slate-700 focus:border-[#005288] focus:outline-none transition cursor-pointer shadow-2xs"
            >
              <option value="">🎯 Jump to Hub District…</option>
              {DISTRICT_PRESETS.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>

            {/* Live Clock Pill */}
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-xs text-slate-700 shadow-2xs">
              <IconClock className="h-4 w-4 text-[#005288]" />
              <span className="font-bold text-slate-800">{currentDate}</span>
              <span className="font-mono text-slate-500 font-semibold">• {currentTime}</span>
            </div>

            {/* Refresh Button */}
            <button
              type="button"
              onClick={() => {
                reloadCrises();
                reloadReqs();
                reloadShelters();
                reloadRes();
              }}
              disabled={loadingReqs}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition cursor-pointer disabled:opacity-50 shadow-2xs"
              title="Refresh Map Layers"
            >
              <IconRefresh className={`h-4 w-4 ${loadingReqs ? "animate-spin text-blue-600" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {/* ── 2. Interactive Layer Controls & Legend Bar ── */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Layer Toggle Pills (All neatly aligned on one line) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 xl:pb-0 flex-nowrap">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1.5 shrink-0 whitespace-nowrap">
              <IconLayers className="h-4 w-4 text-slate-500" />
              <span>Visible Layers:</span>
            </span>

            {/* Requests Layer Toggle */}
            <button
              type="button"
              onClick={() => setLayers({ ...layers, requests: !layers.requests })}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer shrink-0 whitespace-nowrap ${
                layers.requests
                  ? "border-rose-300 bg-rose-50 text-rose-800 shadow-2xs"
                  : "border-slate-200 bg-white text-slate-400 hover:bg-slate-50"
              }`}
            >
              <span>🚨</span>
              <span>Distress Requests</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${
                  layers.requests ? "bg-rose-600 text-white" : "bg-slate-100 text-slate-500"
                }`}
              >
                {reqs?.length ?? 0}
              </span>
            </button>

            {/* Shelters Layer Toggle */}
            <button
              type="button"
              onClick={() => setLayers({ ...layers, shelters: !layers.shelters })}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer shrink-0 whitespace-nowrap ${
                layers.shelters
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800 shadow-2xs"
                  : "border-slate-200 bg-white text-slate-400 hover:bg-slate-50"
              }`}
            >
              <span>🏠</span>
              <span>Evacuation Shelters</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${
                  layers.shelters ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-500"
                }`}
              >
                {shelters?.length ?? 0}
              </span>
            </button>

            {/* Resources Layer Toggle */}
            <button
              type="button"
              onClick={() => setLayers({ ...layers, resources: !layers.resources })}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer shrink-0 whitespace-nowrap ${
                layers.resources
                  ? "border-purple-300 bg-purple-50 text-purple-800 shadow-2xs"
                  : "border-slate-200 bg-white text-slate-400 hover:bg-slate-50"
              }`}
            >
              <span>📦</span>
              <span>Relief Warehouses</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${
                  layers.resources ? "bg-purple-600 text-white" : "bg-slate-100 text-slate-500"
                }`}
              >
                {res?.length ?? 0}
              </span>
            </button>

            {/* Crisis Hazard Areas Toggle */}
            <button
              type="button"
              onClick={() => setLayers({ ...layers, areas: !layers.areas })}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer shrink-0 whitespace-nowrap ${
                layers.areas
                  ? "border-amber-300 bg-amber-50 text-amber-800 shadow-2xs"
                  : "border-slate-200 bg-white text-slate-400 hover:bg-slate-50"
              }`}
            >
              <span>⚠️</span>
              <span>Hazard Zones</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${
                  layers.areas ? "bg-amber-600 text-white" : "bg-slate-100 text-slate-500"
                }`}
              >
                {circles.length}
              </span>
            </button>
          </div>

          {/* Service Coverage Telemetry Badge */}
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-1.5 text-xs shrink-0 whitespace-nowrap self-start xl:self-auto">
            <span className="font-semibold text-slate-600">Shelter Coverage:</span>
            <span className="font-black text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-md border border-emerald-200">
              {coverage}% within 10 km
            </span>
          </div>
        </div>

        {/* Tactical Legend Strip */}
        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
          <span className="font-bold uppercase tracking-wider text-slate-400">Marker Legend:</span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
            <span>P1 Critical (≥75)</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
            <span>P2 High (≥55)</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
            <span>P3 Normal (&lt;55)</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
            <span>Shelter Center</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#7C3AED]" />
            <span>Logistics Warehouse</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400 border border-rose-600" />
            <span>Flood Hazard Perimeter</span>
          </span>
          {loginLocation && (
            <span className="flex items-center gap-1 font-bold text-emerald-700">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200" />
              <span>📍 Your Login Location</span>
            </span>
          )}
        </div>
      </div>

      {/* ── 3. High-Fidelity Tactical Map ── */}
      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-3.5 sm:p-4 shadow-xs">
        <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-inner">
          <CrisisMap
            center={mapCenter}
            zoom={mapZoom}
            markers={markers}
            circles={circles}
            height={560}
          />
        </div>
        <div className="mt-3 flex items-center justify-between px-2 text-[11px] text-slate-400">
          <span>Click any waypoint marker to inspect live capacity, priority scoring, or warehouse inventory.</span>
          <span>OpenStreetMap & Leaflet Vector GIS</span>
        </div>
      </div>

      {/* ── 4. Geospatial Tools & Routing Workbench ── */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Geocoding Tool */}
        <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-sm text-[#172033] flex items-center gap-1.5">
                  <IconMapPin className="h-4 w-4 text-[#005288]" />
                  <span>Geocoding & Location Resolver</span>
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Convert place names or hospital landmarks into precise coordinates.
                </p>
              </div>
              <span className="rounded-md bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 text-[10px] font-bold">
                Offline + Nominatim
              </span>
            </div>

            <div className="mt-4 flex gap-2">
              <input
                className={`${inputCls} text-xs`}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="e.g. Ratnapura General Hospital or Kalu Ganga Bridge"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && q.trim()) {
                    e.currentTarget.blur();
                  }
                }}
              />
              <Button
                variant="secondary"
                disabled={!q.trim() || geocoding}
                onClick={async () => {
                  setGeocoding(true);
                  try {
                    const r = await api<{
                      lat: number;
                      lng: number;
                      displayName: string;
                      source: string;
                    } | null>(`/api/map/geocode?q=${encodeURIComponent(q)}`);
                    if (r) {
                      setGeo(`${r.displayName} → [${r.lat.toFixed(4)}, ${r.lng.toFixed(4)}] (${r.source})`);
                      setMapCenter({ lat: r.lat, lng: r.lng });
                      setMapZoom(13);
                    } else {
                      setGeo("Location not found. Try adding city or district name.");
                    }
                  } catch (e: any) {
                    setGeo(e.message);
                  } finally {
                    setGeocoding(false);
                  }
                }}
              >
                {geocoding ? "Resolving…" : "Geocode"}
              </Button>
            </div>

            {geo && (
              <div className="mt-3 rounded-xl bg-[#F8FAFC] border border-blue-200 p-3 text-xs text-slate-800">
                <span className="font-bold text-blue-800 block mb-0.5">Resolved Waypoint:</span>
                <p className="leading-relaxed font-mono">{geo}</p>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span>Resolving automatically centers map on found coordinate.</span>
          </div>
        </div>

        {/* Emergency Dispatch Distance & ETA Calculator */}
        <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-sm text-[#172033] flex items-center gap-1.5">
                  <IconCompass className="h-4 w-4 text-[#005288]" />
                  <span>Emergency Dispatch Distance & ETA</span>
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Haversine route simulation & emergency vehicle response timing.
                </p>
              </div>
              <span className="rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold">
                Haversine Engine
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <Field label="From Waypoint (Lat, Lng)">
                <input
                  className={`${inputCls} text-xs font-mono`}
                  value={rf.from}
                  onChange={(e) => setRf({ ...rf, from: e.target.value })}
                  placeholder="6.6828,80.3992"
                />
              </Field>
              <Field label="To Waypoint (Lat, Lng)">
                <input
                  className={`${inputCls} text-xs font-mono`}
                  value={rf.to}
                  onChange={(e) => setRf({ ...rf, to: e.target.value })}
                  placeholder="6.5854,79.9607"
                />
              </Field>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <Button
                variant="secondary"
                disabled={!rf.from || !rf.to || estimating}
                onClick={async () => {
                  setEstimating(true);
                  setRouteErr(null);
                  const [a, b] = rf.from.split(",");
                  const [c, d] = rf.to.split(",");
                  try {
                    const r = await api<{ distanceKm: number; etaMinutes: number }>(
                      `/api/map/route?fromLat=${a}&fromLng=${b}&toLat=${c}&toLng=${d}`
                    );
                    setRoute(r);
                  } catch (e: any) {
                    setRouteErr(e.message);
                  } finally {
                    setEstimating(false);
                  }
                }}
              >
                {estimating ? "Calculating…" : "⚡ Calculate Response ETA"}
              </Button>

              <button
                type="button"
                onClick={() => setRf({ from: "6.9271,79.8612", to: "6.6828,80.3992" })}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 underline cursor-pointer"
              >
                Colombo → Ratnapura
              </button>
            </div>

            {routeErr && (
              <div className="mt-3 rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700 font-semibold">
                {routeErr}
              </div>
            )}

            {route && (
              <div className="mt-3 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs flex items-center justify-between">
                <div>
                  <span className="font-bold text-emerald-800 block text-[11px] uppercase tracking-wider">
                    Calculated Emergency Transit:
                  </span>
                  <div className="mt-1 flex items-baseline gap-3">
                    <span className="text-xl font-black text-emerald-700 tabular-nums">
                      {route.distanceKm} km
                    </span>
                    <span className="text-xs font-bold text-emerald-600">
                      ETA: ~{route.etaMinutes} mins
                    </span>
                  </div>
                </div>
                <span className="rounded-lg bg-emerald-100 text-emerald-800 px-2.5 py-1 text-xs font-extrabold">
                  Route Active
                </span>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span>Direct aerial distance adjusted for flood road detour factors.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

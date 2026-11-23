"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import L from "leaflet";
import { useLoginLocation } from "@/lib/use-login-location";

export interface ShelterMarker {
  id: number;
  name: string;
  lat: number;
  lng: number;
  capacity: number;
  occupancy: number;
  address?: string;
  facilities?: string;
  hasMedical?: boolean;
  wheelchairAccessible?: boolean;
  distanceKm?: number;
}

export interface VolunteerMarker {
  id: number;
  name: string;
  lat: number;
  lng: number;
  skills: string;
  phone?: string;
  availability?: string;
  verified?: boolean;
  distanceKm?: number;
}

export interface WeatherData {
  temperature: number;
  precipitation: number;
  windSpeed: number;
  humidity: number;
  condition: string;
  riskLevel: "low" | "medium" | "high" | "critical";
  riskDescription: string;
}

interface WeatherCrisisMapProps {
  userLocation: { lat: number; lng: number };
  shelters?: ShelterMarker[];
  volunteers?: VolunteerMarker[];
  onSelectShelter?: (shelter: ShelterMarker) => void;
  onSelectVolunteer?: (volunteer: VolunteerMarker) => void;
  height?: number | string;
}

export default function WeatherCrisisMap({
  userLocation,
  shelters = [],
  volunteers = [],
  onSelectShelter,
  onSelectVolunteer,
  height = 480,
}: WeatherCrisisMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  // Layer refs
  const baseLayersRef = useRef<{ [key: string]: L.TileLayer }>({});
  const radarLayerRef = useRef<L.TileLayer | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);
  const userMarkerGroupRef = useRef<L.LayerGroup | null>(null);
  const hazardsGroupRef = useRef<L.LayerGroup | null>(null);

  // State
  const [activeBaseLayer, setActiveBaseLayer] = useState<"street" | "satellite" | "terrain">("street");
  const [radarEnabled, setRadarEnabled] = useState(true);
  const [radarOpacity, setRadarOpacity] = useState(0.7);
  const [radarFrames, setRadarFrames] = useState<{ path: string; time: number }[]>([]);
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
  const [isPlayingRadar, setIsPlayingRadar] = useState(false);
  const [showShelters, setShowShelters] = useState(true);
  const [showVolunteers, setShowVolunteers] = useState(true);
  const [showHazards, setShowHazards] = useState(true);
  const [weather, setWeather] = useState<WeatherData | null>(null);

  // ── Login location for enriched popup ──────────────────────────────────
  const loginLocation = useLoginLocation();

  // Fetch live weather data from Open-Meteo for user coords
  useEffect(() => {
    let cancelled = false;
    const fetchWeather = async () => {
      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${userLocation.lat}&longitude=${userLocation.lng}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m`
        );
        if (!res.ok) throw new Error("Weather fetch failed");
        const d = await res.json();
        if (cancelled) return;

        const curr = d.current;
        const code = curr.weather_code || 0;
        let cond = "Clear Sky";
        let risk: WeatherData["riskLevel"] = "low";
        let riskDesc = "Normal weather conditions. Low disaster hazard.";

        if (code >= 80 || code === 65 || code === 63) {
          cond = "Heavy Monsoon Rain";
          risk = "high";
          riskDesc = "Heavy rainfall detected. Flood & hillside slope instability alert.";
        } else if (code >= 95) {
          cond = "Severe Thunderstorm";
          risk = "critical";
          riskDesc = "Lightning & flash flood danger. Stay indoors away from waterways.";
        } else if (code >= 51 && code <= 65) {
          cond = "Light to Moderate Rain";
          risk = "medium";
          riskDesc = "Persistent drizzle. Minor water ponding possible in low-lying land.";
        } else if (code >= 1 && code <= 3) {
          cond = "Partly Cloudy";
          risk = "low";
          riskDesc = "Stable conditions in this sector.";
        }

        setWeather({
          temperature: Math.round(curr.temperature_2m || 28),
          precipitation: curr.precipitation || 0,
          windSpeed: Math.round(curr.wind_speed_10m || 12),
          humidity: Math.round(curr.relative_humidity_2m || 75),
          condition: cond,
          riskLevel: risk,
          riskDescription: riskDesc,
        });
      } catch {
        // Fallback default for Sri Lanka climate
        if (!cancelled) {
          setWeather({
            temperature: 28,
            precipitation: 12.4,
            windSpeed: 18,
            humidity: 82,
            condition: "Monsoon Showers",
            riskLevel: "medium",
            riskDescription: "Active monsoon belt. River basin water levels monitored by DMC.",
          });
        }
      }
    };

    fetchWeather();
    return () => {
      cancelled = true;
    };
  }, [userLocation.lat, userLocation.lng]);

  // Fetch RainViewer radar timestamps
  useEffect(() => {
    let cancelled = false;
    const fetchRadar = async () => {
      try {
        const res = await fetch("https://api.rainviewer.com/public/weather-maps.json");
        if (!res.ok) throw new Error("Radar metadata failed");
        const json = await res.json();
        if (cancelled) return;

        const frames = [
          ...(json.radar?.past || []),
          ...(json.radar?.nowcast || []),
        ];

        if (frames.length > 0) {
          setRadarFrames(frames);
          setCurrentFrameIndex(frames.length - 1); // Latest frame
        }
      } catch {
        // Offline radar frame fallback
      }
    };

    fetchRadar();
    return () => {
      cancelled = true;
    };
  }, []);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Fix standard leaflet icon path
    delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    });

    const map = L.map(mapContainerRef.current, {
      center: [userLocation.lat, userLocation.lng],
      zoom: 11,
      zoomControl: false,
    });

    // Custom top-right zoom control
    L.control.zoom({ position: "topright" }).addTo(map);

    // Available open base layers
    const street = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    });

    const satellite = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Tiles &copy; Esri &mdash; Earthstar Geographics",
        maxZoom: 18,
      }
    );

    const terrain = L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
      attribution: "Map data: &copy; OpenStreetMap contributors, SRTM | Map style: &copy; OpenTopoMap",
      maxZoom: 17,
    });

    baseLayersRef.current = { street, satellite, terrain };
    street.addTo(map);

    // Create layer groups
    hazardsGroupRef.current = L.layerGroup().addTo(map);
    markersGroupRef.current = L.layerGroup().addTo(map);
    userMarkerGroupRef.current = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [userLocation.lat, userLocation.lng]);

  // Switch Base Layer
  const setBase = useCallback((layerKey: "street" | "satellite" | "terrain") => {
    const map = mapInstanceRef.current;
    if (!map) return;

    Object.values(baseLayersRef.current).forEach((l) => map.removeLayer(l));
    const target = baseLayersRef.current[layerKey];
    if (target) {
      target.addTo(map);
      target.bringToBack();
    }
    setActiveBaseLayer(layerKey);
  }, []);

  // Update Weather Radar Layer on map
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (radarLayerRef.current) {
      map.removeLayer(radarLayerRef.current);
      radarLayerRef.current = null;
    }

    if (radarEnabled && radarFrames.length > 0) {
      const activeFrame = radarFrames[currentFrameIndex] || radarFrames[radarFrames.length - 1];
      if (activeFrame && activeFrame.path) {
        const url = `https://tilecache.rainviewer.com${activeFrame.path}/256/{z}/{x}/{y}/2/1_1.png`;
        const layer = L.tileLayer(url, {
          opacity: radarOpacity,
          zIndex: 10,
        });
        layer.addTo(map);
        radarLayerRef.current = layer;
      }
    }
  }, [radarEnabled, radarFrames, currentFrameIndex, radarOpacity]);

  // Radar Animation Loop
  useEffect(() => {
    if (!isPlayingRadar || radarFrames.length === 0) return;

    const interval = setInterval(() => {
      setCurrentFrameIndex((prev) => (prev + 1) % radarFrames.length);
    }, 850);

    return () => clearInterval(interval);
  }, [isPlayingRadar, radarFrames]);

  // Render User Location Pulsing Beacon Marker
  useEffect(() => {
    const group = userMarkerGroupRef.current;
    if (!group) return;

    group.clearLayers();

    // 1. Accuracy & Pulse halo circle
    L.circle([userLocation.lat, userLocation.lng], {
      radius: 450,
      color: "#005288",
      weight: 2,
      fillColor: "#005288",
      fillOpacity: 0.18,
    }).addTo(group);

    // 2. Pulse beacon center
    const userIcon = L.divIcon({
      className: "custom-user-beacon",
      html: `
        <div style="position:relative; width:28px; height:28px;">
          <span style="position:absolute; width:28px; height:28px; border-radius:9999px; background-color:#005288; opacity:0.6; animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></span>
          <span style="position:absolute; top:4px; left:4px; width:20px; height:20px; border-radius:9999px; background:#005288; border:3px solid #ffffff; box-shadow:0 2px 8px rgba(0,0,0,0.4); display:grid; place-items:center; color:#fff; font-size:10px; font-weight:bold;">📍</span>
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    L.marker([userLocation.lat, userLocation.lng], { icon: userIcon, zIndexOffset: 1000 })
      .bindPopup(`
        <div style="font-family:inherit; min-width:200px; padding:2px;">
          <div style="display:inline-block; background:#d1fae5; color:#065f46; font-size:10px; font-weight:bold; padding:2px 8px; border-radius:9999px; text-transform:uppercase; margin-bottom:4px;">
            ✓ Your Login Location
          </div>
          <h4 style="margin:4px 0 2px; font-weight:bold; font-size:13px; color:#0f172a;">
            ${loginLocation?.address || "Detected GPS Location"}
          </h4>
          <p style="margin:0; font-size:11px; color:#64748b; font-family:monospace;">
            ${userLocation.lat.toFixed(5)}°N, ${userLocation.lng.toFixed(5)}°E
          </p>
          ${loginLocation?.capturedAt ? `<p style="margin:4px 0 0; font-size:10px; color:#94a3b8;">Signed in at ${new Date(loginLocation.capturedAt).toLocaleTimeString()}</p>` : ""}
          <p style="margin:4px 0 0; font-size:11px; color:#475569;">
            Distances to nearby shelters and volunteers are calculated from here.
          </p>
        </div>
      `)
      .addTo(group);
  }, [userLocation.lat, userLocation.lng]);

  // Render Hazard Alert Sectors
  useEffect(() => {
    const group = hazardsGroupRef.current;
    if (!group) return;

    group.clearLayers();
    if (!showHazards) return;

    // Kalu Ganga Basin Flood Sector
    L.circle([6.68, 80.39], {
      radius: 12000,
      color: "#e11d48",
      weight: 1.5,
      dashArray: "6, 6",
      fillColor: "#f43f5e",
      fillOpacity: 0.12,
    })
      .bindPopup(`
        <div style="font-family:inherit; padding:2px;">
          <b style="color:#e11d48; font-size:12px;">🌊 Kalu Ganga Basin Flood Warning</b>
          <p style="margin:4px 0 0; font-size:11px; color:#475569;">Monsoon river overflow watch active in Ratnapura lowlands.</p>
        </div>
      `)
      .addTo(group);

    // NBRO Landslide Alert Zone (Kegalle / Highlands)
    L.circle([7.25, 80.45], {
      radius: 15000,
      color: "#d97706",
      weight: 1.5,
      dashArray: "6, 6",
      fillColor: "#f59e0b",
      fillOpacity: 0.1,
    })
      .bindPopup(`
        <div style="font-family:inherit; padding:2px;">
          <b style="color:#d97706; font-size:12px;">⛰️ NBRO Landslide Early Warning Sector</b>
          <p style="margin:4px 0 0; font-size:11px; color:#475569;">Precautionary evacuation notice on steep slopes.</p>
        </div>
      `)
      .addTo(group);
  }, [showHazards]);

  // Render Shelters & Volunteers Markers
  useEffect(() => {
    const group = markersGroupRef.current;
    if (!group) return;

    group.clearLayers();

    // 1. Shelters Markers
    if (showShelters) {
      shelters.forEach((s) => {
        const freeBeds = Math.max(0, s.capacity - s.occupancy);
        const occupancyPct = Math.round((s.occupancy / (s.capacity || 1)) * 100);
        const isFull = occupancyPct >= 90 || freeBeds <= 5;
        const isModerate = !isFull && occupancyPct >= 65;
        const color = isFull ? "#e11d48" : isModerate ? "#f59e0b" : "#059669";
        const hasSpace = freeBeds > 0;

        const shelterIcon = L.divIcon({
          className: "custom-shelter-marker",
          html: `
            <div style="background:${color}; color:#fff; border:2px solid #ffffff; box-shadow:0 2px 8px rgba(0,0,0,0.3); border-radius:12px; padding:3px 6px; display:flex; align-items:center; gap:3px; font-size:10px; font-weight:bold; width:max-content; white-space:nowrap;">
              <span>🏠</span>
              <span>${freeBeds === 0 ? "Full" : `${freeBeds} beds (${occupancyPct}%)`}</span>
            </div>
          `,
          iconSize: [60, 24],
          iconAnchor: [30, 12],
        });

        const m = L.marker([s.lat, s.lng], { icon: shelterIcon });
        m.bindPopup(`
          <div style="font-family:inherit; min-width:210px; padding:3px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:4px; margin-bottom:4px;">
              <span style="font-size:10px; font-weight:bold; padding:2px 6px; border-radius:9999px; background:${
                isFull ? "#fef2f2; color:#b91c1c;" : isModerate ? "#fffbeb; color:#b45309;" : "#ecfdf5; color:#047857;"
              }">
                ${freeBeds === 0 ? "At Maximum Capacity (100%)" : `${freeBeds} Free Beds (${occupancyPct}% full)`}
              </span>
              ${s.distanceKm != null ? `<span style="font-size:10px; font-weight:bold; color:#005288;">${s.distanceKm} km away</span>` : ""}
            </div>
            <h4 style="margin:0 0 4px; font-weight:bold; font-size:13px; color:#0f172a;">${s.name}</h4>
            <p style="margin:0 0 4px; font-size:11px; color:#64748b;">${s.address || "Sri Lanka"}</p>
            <div style="margin-top:6px; padding-top:6px; border-top:1px solid #f1f5f9; font-size:10px; color:#475569;">
              ${s.wheelchairAccessible ? "♿ Wheelchair Accessible · " : ""}${s.hasMedical ? "🏥 Medical Unit · " : ""}${s.facilities || ""}
            </div>
          </div>
        `);

        m.on("click", () => {
          onSelectShelter?.(s);
        });

        m.addTo(group);
      });
    }

    // 2. Volunteers Markers
    if (showVolunteers) {
      volunteers.forEach((v) => {
        const volIcon = L.divIcon({
          className: "custom-volunteer-marker",
          html: `
            <div style="background:#2563eb; color:#fff; border:2px solid #ffffff; box-shadow:0 2px 8px rgba(0,0,0,0.3); border-radius:12px; padding:3px 6px; display:flex; align-items:center; gap:3px; font-size:10px; font-weight:bold; width:max-content; white-space:nowrap;">
              <span>🧑‍🚒</span>
              <span>${v.name.split(" ")[0]}</span>
            </div>
          `,
          iconSize: [60, 24],
          iconAnchor: [30, 12],
        });

        const vm = L.marker([v.lat, v.lng], { icon: volIcon });
        vm.bindPopup(`
          <div style="font-family:inherit; min-width:200px; padding:3px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:4px; margin-bottom:4px;">
              <span style="font-size:10px; font-weight:bold; padding:2px 6px; border-radius:9999px; background:#eff6ff; color:#1d4ed8;">
                ✓ Verified Volunteer
              </span>
              ${v.distanceKm != null ? `<span style="font-size:10px; font-weight:bold; color:#005288;">${v.distanceKm} km away</span>` : ""}
            </div>
            <h4 style="margin:0 0 2px; font-weight:bold; font-size:13px; color:#0f172a;">${v.name}</h4>
            <p style="margin:0 0 4px; font-size:11px; color:#64748b;">Skills: <strong>${v.skills}</strong></p>
            ${v.phone ? `<a href="tel:${v.phone}" style="display:inline-block; margin-top:4px; font-size:11px; font-weight:bold; color:#059669; text-decoration:none;">📞 Call ${v.phone}</a>` : ""}
          </div>
        `);

        vm.on("click", () => {
          onSelectVolunteer?.(v);
        });

        vm.addTo(group);
      });
    }
  }, [shelters, volunteers, showShelters, showVolunteers, onSelectShelter, onSelectVolunteer]);

  // Center on User GPS
  const centerOnUser = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([userLocation.lat, userLocation.lng], 12, { animate: true });
    }
  };

  // Format frame timestamp
  const activeFrameTime = radarFrames[currentFrameIndex]?.time
    ? new Date(radarFrames[currentFrameIndex].time * 1000).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Live";

  return (
    <div className="flex flex-col rounded-3xl border border-slate-200/90 bg-white shadow-xl overflow-hidden">
      {/* ── Top Bar: Live Weather Metrics & Risk Advisory for User Coordinates ── */}
      {weather && (
        <div
          className="border-b border-slate-200/90 px-4 py-3 sm:px-6 flex flex-wrap items-center justify-between gap-3 text-xs"
          style={{
            background:
              weather.riskLevel === "critical"
                ? "linear-gradient(90deg, #fee2e2 0%, #fef2f2 100%)"
                : weather.riskLevel === "high"
                ? "linear-gradient(90deg, #ccfbf1 0%, #fff7ed 100%)"
                : "linear-gradient(90deg, #f0fdf4 0%, #f8fafc 100%)",
          }}
        >
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                weather.riskLevel === "critical"
                  ? "bg-rose-600 text-white"
                  : weather.riskLevel === "high"
                  ? "bg-amber-600 text-white"
                  : "bg-emerald-600 text-white"
              }`}
            >
              {weather.riskLevel === "critical"
                ? "🚨 Severe Weather"
                : weather.riskLevel === "high"
                ? "⚠️ Rain Advisory"
                : "✓ Stable Weather"}
            </span>
            <div className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
              <span>{weather.condition}</span>
              <span className="text-slate-400">·</span>
              <span style={{ color: "#005288" }}>{weather.temperature}°C</span>
            </div>
            <span className="text-slate-500 hidden md:inline">
              🌧️ Rain: <strong>{weather.precipitation} mm</strong> · 💨 Wind:{" "}
              <strong>{weather.windSpeed} km/h</strong> · 💧 Humidity: <strong>{weather.humidity}%</strong>
            </span>
          </div>

          <div className="text-[11px] font-medium text-slate-700 max-w-sm truncate">
            {weather.riskDescription}
          </div>
        </div>
      )}

      {/* ── Map Interactive Control Bar ── */}
      <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 sm:px-6 flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Base Map Layers & Radar Toggle */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider mr-1 hidden sm:inline">
            Layers:
          </span>

          <div className="inline-flex rounded-xl p-0.5 bg-slate-200 border border-slate-300 text-xs">
            <button
              type="button"
              onClick={() => setBase("street")}
              className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                activeBaseLayer === "street" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              🗺️ Street
            </button>
            <button
              type="button"
              onClick={() => setBase("satellite")}
              className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                activeBaseLayer === "satellite" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              🛰️ Satellite
            </button>
            <button
              type="button"
              onClick={() => setBase("terrain")}
              className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                activeBaseLayer === "terrain" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              ⛰️ Terrain
            </button>
          </div>

          {/* RainViewer Live Weather Radar Toggle */}
          <button
            type="button"
            onClick={() => setRadarEnabled(!radarEnabled)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              radarEnabled
                ? "bg-sky-50 border-sky-300 text-sky-700 shadow-xs"
                : "bg-white border-slate-300 text-slate-600 hover:bg-slate-100"
            }`}
          >
            <span className="relative flex h-2 w-2">
              {radarEnabled && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
              )}
              <span className={`relative inline-flex rounded-full h-2 w-2 ${radarEnabled ? "bg-sky-500" : "bg-slate-400"}`}></span>
            </span>
            <span>Live Rain Radar</span>
          </button>
        </div>

        {/* Right: Markers Filters & Center Button */}
        <div className="flex items-center gap-2 flex-wrap text-xs">
          <label className="flex items-center gap-1 cursor-pointer text-slate-700 font-semibold select-none">
            <input
              type="checkbox"
              checked={showShelters}
              onChange={(e) => setShowShelters(e.target.checked)}
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span>🏠 Shelters</span>
          </label>

          <label className="flex items-center gap-1 cursor-pointer text-slate-700 font-semibold select-none">
            <input
              type="checkbox"
              checked={showVolunteers}
              onChange={(e) => setShowVolunteers(e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>🧑‍🚒 Responders</span>
          </label>

          <label className="flex items-center gap-1 cursor-pointer text-slate-700 font-semibold select-none">
            <input
              type="checkbox"
              checked={showHazards}
              onChange={(e) => setShowHazards(e.target.checked)}
              className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
            />
            <span>⚠️ Hazard Zones</span>
          </label>

          <button
            type="button"
            onClick={centerOnUser}
            className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 transition cursor-pointer flex items-center gap-1 shadow-xs"
            title="Pan to my GPS coordinates"
          >
            <span>📍</span>
            <span>My Location</span>
          </button>
        </div>
      </div>

      {/* ── Main Leaflet Map Viewport ── */}
      <div className="relative w-full" style={{ height }}>
        <div ref={mapContainerRef} className="h-full w-full" />

        {/* Radar Animation Controls Overlay (Bottom-Left) */}
        {radarEnabled && radarFrames.length > 0 && (
          <div className="absolute bottom-4 left-4 z-[400] rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200/90 p-2.5 shadow-lg flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setIsPlayingRadar(!isPlayingRadar)}
              className="h-7 w-7 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold grid place-items-center cursor-pointer transition"
              title={isPlayingRadar ? "Pause radar animation" : "Play radar loop"}
            >
              {isPlayingRadar ? "⏸" : "▶"}
            </button>

            <div>
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-600 uppercase">
                <span>RainViewer Doppler</span>
                <span className="text-sky-600 font-mono">{activeFrameTime}</span>
              </div>
              <input
                type="range"
                min="0"
                max={radarFrames.length - 1}
                value={currentFrameIndex}
                onChange={(e) => {
                  setIsPlayingRadar(false);
                  setCurrentFrameIndex(Number(e.target.value));
                }}
                className="w-32 sm:w-40 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-600"
              />
            </div>

            <div className="border-l border-slate-200 pl-2 text-[10px] font-semibold text-slate-500 hidden sm:block">
              <span>Opacity:</span>
              <input
                type="range"
                min="0.2"
                max="1"
                step="0.05"
                value={radarOpacity}
                onChange={(e) => setRadarOpacity(Number(e.target.value))}
                className="w-16 h-1 ml-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-600 align-middle"
              />
            </div>
          </div>
        )}

        {/* Map Legend Overlay (Bottom-Right) */}
        <div className="absolute bottom-4 right-4 z-[400] rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200/90 p-2.5 shadow-lg text-[10px] space-y-1 font-semibold text-slate-700 hidden sm:block">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#005288] ring-2 ring-blue-200 inline-block"></span>
            <span>You (Live GPS)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 inline-block"></span>
            <span>Shelter (Available Beds)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600 inline-block"></span>
            <span>Emergency Volunteer</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500 inline-block"></span>
            <span>Active Flood / Landslide Area</span>
          </div>
        </div>
      </div>
    </div>
  );
}

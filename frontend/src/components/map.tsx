"use client";
import { useEffect, useRef } from "react";

export interface MapMarker {
  lat: number;
  lng: number;
  label: string;
  color?: string; // css color
  kind?: string;
}
export interface MapCircle {
  lat: number;
  lng: number;
  radiusKm: number;
  label: string;
  color?: string;
}

declare global {
  interface Window {
    L?: any; // eslint-disable-line @typescript-eslint/no-explicit-any
  }
}

let leafletPromise: Promise<void> | null = null;
function loadLeaflet() {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.L) return Promise.resolve();
  if (!leafletPromise) {
    leafletPromise = new Promise((resolve, reject) => {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(css);
      const s = document.createElement("script");
      s.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("Map library failed to load"));
      document.head.appendChild(s);
    });
  }
  return leafletPromise;
}

/**
 * Leaflet + OpenStreetMap tiles (external mapping provider). Supports markers,
 * circles (operational areas) and click-to-pick location.
 */
export default function CrisisMap({
  center,
  zoom = 10,
  markers = [],
  circles = [],
  onPick,
  picked,
  height = 360,
}: {
  center: { lat: number; lng: number };
  zoom?: number;
  markers?: MapMarker[];
  circles?: MapCircle[];
  onPick?: (lat: number, lng: number) => void;
  picked?: { lat: number; lng: number } | null;
  height?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const layerRef = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  useEffect(() => {
    let cancelled = false;
    loadLeaflet()
      .then(() => {
        if (cancelled || !ref.current || mapRef.current) return;
        const L = window.L;
        const map = L.map(ref.current).setView([center.lat, center.lng], zoom);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap contributors", maxZoom: 18 }).addTo(map);
        map.on("click", (e: { latlng: { lat: number; lng: number } }) => onPickRef.current?.(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5))));
        mapRef.current = map;
        layerRef.current = L.layerGroup().addTo(map);
      })
      .catch((e) => {
        if (ref.current) ref.current.innerHTML = `<div class="flex h-full items-center justify-center text-sm text-slate-500">${e.message} — map unavailable, coordinates can still be entered manually.</div>`;
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const L = window.L;
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!L || !map || !layer) return;
    layer.clearLayers();
    for (const c of circles) {
      L.circle([c.lat, c.lng], { radius: c.radiusKm * 1000, color: c.color ?? "#dc2626", weight: 1, fillOpacity: 0.06 }).bindPopup(c.label).addTo(layer);
    }
    for (const m of markers) {
      L.circleMarker([m.lat, m.lng], { radius: 7, color: "#fff", weight: 1.5, fillColor: m.color ?? "#1d4ed8", fillOpacity: 0.95 }).bindPopup(m.label).addTo(layer);
    }
    if (picked) {
      L.marker([picked.lat, picked.lng]).bindPopup("Selected location").addTo(layer);
    }
  }, [markers, circles, picked]);

  useEffect(() => {
    if (mapRef.current && picked) mapRef.current.panTo([picked.lat, picked.lng]);
  }, [picked]);

  return <div ref={ref} style={{ height }} className="w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100" aria-label="Interactive map" />;
}

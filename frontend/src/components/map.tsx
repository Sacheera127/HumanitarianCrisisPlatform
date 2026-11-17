"use client";
import { useEffect, useRef } from "react";
import L from "leaflet";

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

/**
 * Leaflet + OpenStreetMap tiles.
 * Supports markers, circles (operational areas) and click-to-pick location.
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
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;
  const initialFitDone = useRef(false);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;

    // Default icon fix for leaflet
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    });

    const map = L.map(ref.current).setView([center.lat, center.lng], zoom);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      onPickRef.current?.(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
    });

    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, [center.lat, center.lng, zoom]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    const validCircles = (circles ?? []).filter(
      (c) => c && c.lat != null && c.lng != null && !isNaN(c.lat) && !isNaN(c.lng)
    );
    for (const c of validCircles) {
      L.circle([c.lat, c.lng], {
        radius: (c.radiusKm || 10) * 1000,
        color: c.color ?? "#dc2626",
        weight: 1,
        fillOpacity: 0.08,
      })
        .bindPopup(c.label)
        .addTo(layer);
    }

    const validMarkers = (markers ?? []).filter(
      (m) => m && m.lat != null && m.lng != null && !isNaN(m.lat) && !isNaN(m.lng)
    );
    for (const m of validMarkers) {
      L.circleMarker([m.lat, m.lng], {
        radius: 8,
        color: "#ffffff",
        weight: 2,
        fillColor: m.color ?? "#1d4ed8",
        fillOpacity: 0.95,
      })
        .bindPopup(m.label)
        .addTo(layer);
    }

    if (picked && picked.lat != null && picked.lng != null) {
      L.marker([picked.lat, picked.lng]).bindPopup("Selected location").addTo(layer);
    }

    // Auto-fit to markers only on initial mount if available and no user pick
    if (!initialFitDone.current && !picked && (validMarkers.length > 0 || validCircles.length > 0)) {
      const allPoints: [number, number][] = [
        ...validMarkers.map((m) => [m.lat, m.lng] as [number, number]),
        ...validCircles.map((c) => [c.lat, c.lng] as [number, number]),
      ];
      if (allPoints.length > 0) {
        try {
          const bounds = L.latLngBounds(allPoints);
          map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
          initialFitDone.current = true;
        } catch {}
      }
    }
  }, [markers, circles, picked]);

  // Dynamically fly to new center and zoom when props change
  useEffect(() => {
    if (
      mapRef.current &&
      center &&
      center.lat != null &&
      center.lng != null &&
      !isNaN(center.lat) &&
      !isNaN(center.lng)
    ) {
      mapRef.current.flyTo([center.lat, center.lng], zoom ?? 10, {
        animate: true,
        duration: 1.2,
      });
    }
  }, [center.lat, center.lng, zoom]);

  useEffect(() => {
    if (mapRef.current && picked && picked.lat != null && picked.lng != null) {
      mapRef.current.setView([picked.lat, picked.lng], Math.max(mapRef.current.getZoom(), 11), { animate: true });
    }
  }, [picked]);

  return (
    <div
      ref={ref}
      style={{ height }}
      className="w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900"
      aria-label="Interactive map"
    />
  );
}

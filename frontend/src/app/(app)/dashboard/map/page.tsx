"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { api, useApi } from "@/lib/api-client";
import { Button, Card, Field, inputCls, PageHeader } from "@/components/ui";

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

export default function MapPage() {
  const { data: crises } = useApi<Crisis[]>("/api/crises");
  const { data: reqs } = useApi<Req[]>("/api/requests?status=open");
  const { data: shelters } = useApi<Shelter[]>("/api/shelters");
  const { data: res } = useApi<Res[]>("/api/resources");
  const [layers, setLayers] = useState({ requests: true, shelters: true, resources: true, areas: true });
  const [q, setQ] = useState("");
  const [geo, setGeo] = useState<string | null>(null);
  const [route, setRoute] = useState<string | null>(null);
  const [rf, setRf] = useState({ from: "", to: "" });

  const pc = (p: number | null) =>
    p == null ? "#64748b" : p >= 75 ? "#dc2626" : p >= 55 ? "#f59e0b" : "#2563eb";

  const markers = [
    ...(layers.requests
      ? (reqs ?? [])
          .filter((r) => r && r.lat != null && r.lng != null && !isNaN(r.lat) && !isNaN(r.lng))
          .map((r) => ({
            lat: r.lat,
            lng: r.lng,
            label: `<b>${r.referenceCode}</b><br/>${r.title}<br/>priority ${r.priorityScore ?? "—"} · ${r.status}`,
            color: pc(r.priorityScore),
          }))
      : []),
    ...(layers.shelters
      ? (shelters ?? [])
          .filter((s) => s && s.lat != null && s.lng != null && !isNaN(s.lat) && !isNaN(s.lng))
          .map((s) => ({
            lat: s.lat,
            lng: s.lng,
            label: `🏠 <b>${s.name}</b><br/>${s.capacity - (s.occupancy || 0)} free / ${s.capacity}`,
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
  ];

  const circles = layers.areas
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
    : [];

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

  const defaultCenter =
    crises && crises.length > 0 && crises[0].centerLat != null
      ? { lat: crises[0].centerLat, lng: crises[0].centerLng }
      : { lat: 6.68, lng: 80.15 };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operational map"
        sub="Requests coloured by priority, shelters, warehouses and operational areas on OpenStreetMap tiles."
      />
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {(["requests", "shelters", "resources", "areas"] as const).map((k) => (
          <label key={k} className="flex items-center gap-1.5 cursor-pointer capitalize">
            <input
              type="checkbox"
              checked={layers[k]}
              onChange={(e) => setLayers({ ...layers, [k]: e.target.checked })}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>{k}</span>
          </label>
        ))}
        <span className="ml-auto text-xs text-slate-500 font-medium">
          Service coverage: {coverage}% of open requests within 10 km of a shelter
        </span>
      </div>

      <CrisisMap center={defaultCenter} zoom={8} markers={markers} circles={circles} height={500} />

      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Geocoding (external provider with offline fallback)">
          <div className="flex gap-2">
            <input
              className={inputCls}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="e.g. Ratnapura hospital"
            />
            <Button
              variant="secondary"
              onClick={async () => {
                try {
                  const r = await api<{
                    lat: number;
                    lng: number;
                    displayName: string;
                    source: string;
                  } | null>(`/api/map/geocode?q=${encodeURIComponent(q)}`);
                  setGeo(r ? `${r.displayName} → ${r.lat}, ${r.lng} (source: ${r.source})` : "Not found");
                } catch (e: any) {
                  setGeo(e.message);
                }
              }}
            >
              Geocode
            </Button>
          </div>
          {geo && <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{geo}</p>}
        </Card>

        <Card title="Distance & ETA">
          <div className="grid grid-cols-2 gap-2">
            <Field label="From (lat,lng)">
              <input
                className={inputCls}
                value={rf.from}
                onChange={(e) => setRf({ ...rf, from: e.target.value })}
                placeholder="6.69,80.39"
              />
            </Field>
            <Field label="To (lat,lng)">
              <input
                className={inputCls}
                value={rf.to}
                onChange={(e) => setRf({ ...rf, to: e.target.value })}
                placeholder="6.58,79.96"
              />
            </Field>
          </div>
          <Button
            className="mt-2"
            variant="secondary"
            onClick={async () => {
              const [a, b] = rf.from.split(",");
              const [c, d] = rf.to.split(",");
              try {
                const r = await api<{ distanceKm: number; etaMinutes: number }>(
                  `/api/map/route?fromLat=${a}&fromLng=${b}&toLat=${c}&toLng=${d}`
                );
                setRoute(`${r.distanceKm} km · ~${r.etaMinutes} min`);
              } catch (e: any) {
                setRoute(e.message);
              }
            }}
          >
            Estimate
          </Button>
          {route && <p className="mt-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">{route}</p>}
        </Card>
      </div>
    </div>
  );
}

"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { api, ApiError } from "@/lib/api-client";
import { Alert, Button, Card, Field, inputCls, PageHeader } from "@/components/ui";
const CrisisMap = dynamic(() => import("@/components/map"), { ssr: false });

const CATS = [
  ["food", "Food"],
  ["water", "Drinking water"],
  ["medicine", "Medicine / medical help"],
  ["shelter", "Temporary shelter"],
  ["transport", "Transportation / evacuation"],
  ["rescue", "Rescue (immediate danger)"],
  ["accessibility", "Accessibility assistance"],
  ["other", "Other"],
];

// Baseline Default (Sri Lanka Ratnapura Emergency Center)
const SRI_LANKA_DEFAULT = {
  lat: "6.68280",
  lng: "80.39920",
  text: "Ratnapura Emergency Coordination Hub, Sri Lanka",
};

const SRI_LANKA_PRESETS = [
  { name: "🌊 Ratnapura (Floods)", lat: "6.68280", lng: "80.39920", text: "Ratnapura Emergency Coordination Hub, Sabaragamuwa" },
  { name: "🏢 Colombo (DMC HQ)", lat: "6.92710", lng: "79.86120", text: "Disaster Management Centre HQ, Colombo" },
  { name: "🌊 Kalutara (Lowlands)", lat: "6.58540", lng: "79.96070", text: "Kalutara Flood Relief Centre, Western Province" },
  { name: "⛰️ Kegalle (Landslides)", lat: "7.25130", lng: "80.34640", text: "Kegalle NBRO Landslide Sector" },
  { name: "⛰️ Kandy (Highlands)", lat: "7.29060", lng: "80.63370", text: "Kandy District Disaster Secretariat" },
  { name: "🏖️ Galle (Southern)", lat: "6.05350", lng: "80.22100", text: "Galle Coastal Command Post" },
];

export default function NewRequestPage() {
  const router = useRouter();
  const [f, setF] = useState({
    category: "food",
    title: "",
    description: "",
    peopleAffected: "1",
    selfReportedUrgency: "3",
    locationText: SRI_LANKA_DEFAULT.text,
    lat: SRI_LANKA_DEFAULT.lat,
    lng: SRI_LANKA_DEFAULT.lng,
    hasVulnerablePersons: false,
    medicalEmergency: false,
    evidenceUrl: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [geoNote, setGeoNote] = useState<string>("Default: Sri Lanka Disaster Coordination Center (Ratnapura)");
  const set = (k: string, v: string | boolean) => setF((s) => ({ ...s, [k]: v }));
  
  const picked = f.lat && f.lng ? { lat: Number(f.lat), lng: Number(f.lng) } : null;

  // Real-time Device Location Handler
  function applyDeviceLocation(latitude: number, longitude: number, accuracy?: number) {
    const latStr = latitude.toFixed(5);
    const lngStr = longitude.toFixed(5);
    set("lat", latStr);
    set("lng", lngStr);
    setGeoNote(`📍 Real-time device location active: ${latStr}°N, ${lngStr}°E ${accuracy ? `(±${Math.round(accuracy)}m)` : ""}`);

    try {
      localStorage.setItem("hcm_live_lat", latStr);
      localStorage.setItem("hcm_live_lng", lngStr);
      localStorage.setItem(
        "hcm_user_location",
        JSON.stringify({ lat: Number(latStr), lng: Number(lngStr), accuracy, timestamp: Date.now() })
      );
    } catch {}

    // Reverse geocode to human-friendly address if available
    api<{ displayName: string }>(`/api/map/geocode?lat=${latitude}&lng=${longitude}`)
      .then((r) => {
        if (r && r.displayName) {
          set("locationText", r.displayName.slice(0, 150));
        }
      })
      .catch(() => {});
  }

  // Fast Automatic Location Probe on Page Mount
  useEffect(() => {
    // 1. Check if user already had live coordinates saved (strictly within Sri Lanka)
    try {
      const cachedLat = localStorage.getItem("hcm_live_lat");
      const cachedLng = localStorage.getItem("hcm_live_lng");
      if (cachedLat && cachedLng) {
        const numLat = Number(cachedLat);
        const numLng = Number(cachedLng);
        if (numLat >= 5.5 && numLat <= 10.0 && numLng >= 79.0 && numLng <= 82.5) {
          set("lat", cachedLat);
          set("lng", cachedLng);
          setGeoNote(`📍 Device coordinates restored: ${cachedLat}°N, ${cachedLng}°E`);
        } else {
          // Clear any Australian or foreign cached coordinates
          localStorage.removeItem("hcm_live_lat");
          localStorage.removeItem("hcm_live_lng");
        }
      }
    } catch {}

    // 2. Automatically request real-time device location on mount
    if (typeof window !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          applyDeviceLocation(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
        },
        () => {
          // Keep default Sri Lanka baseline
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 30000 }
      );
    }

    // 3. Listen to live location events from global AutoLocationTracker
    const handleLocationUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<{ lat: number; lng: number; accuracy?: number }>;
      if (customEvent.detail && customEvent.detail.lat && customEvent.detail.lng) {
        set("lat", customEvent.detail.lat.toFixed(5));
        set("lng", customEvent.detail.lng.toFixed(5));
        setGeoNote(`📍 Live device location synced: ${customEvent.detail.lat.toFixed(4)}°N, ${customEvent.detail.lng.toFixed(4)}°E`);
      }
    };

    window.addEventListener("hcm:location", handleLocationUpdate);
    return () => {
      window.removeEventListener("hcm:location", handleLocationUpdate);
    };
  }, []);

  // Button Click: "📍 Use my device location"
  function useDeviceLocation() {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setGeoNote("Geolocation is not supported by your browser.");
      return;
    }
    setGeoNote("Acquiring real-time device location…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        applyDeviceLocation(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
      },
      (err) => {
        let msg = "Unable to retrieve device location.";
        if (err.code === err.PERMISSION_DENIED) {
          msg = "Location permission denied in browser. Please enable location permissions.";
        }
        setGeoNote(`⚠️ ${msg}`);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  function selectPreset(preset: typeof SRI_LANKA_PRESETS[0]) {
    set("lat", preset.lat);
    set("lng", preset.lng);
    set("locationText", preset.text);
    setGeoNote(`📍 Sri Lanka Preset: ${preset.name}`);
  }

  async function searchAddress() {
    if (!f.locationText) return;
    try {
      const r = await api<{ lat: number; lng: number; displayName: string; source: string } | null>(
        `/api/map/geocode?q=${encodeURIComponent(f.locationText)}`
      );
      if (r) {
        set("lat", r.lat.toFixed(5));
        set("lng", r.lng.toFixed(5));
        setGeoNote(`Found: ${r.displayName} (${r.source})`);
      } else {
        setGeoNote("Location address not found; please click on the map or use device location.");
      }
    } catch (e) {
      setGeoNote((e as Error).message);
    }
  }

  function validate() {
    const e: Record<string, string> = {};
    if (f.title.trim().length < 5) e.title = "Give a short title (5+ characters)";
    if (f.description.trim().length < 10) e.description = "Describe the situation (10+ characters)";
    if (f.locationText.trim().length < 3) e.locationText = "Describe where you are";
    if (!f.lat || !f.lng) e.lat = "Location coordinates are required";
    if (Number(f.peopleAffected) < 1) e.peopleAffected = "At least 1";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ id: number }>("/api/requests", {
        method: "POST",
        json: {
          ...f,
          peopleAffected: Number(f.peopleAffected),
          selfReportedUrgency: Number(f.selfReportedUrgency),
          lat: Number(f.lat),
          lng: Number(f.lng),
        },
      });
      router.push(`/portal/requests/${r.id}`);
    } catch (err) {
      setError((err as Error).message);
      if (err instanceof ApiError && err.details && typeof err.details === "object") {
        setErrors(err.details as Record<string, string>);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-4xl space-y-6" noValidate>
      <PageHeader
        title="Request emergency assistance"
        sub={
          <>
            If someone is in immediate danger choose <strong>Rescue</strong> and urgency 5. Your request is reviewed by a human coordinator; AI only helps prioritise.
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card accent="red" title="What do you need?">
          <div className="space-y-4">
            <Field label="Type of assistance">
              <select className={inputCls} value={f.category} onChange={(e) => set("category", e.target.value)}>
                {CATS.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Short title" error={errors.title}>
              <input
                className={inputCls}
                value={f.title}
                onChange={(e) => set("title", e.target.value)}
                placeholder="e.g. Family of 5 without food for 2 days"
                maxLength={140}
              />
            </Field>
            <Field label="Describe the situation" error={errors.description}>
              <textarea
                className={inputCls}
                rows={4}
                value={f.description}
                onChange={(e) => set("description", e.target.value)}
                maxLength={3000}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="People affected" error={errors.peopleAffected}>
                <input
                  className={inputCls}
                  type="number"
                  min={1}
                  value={f.peopleAffected}
                  onChange={(e) => set("peopleAffected", e.target.value)}
                />
              </Field>
              <Field label="How urgent (1–5)">
                <input
                  className={inputCls}
                  type="range"
                  min={1}
                  max={5}
                  value={f.selfReportedUrgency}
                  onChange={(e) => set("selfReportedUrgency", e.target.value)}
                />
                <span className="text-xs text-slate-500">
                  {["", "Can wait days", "Within 2 days", "Within 24h", "Within hours", "Life-threatening"][
                    Number(f.selfReportedUrgency)
                  ]}
                </span>
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={f.hasVulnerablePersons}
                onChange={(e) => set("hasVulnerablePersons", e.target.checked)}
              />{" "}
              Children, elderly, pregnant or disabled persons involved
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={f.medicalEmergency}
                onChange={(e) => set("medicalEmergency", e.target.checked)}
              />{" "}
              Medical emergency
            </label>
            <Field label="Photo / evidence link (optional)" hint="Only http(s) links accepted; files are never executed.">
              <input
                className={inputCls}
                value={f.evidenceUrl}
                onChange={(e) => set("evidenceUrl", e.target.value)}
                placeholder="https://…"
              />
            </Field>
          </div>
        </Card>

        <Card accent="blue" title="Where are you?">
          <div className="space-y-3">
            <Field label="Location description" error={errors.locationText}>
              <div className="flex gap-2">
                <input
                  className={inputCls}
                  value={f.locationText}
                  onChange={(e) => set("locationText", e.target.value)}
                  placeholder="Village, street, landmark"
                />
                <Button type="button" variant="secondary" onClick={searchAddress}>
                  Find
                </Button>
              </div>
            </Field>

            {/* The exact requested button */}
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={useDeviceLocation}>
                📍 Use my device location
              </Button>
              <span className="text-xs text-slate-500">or click on the map</span>
            </div>

            {/* Quick 1-Click Sri Lanka Disaster Presets */}
            <div className="pt-1">
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                🇱🇰 Sri Lanka Quick Presets:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SRI_LANKA_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => selectPreset(p)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium border transition ${
                      f.lat === p.lat && f.lng === p.lng
                        ? "bg-rose-50 border-rose-300 text-rose-700 shadow-xs"
                        : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Map */}
            <CrisisMap
              center={picked ? { lat: picked.lat, lng: picked.lng } : { lat: 6.6828, lng: 80.3992 }}
              zoom={picked ? 12 : 9}
              picked={picked}
              onPick={(lat, lng) => {
                set("lat", lat.toFixed(5));
                set("lng", lng.toFixed(5));
                setGeoNote(`📍 Selected on map: ${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E`);
              }}
              height={260}
            />

            <div className="grid grid-cols-2 gap-3">
              <Field label="Latitude">
                <input className={inputCls} value={f.lat} onChange={(e) => set("lat", e.target.value)} />
              </Field>
              <Field label="Longitude">
                <input className={inputCls} value={f.lng} onChange={(e) => set("lng", e.target.value)} />
              </Field>
            </div>

            {errors.lat && <p className="text-xs text-red-600">{errors.lat}</p>}
            {geoNote && (
              <div className="rounded-lg bg-emerald-50/80 border border-emerald-200/60 p-2 text-xs text-emerald-900 font-medium flex items-center gap-2">
                <span>📍</span>
                <span>{geoNote}</span>
              </div>
            )}
          </div>
        </Card>
      </div>

      {error && <Alert>{error}</Alert>}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" variant="brand" size="lg" loading={busy}>
          Submit request
        </Button>
      </div>
    </form>
  );
}

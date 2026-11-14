"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { api, ApiError } from "@/lib/api-client";
import { Alert, Button, Card, Field, inputCls, PageHeader } from "@/components/ui";
const CrisisMap = dynamic(() => import("@/components/map"), { ssr: false });

const CATS = [["food", "Food"], ["water", "Drinking water"], ["medicine", "Medicine / medical help"], ["shelter", "Temporary shelter"], ["transport", "Transportation / evacuation"], ["rescue", "Rescue (immediate danger)"], ["accessibility", "Accessibility assistance"], ["other", "Other"]];

export default function NewRequestPage() {
  const router = useRouter();
  const [f, setF] = useState({ category: "food", title: "", description: "", peopleAffected: "1", selfReportedUrgency: "3", locationText: "", lat: "", lng: "", hasVulnerablePersons: false, medicalEmergency: false, evidenceUrl: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [geoNote, setGeoNote] = useState<string | null>(null);
  const set = (k: string, v: string | boolean) => setF((s) => ({ ...s, [k]: v }));
  const picked = f.lat && f.lng ? { lat: Number(f.lat), lng: Number(f.lng) } : null;

  // Automatic real-time location fetch immediately when component mounts
  useEffect(() => {
    // 1. Immediately check if location is already available from storage
    try {
      const cachedLat = localStorage.getItem("hcm_live_lat");
      const cachedLng = localStorage.getItem("hcm_live_lng");
      if (cachedLat && cachedLng) {
        set("lat", cachedLat);
        set("lng", cachedLng);
        setGeoNote("Live coordinates applied from automatic tracker.");
      }
    } catch {
      // ignore
    }

    // 2. Automatically prompt and fetch current position
    if (typeof window !== "undefined" && "geolocation" in navigator) {
      setGeoNote("Acquiring real-time device coordinates automatically…");
      navigator.geolocation.getCurrentPosition(
        async (p) => {
          const latStr = p.coords.latitude.toFixed(5);
          const lngStr = p.coords.longitude.toFixed(5);
          set("lat", latStr);
          set("lng", lngStr);
          try {
            const r = await api<{ displayName: string }>(`/api/map/geocode?lat=${p.coords.latitude}&lng=${p.coords.longitude}`);
            if (r.displayName && !f.locationText) {
              set("locationText", r.displayName.slice(0, 200));
            }
            setGeoNote("Real-time GPS coordinates captured automatically.");
          } catch {
            setGeoNote("Real-time GPS coordinates captured automatically.");
          }
        },
        () => {
          setGeoNote("Automatic location unavailable; click your location on the map or enter address.");
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
      );
    }
  }, []);

  async function searchAddress() {
    if (!f.locationText) return;
    try {
      const r = await api<{ lat: number; lng: number; displayName: string; source: string } | null>(`/api/map/geocode?q=${encodeURIComponent(f.locationText)}`);
      if (r) { set("lat", r.lat.toFixed(5)); set("lng", r.lng.toFixed(5)); setGeoNote(`Found: ${r.displayName} (${r.source})`); } else setGeoNote("Address not found; please click your location on the map.");
    } catch (e) { setGeoNote((e as Error).message); }
  }

  function locate() {
    if (typeof window === "undefined" || !("geolocation" in navigator)) return;
    setGeoNote("Acquiring real-time device coordinates…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        set("lat", p.coords.latitude.toFixed(5));
        set("lng", p.coords.longitude.toFixed(5));
        setGeoNote("GPS coordinates updated.");
      },
      () => setGeoNote("Unable to retrieve device location."),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }
  function validate() {
    const e: Record<string, string> = {};
    if (f.title.trim().length < 5) e.title = "Give a short title (5+ characters)";
    if (f.description.trim().length < 10) e.description = "Describe the situation (10+ characters)";
    if (f.locationText.trim().length < 3) e.locationText = "Describe where you are";
    if (!f.lat || !f.lng) e.lat = "Select your location on the map, search your address, or use device location";
    if (Number(f.peopleAffected) < 1) e.peopleAffected = "At least 1";
    setErrors(e); return Object.keys(e).length === 0;
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true); setError(null);
    try {
      const r = await api<{ id: number }>("/api/requests", { method: "POST", json: { ...f, peopleAffected: Number(f.peopleAffected), selfReportedUrgency: Number(f.selfReportedUrgency), lat: Number(f.lat), lng: Number(f.lng) } });
      router.push(`/portal/requests/${r.id}`);
    } catch (err) { setError((err as Error).message); if (err instanceof ApiError && err.details && typeof err.details === "object") setErrors(err.details as Record<string, string>); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="mx-auto max-w-4xl space-y-6" noValidate>
      <PageHeader title="Request emergency assistance" sub={<>If someone is in immediate danger choose <strong>Rescue</strong> and urgency 5. Your request is reviewed by a human coordinator; AI only helps prioritise.</>} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card accent="red" title="What do you need?">
          <div className="space-y-4">
            <Field label="Type of assistance"><select className={inputCls} value={f.category} onChange={(e) => set("category", e.target.value)}>{CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="Short title" error={errors.title}><input className={inputCls} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Family of 5 without food for 2 days" maxLength={140} /></Field>
            <Field label="Describe the situation" error={errors.description}><textarea className={inputCls} rows={4} value={f.description} onChange={(e) => set("description", e.target.value)} maxLength={3000} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="People affected" error={errors.peopleAffected}><input className={inputCls} type="number" min={1} value={f.peopleAffected} onChange={(e) => set("peopleAffected", e.target.value)} /></Field>
              <Field label="How urgent (1–5)"><input className={inputCls} type="range" min={1} max={5} value={f.selfReportedUrgency} onChange={(e) => set("selfReportedUrgency", e.target.value)} /><span className="text-xs text-slate-500">{["", "Can wait days", "Within 2 days", "Within 24h", "Within hours", "Life-threatening"][Number(f.selfReportedUrgency)]}</span></Field>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.hasVulnerablePersons} onChange={(e) => set("hasVulnerablePersons", e.target.checked)} /> Children, elderly, pregnant or disabled persons involved</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.medicalEmergency} onChange={(e) => set("medicalEmergency", e.target.checked)} /> Medical emergency</label>
            <Field label="Photo / evidence link (optional)" hint="Only http(s) links accepted; files are never executed."><input className={inputCls} value={f.evidenceUrl} onChange={(e) => set("evidenceUrl", e.target.value)} placeholder="https://…" /></Field>
          </div>
        </Card>
        <Card accent="blue" title="Where are you?">
          <div className="space-y-3">
            <Field label="Location description" error={errors.locationText}><div className="flex gap-2"><input className={inputCls} value={f.locationText} onChange={(e) => set("locationText", e.target.value)} placeholder="Village, street, landmark" /><Button type="button" variant="secondary" onClick={searchAddress}>Find</Button></div></Field>
            <div className="flex flex-wrap items-center gap-2"><Button type="button" variant="secondary" size="sm" onClick={locate}>📍 Use my device location</Button><span className="text-xs text-slate-500">or click on the map</span></div>
            <CrisisMap center={{ lat: 6.66, lng: 80.15 }} zoom={9} picked={picked} onPick={(lat, lng) => { set("lat", String(lat)); set("lng", String(lng)); setGeoNote("Location selected on map."); }} height={300} />
            <div className="grid grid-cols-2 gap-3"><Field label="Latitude"><input className={inputCls} value={f.lat} onChange={(e) => set("lat", e.target.value)} /></Field><Field label="Longitude"><input className={inputCls} value={f.lng} onChange={(e) => set("lng", e.target.value)} /></Field></div>
            {errors.lat && <p className="text-xs text-red-600">{errors.lat}</p>}
            {geoNote && <p className="text-xs text-slate-600">{geoNote}</p>}
          </div>
        </Card>
      </div>
      {error && <Alert>{error}</Alert>}
      <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => router.back()}>Cancel</Button><Button type="submit" variant="brand" size="lg" loading={busy}>Submit request</Button></div>
    </form>
  );
}

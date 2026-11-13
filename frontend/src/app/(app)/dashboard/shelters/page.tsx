"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { api, fmtAgo, useApi } from "@/lib/api-client";
import { Alert, Badge, Button, Card, Empty, Field, Stat, inputCls, statusTone, PageHeader } from "@/components/ui";
const CrisisMap = dynamic(() => import("@/components/map"), { ssr: false });

interface Shelter { id: number; name: string; address: string; lat: number; lng: number; capacity: number; occupancy: number; wheelchairAccessible: boolean; hasMedical: boolean; acceptsPets: boolean; familyFriendly: boolean; facilities: string; status: string }
interface Detail { shelter: Shelter; allocations: { id: number; people: number; status: string; personName: string | null; requestId: number | null; createdAt: string }[] }

export default function SheltersPage() {
  const { data: shelters, reload } = useApi<Shelter[]>("/api/shelters");
  const { data: me } = useApi<{ role: string }>("/api/auth/me");
  const canManage = me && ["shelter_admin", "coordinator", "admin"].includes(me.role);
  const [sel, setSel] = useState<number | null>(null);
  const { data: detail, reload: reloadD } = useApi<Detail>(sel && canManage ? `/api/shelters/${sel}` : null, [sel]);
  const [msg, setMsg] = useState<string | null>(null);
  const [alloc, setAlloc] = useState({ people: "1", requestId: "" });
  const [cap, setCap] = useState("");
  const [nf, setNf] = useState({ name: "", address: "", lat: "6.7", lng: "80.2", capacity: "100", wheelchairAccessible: false, hasMedical: false, acceptsPets: false, facilities: "" });
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); setMsg(ok); reload(); reloadD(); } catch (e) { setMsg((e as Error).message); } };
  const total = shelters?.reduce((a, s) => a + s.capacity, 0) ?? 0;
  const occ = shelters?.reduce((a, s) => a + s.occupancy, 0) ?? 0;
  return (
    <div className="space-y-6">
      <PageHeader title="Shelter management" sub={<>Capacity, occupancy, suitability and allocations. Over-allocation is prevented transactionally.</>} />
      {shelters && <div className="grid grid-cols-2 gap-3 md:grid-cols-4 stagger"><Stat label="Shelters" value={shelters.length} /><Stat label="Total capacity" value={total} /><Stat label="Occupancy" value={`${total ? Math.round((occ / total) * 100) : 0}%`} tone={occ / total > 0.85 ? "amber" : "green"} sub={`${occ} people`} /><Stat label="Full" value={shelters.filter((s) => s.occupancy >= s.capacity).length} tone="red" /></div>}
      {msg && <Alert tone="blue">{msg}</Alert>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Shelters">
          <ul className="space-y-2">{shelters?.map((s) => { const free = s.capacity - s.occupancy; const pct = Math.round((s.occupancy / s.capacity) * 100); return (
            <li key={s.id} className={`cursor-pointer rounded-lg border p-3 ${sel === s.id ? "border-slate-900" : "border-slate-200"}`} onClick={() => setSel(s.id)}>
              <div className="flex items-center justify-between"><p className="font-medium">{s.name}</p><div className="flex gap-1"><Badge tone={statusTone(s.status)}>{s.status}</Badge><Badge tone={free > 0 ? "green" : "red"}>{free} free</Badge></div></div>
              <p className="text-xs text-slate-500">{s.address}</p>
              <div className="mt-2 h-2 overflow-hidden rounded bg-slate-100"><div className={`h-full ${pct >= 100 ? "bg-red-500" : pct > 85 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${Math.min(100, pct)}%` }} /></div>
              <p className="mt-1 text-xs text-slate-500">{s.occupancy}/{s.capacity} · {s.wheelchairAccessible ? "♿ " : ""}{s.hasMedical ? "🏥 " : ""}{s.acceptsPets ? "🐾 " : ""}{s.facilities}</p>
            </li>
          ); })}</ul>
        </Card>
        <div className="space-y-6">
          <Card title="Map"><CrisisMap center={{ lat: 6.68, lng: 80.15 }} zoom={9} markers={(shelters ?? []).map((s) => ({ lat: s.lat, lng: s.lng, label: `<b>${s.name}</b><br/>${s.capacity - s.occupancy} free of ${s.capacity}`, color: s.capacity - s.occupancy > 0 ? "#059669" : "#dc2626" }))} height={260} /></Card>
          {canManage && detail && (
            <Card title={`Manage: ${detail.shelter.name}`}>
              <div className="grid gap-3 sm:grid-cols-2">
                <form className="space-y-2 rounded-lg bg-slate-50 p-3" onSubmit={(e) => { e.preventDefault(); act(() => api(`/api/shelters/${detail.shelter.id}/allocate`, { method: "POST", json: { people: Number(alloc.people), requestId: alloc.requestId ? Number(alloc.requestId) : undefined } }), "Allocated; occupant notified."); }}>
                  <p className="text-sm font-medium">Allocate people</p>
                  <Field label="People"><input className={inputCls} type="number" min={1} value={alloc.people} onChange={(e) => setAlloc({ ...alloc, people: e.target.value })} /></Field>
                  <Field label="Request id (optional)"><input className={inputCls} value={alloc.requestId} onChange={(e) => setAlloc({ ...alloc, requestId: e.target.value })} /></Field>
                  <Button type="submit" size="sm">Allocate</Button>
                </form>
                <div className="space-y-2 rounded-lg bg-slate-50 p-3">
                  <p className="text-sm font-medium">Capacity & status</p>
                  <div className="flex gap-2"><input className={inputCls} type="number" placeholder={String(detail.shelter.capacity)} value={cap} onChange={(e) => setCap(e.target.value)} /><Button size="sm" variant="secondary" disabled={!cap} onClick={() => act(() => api(`/api/shelters/${detail.shelter.id}`, { method: "PATCH", json: { capacity: Number(cap) } }), "Capacity updated.")}>Set</Button></div>
                  <div className="flex gap-1">{["open", "full", "closed"].map((s) => <Button key={s} size="sm" variant={detail.shelter.status === s ? "primary" : "secondary"} onClick={() => act(() => api(`/api/shelters/${detail.shelter.id}`, { method: "PATCH", json: { status: s } }), `Status ${s}.`)}>{s}</Button>)}</div>
                  <div className="flex gap-1"><Button size="sm" variant="secondary" onClick={() => act(() => api(`/api/shelters/${detail.shelter.id}`, { method: "PATCH", json: { hasMedical: !detail.shelter.hasMedical } }), "Updated.")}>{detail.shelter.hasMedical ? "Remove" : "Add"} medical post</Button><Button size="sm" variant="secondary" onClick={() => act(() => api(`/api/shelters/${detail.shelter.id}`, { method: "PATCH", json: { wheelchairAccessible: !detail.shelter.wheelchairAccessible } }), "Updated.")}>Toggle accessible</Button></div>
                </div>
              </div>
              <p className="mt-4 text-sm font-medium">Allocations</p>
              {detail.allocations.length === 0 ? <Empty>No allocations.</Empty> : <ul className="mt-1 space-y-1 text-sm">{detail.allocations.map((a) => <li key={a.id} className="flex items-center justify-between rounded border border-slate-200 p-2"><span>{a.people} people · {a.personName ?? "walk-in"} {a.requestId ? `· request #${a.requestId}` : ""} · {fmtAgo(a.createdAt)}</span><span className="flex items-center gap-1"><Badge tone={statusTone(a.status)}>{a.status}</Badge>{a.status === "active" && <Button size="sm" variant="ghost" onClick={() => act(() => api(`/api/shelters/${detail.shelter.id}/checkout`, { method: "POST", json: { allocationId: a.id } }), "Checked out.")}>Check out</Button>}</span></li>)}</ul>}
            </Card>
          )}
          {canManage && (
            <Card title="Register shelter">
              <form className="grid gap-2 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); act(() => api("/api/shelters", { method: "POST", json: { ...nf, lat: Number(nf.lat), lng: Number(nf.lng), capacity: Number(nf.capacity) } }), "Shelter registered."); }}>
                <Field label="Name"><input className={inputCls} value={nf.name} onChange={(e) => setNf({ ...nf, name: e.target.value })} required /></Field>
                <Field label="Address"><input className={inputCls} value={nf.address} onChange={(e) => setNf({ ...nf, address: e.target.value })} required /></Field>
                <Field label="Lat"><input className={inputCls} value={nf.lat} onChange={(e) => setNf({ ...nf, lat: e.target.value })} /></Field>
                <Field label="Lng"><input className={inputCls} value={nf.lng} onChange={(e) => setNf({ ...nf, lng: e.target.value })} /></Field>
                <Field label="Capacity"><input className={inputCls} type="number" min={1} value={nf.capacity} onChange={(e) => setNf({ ...nf, capacity: e.target.value })} /></Field>
                <Field label="Facilities"><input className={inputCls} value={nf.facilities} onChange={(e) => setNf({ ...nf, facilities: e.target.value })} placeholder="kitchen,toilets" /></Field>
                <div className="flex flex-wrap gap-3 text-sm sm:col-span-2"><label className="flex items-center gap-1"><input type="checkbox" checked={nf.wheelchairAccessible} onChange={(e) => setNf({ ...nf, wheelchairAccessible: e.target.checked })} />Accessible</label><label className="flex items-center gap-1"><input type="checkbox" checked={nf.hasMedical} onChange={(e) => setNf({ ...nf, hasMedical: e.target.checked })} />Medical</label><label className="flex items-center gap-1"><input type="checkbox" checked={nf.acceptsPets} onChange={(e) => setNf({ ...nf, acceptsPets: e.target.checked })} />Pets</label></div>
                <div className="sm:col-span-2"><Button type="submit" size="sm">Register</Button></div>
              </form>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

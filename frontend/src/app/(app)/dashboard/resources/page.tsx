"use client";
import { useState } from "react";
import { api, fmtAgo, useApi } from "@/lib/api-client";
import { Alert, Badge, Button, Card, Empty, Field, Stat, Table, inputCls, statusTone, PageHeader } from "@/components/ui";

interface Res { id: number; name: string; category: string; unit: string; quantityTotal: number; quantityAvailable: number; reorderThreshold: number; warehouseName: string; coldChain: boolean; expiresAt: string | null; lat: number; lng: number }
interface Alloc { id: number; resourceName: string; unit: string; quantity: number; status: string; referenceCode: string | null; shelterName: string | null; createdAt: string; note: string | null }
interface Partner { id: number; fromName: string; toName: string; resourceCategory: string; quantity: number; reason: string; status: string; createdAt: string; toOrganisationId: number }
interface Org { id: number; name: string }

export default function ResourcesPage() {
  const { data: res, reload } = useApi<Res[]>("/api/resources");
  const { data: allocs, reload: reloadA } = useApi<Alloc[]>("/api/allocations");
  const { data: partners, reload: reloadP } = useApi<Partner[]>("/api/partner-requests");
  const { data: orgs } = useApi<Org[]>("/api/admin/organisations");
  const { data: me } = useApi<{ role: string; organisationId: number | null }>("/api/auth/me");
  const canManage = me && ["logistics_manager", "coordinator", "admin", "partner_officer"].includes(me.role);
  const [msg, setMsg] = useState<string | null>(null);
  const [nf, setNf] = useState({ name: "", category: "food", unit: "units", quantityTotal: "", warehouseName: "", lat: "6.69", lng: "80.39", coldChain: false });
  const [pf, setPf] = useState({ toOrganisationId: "", resourceCategory: "medicine", quantity: "", reason: "" });
  const [replenish, setReplenish] = useState<Record<number, string>>({});
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); setMsg(ok); reload(); reloadA(); reloadP(); } catch (e) { setMsg((e as Error).message); } };
  const low = res?.filter((r) => r.quantityAvailable <= r.reorderThreshold) ?? [];
  return (
    <div className="space-y-6">
      <PageHeader title="Resources & logistics" sub={<>Inventory, allocation ledger, shortage handling and cross-organisation requests.</>} />
      {res && <div className="grid grid-cols-2 gap-3 md:grid-cols-4 stagger"><Stat label="Inventory lines" value={res.length} /><Stat label="Below reorder threshold" value={low.length} tone={low.length ? "amber" : "green"} /><Stat label="Utilisation" value={`${Math.round(((res.reduce((a, r) => a + r.quantityTotal, 0) - res.reduce((a, r) => a + r.quantityAvailable, 0)) / Math.max(1, res.reduce((a, r) => a + r.quantityTotal, 0))) * 100)}%`} /><Stat label="Pending partner requests" value={partners?.filter((p) => p.status === "pending").length ?? 0} tone="blue" /></div>}
      {msg && <Alert tone="blue">{msg}</Alert>}
      <Card title="Inventory">
        {!res ? <p className="text-sm text-slate-500">Loading…</p> : (
          <Table head={["Resource", "Category", "Warehouse", "Available / total", "Stock level", "Flags", canManage ? "Replenish" : ""]}>
            {res.map((r) => { const pct = Math.round((r.quantityAvailable / Math.max(1, r.quantityTotal)) * 100); const lowS = r.quantityAvailable <= r.reorderThreshold; return (
              <tr key={r.id}><td className="px-2 py-2 font-medium">{r.name}</td><td className="px-2 py-2">{r.category}</td><td className="px-2 py-2 text-xs">{r.warehouseName}</td><td className="px-2 py-2 tabular-nums">{r.quantityAvailable} / {r.quantityTotal} {r.unit}</td><td className="px-2 py-2"><div className="h-2 w-28 overflow-hidden rounded bg-slate-100"><div className={`h-full ${lowS ? "bg-red-500" : pct < 50 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${pct}%` }} /></div></td><td className="px-2 py-2"><div className="flex gap-1">{lowS && <Badge tone="red">reorder</Badge>}{r.coldChain && <Badge tone="blue">cold chain</Badge>}{r.expiresAt && new Date(r.expiresAt).getTime() - Date.now() < 14 * 864e5 && <Badge tone="amber">expires {fmtAgo(r.expiresAt)}</Badge>}</div></td><td className="px-2 py-2">{canManage && <div className="flex gap-1"><input className={`${inputCls} w-20`} type="number" min={1} value={replenish[r.id] ?? ""} onChange={(e) => setReplenish({ ...replenish, [r.id]: e.target.value })} /><Button size="sm" variant="secondary" disabled={!replenish[r.id]} onClick={() => act(() => api(`/api/resources/${r.id}`, { method: "PATCH", json: { replenish: Number(replenish[r.id]) } }), `Replenished ${r.name}.`)}>+</Button></div>}</td></tr>
            ); })}
          </Table>
        )}
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Allocation & dispatch ledger">
          {!allocs ? <p className="text-sm text-slate-500">Loading…</p> : allocs.length === 0 ? <Empty>No allocations yet. Allocate from a request's matching panel.</Empty> : (
            <ul className="space-y-2">{allocs.map((a) => (<li key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-2 text-sm"><div><p className="font-medium">{a.quantity} {a.unit} {a.resourceName}</p><p className="text-xs text-slate-500">{a.referenceCode ? `for ${a.referenceCode}` : a.shelterName ? `to ${a.shelterName}` : ""} · {fmtAgo(a.createdAt)} {a.note ? `· ${a.note}` : ""}</p></div><div className="flex items-center gap-1"><Badge tone={statusTone(a.status)}>{a.status}</Badge>{canManage && a.status === "allocated" && <Button size="sm" variant="secondary" onClick={() => act(() => api(`/api/allocations/${a.id}`, { method: "PATCH", json: { status: "dispatched" } }), "Dispatched.")}>Dispatch</Button>}{canManage && a.status === "dispatched" && <Button size="sm" variant="success" onClick={() => act(() => api(`/api/allocations/${a.id}`, { method: "PATCH", json: { status: "delivered" } }), "Delivered.")}>Delivered</Button>}{canManage && ["allocated", "dispatched"].includes(a.status) && <Button size="sm" variant="ghost" onClick={() => act(() => api(`/api/allocations/${a.id}`, { method: "PATCH", json: { status: "cancelled" } }), "Cancelled; stock returned.")}>Cancel</Button>}</div></li>))}</ul>
          )}
        </Card>
        <Card title="Cross-organisation assistance requests">
          {canManage && (
            <form className="mb-4 grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); act(() => api("/api/partner-requests", { method: "POST", json: { ...pf, toOrganisationId: Number(pf.toOrganisationId), quantity: Number(pf.quantity) } }), "Partner request sent; partner officers notified."); }}>
              <Field label="Partner organisation"><select className={inputCls} value={pf.toOrganisationId} onChange={(e) => setPf({ ...pf, toOrganisationId: e.target.value })} required><option value="">—</option>{orgs?.filter((o) => o.id !== me?.organisationId).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></Field>
              <Field label="Category"><select className={inputCls} value={pf.resourceCategory} onChange={(e) => setPf({ ...pf, resourceCategory: e.target.value })}>{["food", "water", "medicine", "vehicle", "equipment", "personnel"].map((c) => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Quantity"><input className={inputCls} type="number" min={1} value={pf.quantity} onChange={(e) => setPf({ ...pf, quantity: e.target.value })} required /></Field>
              <Field label="Reason"><input className={inputCls} value={pf.reason} onChange={(e) => setPf({ ...pf, reason: e.target.value })} required minLength={5} /></Field>
              <div className="sm:col-span-2"><Button type="submit" size="sm">Request from partner</Button></div>
            </form>
          )}
          {!partners ? null : partners.length === 0 ? <Empty>No partner requests.</Empty> : <ul className="space-y-2">{partners.map((p) => <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-2 text-sm"><div><p className="font-medium">{p.quantity} {p.resourceCategory}: {p.fromName} → {p.toName}</p><p className="text-xs text-slate-500">{p.reason} · {fmtAgo(p.createdAt)}</p></div><div className="flex items-center gap-1"><Badge tone={statusTone(p.status)}>{p.status}</Badge>{p.status === "pending" && canManage && (me?.role === "admin" || me?.organisationId === p.toOrganisationId) && <><Button size="sm" variant="success" onClick={() => act(() => api(`/api/partner-requests/${p.id}`, { method: "PATCH", json: { status: "accepted" } }), "Accepted.")}>Accept</Button><Button size="sm" variant="ghost" onClick={() => act(() => api(`/api/partner-requests/${p.id}`, { method: "PATCH", json: { status: "declined" } }), "Declined.")}>Decline</Button></>}</div></li>)}</ul>}
        </Card>
      </div>
      {canManage && (
        <Card title="Add inventory line">
          <form className="grid gap-3 md:grid-cols-4" onSubmit={(e) => { e.preventDefault(); act(() => api("/api/resources", { method: "POST", json: { ...nf, quantityTotal: Number(nf.quantityTotal), lat: Number(nf.lat), lng: Number(nf.lng) } }), "Resource added."); }}>
            <Field label="Name"><input className={inputCls} value={nf.name} onChange={(e) => setNf({ ...nf, name: e.target.value })} required /></Field>
            <Field label="Category"><select className={inputCls} value={nf.category} onChange={(e) => setNf({ ...nf, category: e.target.value })}>{["food", "water", "medicine", "vehicle", "equipment", "personnel"].map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Unit"><input className={inputCls} value={nf.unit} onChange={(e) => setNf({ ...nf, unit: e.target.value })} /></Field>
            <Field label="Quantity"><input className={inputCls} type="number" min={0} value={nf.quantityTotal} onChange={(e) => setNf({ ...nf, quantityTotal: e.target.value })} required /></Field>
            <Field label="Warehouse"><input className={inputCls} value={nf.warehouseName} onChange={(e) => setNf({ ...nf, warehouseName: e.target.value })} required /></Field>
            <Field label="Lat"><input className={inputCls} value={nf.lat} onChange={(e) => setNf({ ...nf, lat: e.target.value })} /></Field>
            <Field label="Lng"><input className={inputCls} value={nf.lng} onChange={(e) => setNf({ ...nf, lng: e.target.value })} /></Field>
            <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={nf.coldChain} onChange={(e) => setNf({ ...nf, coldChain: e.target.checked })} /> Cold chain</label>
            <div className="md:col-span-4"><Button type="submit" size="sm">Add resource</Button></div>
          </form>
        </Card>
      )}
    </div>
  );
}

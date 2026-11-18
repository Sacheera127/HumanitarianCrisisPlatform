"use client";
import { useState } from "react";
import { api, fmtAgo, fmtDate, useApi } from "@/lib/api-client";
import { normalizeRole } from "@/lib/auth";
import { Alert, Badge, Button, Card, Empty, Field, Stat, Table, inputCls, statusTone, PageHeader } from "@/components/ui";

interface U { id: number; email: string; fullName: string; role: string; friendlyRole?: string; roles?: string[]; isActive: boolean; organisationName: string | null; organisationId: number | null; createdAt: string }
interface Org { id: number; name: string; type: string; country: string }
interface AuditRow { id: number; action: string; entityType: string; entityId: number | null; actorName: string; actorRole: string | null; createdAt: string; details: Record<string, unknown> | null; ipAddress: string | null }
interface Jobs { stats: Record<string, number>; recent: { id: number; type: string; status: string; attempts: number; lastError: string | null; createdAt: string; dedupeKey: string }[] }
interface Integ { summary: { service: string; total: number; failures: number; fallbacks: number; avgMs: number }[]; recent: { id: number; service: string; operation: string; success: boolean; usedFallback: boolean; durationMs: number; error: string | null; createdAt: string }[]; breakers: Record<string, { failures: number; open: boolean }>; channels: Record<string, string>; ai: string; mapping: string }
interface Crisis { id: number; name: string; type: string; severity: number; status: string; region: string; country: string }
const ROLES = ["citizen", "coordinator", "case_manager", "logistics_manager", "shelter_admin", "volunteer_coordinator", "volunteer", "donor", "partner_officer", "admin"];

export default function AdminPage() {
  const { data: users, reload } = useApi<U[]>("/api/admin/users");
  const { data: orgs, reload: reloadO } = useApi<Org[]>("/api/admin/organisations");
  const { data: audit, reload: reloadA } = useApi<AuditRow[]>("/api/audit");
  const { data: jobs, reload: reloadJ } = useApi<Jobs>("/api/jobs");
  const { data: integ } = useApi<Integ>("/api/integrations");
  const { data: crises, reload: reloadC } = useApi<Crisis[]>("/api/crises");
  const { data: me } = useApi<{ role: string }>("/api/auth/me");
  const isAdmin = normalizeRole(me?.role) === "admin";
  const [msg, setMsg] = useState<string | null>(null);
  const [tab, setTab] = useState<"users" | "crises" | "audit" | "system">("users");
  const [nf, setNf] = useState({ email: "", fullName: "", password: "", role: "coordinator", organisationId: "" });
  const [cf, setCf] = useState({ name: "", type: "flood", severity: "3", country: "Sri Lanka", region: "", centerLat: "6.9", centerLng: "80.0", radiusKm: "25", description: "" });
  const [af, setAf] = useState({ title: "", body: "", severity: "warning" });
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); setMsg(ok); reload(); reloadO(); reloadA(); reloadJ(); reloadC(); } catch (e) { setMsg((e as Error).message); } };
  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader title="Administration" sub={<>Users & RBAC, organisations, crisis events, emergency announcements, audit log, async jobs and integration health.</>} />
      <div className="flex gap-1.5">{(["users", "crises", "audit", "system"] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-full px-3.5 py-1 text-xs font-bold transition capitalize cursor-pointer ${tab === t ? "bg-[#005288] text-white shadow-2xs" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{t}</button>)}</div>
      {msg && <Alert tone="blue">{msg}</Alert>}
      {tab === "users" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2"><Card title="Users & roles">{!users ? null : <Table head={["User", "Role", "Organisation", "Status", "Joined", ""]}>{users.map((u) => <tr key={u.id}><td className="px-2 py-2"><p className="font-medium">{u.fullName}</p><p className="text-xs text-slate-500">{u.email}</p></td><td className="px-2 py-2">{isAdmin ? <select className={`${inputCls} w-44 font-medium`} value={normalizeRole(u.role)} onChange={(e) => act(() => api(`/api/admin/users/${u.id}`, { method: "PATCH", json: { role: e.target.value } }), `Role updated for ${u.fullName} to ${e.target.value}.`)}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</select> : <Badge>{u.role}</Badge>}</td><td className="px-2 py-2 text-xs">{u.organisationName ?? "—"}</td><td className="px-2 py-2"><Badge tone={u.isActive ? "green" : "red"}>{u.isActive ? "active" : "disabled"}</Badge></td><td className="px-2 py-2 text-xs">{fmtAgo(u.createdAt)}</td><td className="px-2 py-2">{isAdmin && <Button size="sm" variant={u.isActive ? "ghost" : "secondary"} onClick={() => act(() => api(`/api/admin/users/${u.id}`, { method: "PATCH", json: { isActive: !u.isActive } }), u.isActive ? "User disabled." : "User enabled.")}>{u.isActive ? "Disable" : "Enable"}</Button>}</td></tr>)}</Table>}</Card></div>
          <div className="space-y-6">
            {isAdmin && <Card title="Create staff account"><form className="space-y-2" onSubmit={(e) => { e.preventDefault(); act(() => api("/api/admin/users", { method: "POST", json: { ...nf, organisationId: nf.organisationId ? Number(nf.organisationId) : undefined } }), "Staff account created."); }}><Field label="Full name"><input className={inputCls} value={nf.fullName} onChange={(e) => setNf({ ...nf, fullName: e.target.value })} required /></Field><Field label="Email"><input className={inputCls} type="email" value={nf.email} onChange={(e) => setNf({ ...nf, email: e.target.value })} required /></Field><Field label="Temporary password"><input className={inputCls} value={nf.password} onChange={(e) => setNf({ ...nf, password: e.target.value })} required minLength={8} /></Field><Field label="Role"><select className={inputCls} value={nf.role} onChange={(e) => setNf({ ...nf, role: e.target.value })}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></Field><Field label="Organisation"><select className={inputCls} value={nf.organisationId} onChange={(e) => setNf({ ...nf, organisationId: e.target.value })}><option value="">—</option>{orgs?.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></Field><Button type="submit" size="sm">Create</Button></form></Card>}
            <Card title="Organisations"><ul className="space-y-1 text-sm">{orgs?.map((o) => <li key={o.id} className="flex justify-between"><span>{o.name}</span><Badge>{o.type}</Badge></li>)}</ul></Card>
          </div>
        </div>
      )}
      {tab === "crises" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Crisis events">{crises?.map((c) => <div key={c.id} className="mb-2 flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm"><div><p className="font-medium">{c.name}</p><p className="text-xs text-slate-500">{c.type} · severity {c.severity} · {c.region}, {c.country}</p></div><div className="flex items-center gap-1"><Badge tone={statusTone(c.status)}>{c.status}</Badge>{["active", "monitoring", "closed"].filter((s) => s !== c.status).map((s) => <Button key={s} size="sm" variant="ghost" onClick={() => act(() => api("/api/crises", { method: "PATCH", json: { id: c.id, status: s } }), `Crisis set to ${s}.`)}>{s}</Button>)}</div></div>)}
            <form className="mt-3 grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); act(() => api("/api/crises", { method: "POST", json: { ...cf, severity: Number(cf.severity), centerLat: Number(cf.centerLat), centerLng: Number(cf.centerLng), radiusKm: Number(cf.radiusKm) } }), "Crisis event created."); }}>
              <Field label="Name"><input className={inputCls} value={cf.name} onChange={(e) => setCf({ ...cf, name: e.target.value })} required /></Field><Field label="Type"><select className={inputCls} value={cf.type} onChange={(e) => setCf({ ...cf, type: e.target.value })}>{["flood", "earthquake", "landslide", "storm", "outbreak", "displacement", "other"].map((t) => <option key={t}>{t}</option>)}</select></Field><Field label="Severity 1-5"><input className={inputCls} type="number" min={1} max={5} value={cf.severity} onChange={(e) => setCf({ ...cf, severity: e.target.value })} /></Field><Field label="Region"><input className={inputCls} value={cf.region} onChange={(e) => setCf({ ...cf, region: e.target.value })} required /></Field><Field label="Centre lat"><input className={inputCls} value={cf.centerLat} onChange={(e) => setCf({ ...cf, centerLat: e.target.value })} /></Field><Field label="Centre lng"><input className={inputCls} value={cf.centerLng} onChange={(e) => setCf({ ...cf, centerLng: e.target.value })} /></Field><Field label="Radius km"><input className={inputCls} value={cf.radiusKm} onChange={(e) => setCf({ ...cf, radiusKm: e.target.value })} /></Field><Field label="Country"><input className={inputCls} value={cf.country} onChange={(e) => setCf({ ...cf, country: e.target.value })} /></Field><div className="sm:col-span-2"><Button type="submit" size="sm">Create crisis</Button></div>
            </form>
          </Card>
          <Card title="Publish emergency announcement"><p className="mb-2 text-xs text-slate-500">Broadcast to all registered citizens via in-app/email (and SMS for danger). Deduplicated per alert and user.</p><form className="space-y-2" onSubmit={(e) => { e.preventDefault(); act(() => api("/api/alerts", { method: "POST", json: { ...af, crisisId: crises?.[0]?.id } }), "Alert published and broadcast queued."); setAf({ title: "", body: "", severity: "warning" }); }}><Field label="Title"><input className={inputCls} value={af.title} onChange={(e) => setAf({ ...af, title: e.target.value })} required /></Field><Field label="Message"><textarea className={inputCls} rows={3} value={af.body} onChange={(e) => setAf({ ...af, body: e.target.value })} required /></Field><Field label="Severity"><select className={inputCls} value={af.severity} onChange={(e) => setAf({ ...af, severity: e.target.value })}><option>info</option><option>warning</option><option>danger</option></select></Field><Button type="submit" size="sm" variant="danger">Publish</Button></form></Card>
        </div>
      )}
      {tab === "audit" && (
        <Card title="Audit log (latest 300)">{!audit ? null : audit.length === 0 ? <Empty>No audit events.</Empty> : <Table head={["When", "Actor", "Action", "Entity", "Details", "IP"]}>{audit.map((a) => <tr key={a.id}><td className="px-2 py-1 text-xs">{fmtDate(a.createdAt)}</td><td className="px-2 py-1 text-xs">{a.actorName} <span className="text-slate-400">({a.actorRole})</span></td><td className="px-2 py-1"><Badge tone={a.action.includes("fail") ? "red" : "slate"}>{a.action}</Badge></td><td className="px-2 py-1 text-xs">{a.entityType}#{a.entityId ?? "—"}</td><td className="max-w-md truncate px-2 py-1 font-mono text-[11px] text-slate-500" title={JSON.stringify(a.details)}>{a.details ? JSON.stringify(a.details) : ""}</td><td className="px-2 py-1 text-xs">{a.ipAddress ?? ""}</td></tr>)}</Table>}</Card>
      )}
      {tab === "system" && (
        <div className="space-y-6">
          {jobs && <div className="grid grid-cols-2 gap-3 md:grid-cols-5">{Object.entries(jobs.stats).map(([k, v]) => <Stat key={k} label={`Jobs ${k}`} value={v} tone={k === "dead" && v ? "red" : k === "pending" && v ? "amber" : "slate"} />)}</div>}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Async job outbox" actions={<Button size="sm" variant="secondary" onClick={() => act(() => api("/api/jobs/process", { method: "POST" }), "Worker tick executed.")}>Run worker now</Button>}>{jobs && <Table head={["Id", "Type", "Status", "Attempts", "Dedupe key", "Error"]}>{jobs.recent.map((j) => <tr key={j.id}><td className="px-2 py-1 text-xs">{j.id}</td><td className="px-2 py-1 text-xs">{j.type}</td><td className="px-2 py-1"><Badge tone={statusTone(j.status)}>{j.status}</Badge></td><td className="px-2 py-1 text-xs">{j.attempts}</td><td className="px-2 py-1 font-mono text-[11px]">{j.dedupeKey}</td><td className="max-w-xs truncate px-2 py-1 text-xs text-red-600">{j.lastError}</td></tr>)}</Table>}</Card>
            <Card title="External integrations">{integ && (<><ul className="mb-3 space-y-1 text-sm"><li>AI provider: <code>{integ.ai}</code></li><li>Mapping: <code>{integ.mapping}</code></li><li>Email: <code>{integ.channels.email}</code> · SMS: <code>{integ.channels.sms}</code> · Push: <code>{integ.channels.push}</code></li><li>Circuit breakers: {Object.keys(integ.breakers).length === 0 ? <Badge tone="green">none tripped</Badge> : Object.entries(integ.breakers).map(([k, v]) => <Badge key={k} tone={v.open ? "red" : "green"}>{k} {v.open ? "OPEN" : "closed"}</Badge>)}</li></ul><Table head={["Service", "Calls", "Failures", "Fallbacks", "Avg ms"]}>{integ.summary.map((s) => <tr key={s.service}><td className="px-2 py-1">{s.service}</td><td className="px-2 py-1">{s.total}</td><td className="px-2 py-1">{s.failures}</td><td className="px-2 py-1">{s.fallbacks}</td><td className="px-2 py-1">{s.avgMs}</td></tr>)}</Table><p className="mt-3 text-xs font-medium">Recent calls</p><ul className="mt-1 max-h-48 space-y-0.5 overflow-y-auto text-[11px] text-slate-600">{integ.recent.map((r) => <li key={r.id}>{fmtAgo(r.createdAt)} · {r.service}/{r.operation} · {r.success ? "ok" : "FAIL"}{r.usedFallback ? " (fallback)" : ""} · {r.durationMs}ms {r.error ? `· ${r.error}` : ""}</li>)}</ul></>)}</Card>
          </div>
        </div>
      )}
    </div>
  );
}

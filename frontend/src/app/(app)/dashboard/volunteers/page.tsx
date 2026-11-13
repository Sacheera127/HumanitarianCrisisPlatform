"use client";
import { useState } from "react";
import { api, fmtAgo, useApi } from "@/lib/api-client";
import { Alert, Badge, Button, Card, Confidence, Empty, Factors, Field, Stat, Table, inputCls, statusTone, PageHeader } from "@/components/ui";

interface Vol { id: number; name: string; email: string; skills: string; languages: string; availability: string; maxTravelKm: number; verified: boolean; completedTasks: number }
interface Task { id: number; title: string; description: string; requiredSkills: string; status: string; volunteerId: number | null; volunteerName: string | null; createdAt: string; requestId: number | null; lat: number; lng: number }
interface Match { recommendationId: number; value: { best: M | null; alternatives: M[] }; confidence: number; rationale: string }
interface M { volunteerId: number; name: string; skills: string; distanceKm: number; inRange: boolean; skillFit: number; score: number; factors: { name: string; weight: number; contribution: number; note?: string }[] }

export default function VolunteersPage() {
  const { data: vols, reload } = useApi<Vol[]>("/api/volunteers");
  const { data: tasks, reload: reloadT } = useApi<Task[]>("/api/volunteers/tasks");
  const { data: me } = useApi<{ role: string }>("/api/auth/me");
  const canManage = me && ["volunteer_coordinator", "coordinator", "admin"].includes(me.role);
  const [msg, setMsg] = useState<string | null>(null);
  const [match, setMatch] = useState<{ taskId: number; m: Match } | null>(null);
  const [nf, setNf] = useState({ title: "", description: "", requiredSkills: "logistics", lat: "6.68", lng: "80.4", requestId: "" });
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); setMsg(ok); reload(); reloadT(); } catch (e) { setMsg((e as Error).message); } };
  return (
    <div className="space-y-6">
      <PageHeader title="Volunteer management" sub={<>Verification, availability, AI-assisted task matching and completion tracking.</>} />
      {vols && <div className="grid grid-cols-2 gap-3 md:grid-cols-4 stagger"><Stat label="Volunteers" value={vols.length} /><Stat label="Verified" value={vols.filter((v) => v.verified).length} tone="green" /><Stat label="Available now" value={vols.filter((v) => v.verified && v.availability === "available").length} tone="blue" /><Stat label="Open tasks" value={tasks?.filter((t) => t.status === "open").length ?? 0} tone="amber" /></div>}
      {msg && <Alert tone="blue">{msg}</Alert>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Tasks">
          {!tasks ? null : tasks.length === 0 ? <Empty>No tasks.</Empty> : <ul className="space-y-2">{tasks.map((t) => (
            <li key={t.id} className="rounded-lg border border-slate-200 p-3 text-sm">
              <div className="flex items-start justify-between gap-2"><div><p className="font-medium">{t.title}</p><p className="text-xs text-slate-500">{t.description}</p><p className="mt-1 text-xs">skills: <span className="font-mono">{t.requiredSkills || "any"}</span> · {t.volunteerName ? `→ ${t.volunteerName}` : "unassigned"} · {fmtAgo(t.createdAt)}</p></div><Badge tone={statusTone(t.status)}>{t.status}</Badge></div>
              {canManage && ["open", "offered"].includes(t.status) && <div className="mt-2 flex gap-1"><Button size="sm" variant="secondary" onClick={async () => { try { setMatch({ taskId: t.id, m: await api<Match>("/api/ai/volunteer-match", { method: "POST", json: { taskId: t.id } }) }); } catch (e) { setMsg((e as Error).message); } }}>AI match</Button><Button size="sm" variant="ghost" onClick={() => act(() => api(`/api/volunteers/tasks/${t.id}/status`, { method: "POST", json: { status: "cancelled" } }), "Task cancelled.")}>Cancel</Button></div>}
              {match?.taskId === t.id && (
                <div className="mt-3 rounded-lg bg-violet-50 p-3">
                  <div className="flex items-center justify-between"><p className="text-xs font-semibold text-violet-900">AI recommendation #{match.m.recommendationId}</p><Confidence value={match.m.confidence} /></div>
                  <p className="text-xs text-violet-900">{match.m.rationale}</p>
                  {[match.m.value.best, ...match.m.value.alternatives].filter(Boolean).map((m, i) => m && (
                    <div key={m.volunteerId} className={`mt-2 rounded border bg-white p-2 ${i === 0 ? "border-violet-400" : "border-slate-200"}`}>
                      <div className="flex items-center justify-between"><p className="text-sm font-medium">{m.name} <span className="text-xs text-slate-500">{m.skills}</span></p><Badge tone={m.inRange ? "green" : "amber"}>score {m.score}</Badge></div>
                      <Factors factors={m.factors} />
                      <Button size="sm" className="mt-2" onClick={() => act(() => api(`/api/volunteers/tasks/${t.id}/assign`, { method: "POST", json: { volunteerId: m.volunteerId, aiRecommendationId: match.m.recommendationId, note: i === 0 ? "Accepted AI top match" : "Chose alternative over AI top match" } }), `Task offered to ${m.name}; AI decision recorded as ${i === 0 ? "approved" : "modified"}.`)}>{i === 0 ? "Approve & offer" : "Override: offer instead"}</Button>
                    </div>
                  ))}
                  {!match.m.value.best && <p className="text-xs">No eligible volunteers.</p>}
                </div>
              )}
            </li>
          ))}</ul>}
          {canManage && (
            <form className="mt-4 grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); act(() => api("/api/volunteers/tasks", { method: "POST", json: { ...nf, lat: Number(nf.lat), lng: Number(nf.lng), requestId: nf.requestId ? Number(nf.requestId) : undefined } }), "Task created."); }}>
              <Field label="Title"><input className={inputCls} value={nf.title} onChange={(e) => setNf({ ...nf, title: e.target.value })} required /></Field>
              <Field label="Required skills"><input className={inputCls} value={nf.requiredSkills} onChange={(e) => setNf({ ...nf, requiredSkills: e.target.value })} placeholder="medical,driving" /></Field>
              <div className="sm:col-span-2"><Field label="Description"><input className={inputCls} value={nf.description} onChange={(e) => setNf({ ...nf, description: e.target.value })} required /></Field></div>
              <Field label="Lat"><input className={inputCls} value={nf.lat} onChange={(e) => setNf({ ...nf, lat: e.target.value })} /></Field>
              <Field label="Lng"><input className={inputCls} value={nf.lng} onChange={(e) => setNf({ ...nf, lng: e.target.value })} /></Field>
              <Field label="Linked request id (optional)"><input className={inputCls} value={nf.requestId} onChange={(e) => setNf({ ...nf, requestId: e.target.value })} /></Field>
              <div className="flex items-end"><Button type="submit" size="sm">Create task</Button></div>
            </form>
          )}
        </Card>
        <Card title="Volunteer roster">
          {!vols ? null : <Table head={["Volunteer", "Skills", "Availability", "Range", "Done", "Verified"]}>{vols.map((v) => <tr key={v.id}><td className="px-2 py-2"><p className="font-medium">{v.name}</p><p className="text-xs text-slate-500">{v.email} · {v.languages}</p></td><td className="px-2 py-2 font-mono text-xs">{v.skills}</td><td className="px-2 py-2"><Badge tone={statusTone(v.availability)}>{v.availability}</Badge></td><td className="px-2 py-2 text-xs">{v.maxTravelKm} km</td><td className="px-2 py-2 tabular-nums">{v.completedTasks}</td><td className="px-2 py-2">{v.verified ? <Badge tone="green">verified</Badge> : canManage ? <Button size="sm" variant="secondary" onClick={() => act(() => api(`/api/volunteers/${v.id}/verify`, { method: "POST", json: { verified: true } }), `${v.name} verified.`)}>Verify</Button> : <Badge tone="amber">pending</Badge>}</td></tr>)}</Table>}
        </Card>
      </div>
    </div>
  );
}

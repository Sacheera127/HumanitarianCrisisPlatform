"use client";
import { useEffect, useState } from "react";
import { api, fmtAgo, useApi } from "@/lib/api-client";
import { Alert, Badge, Button, Card, Empty, Field, inputCls, statusTone, PageHeader } from "@/components/ui";

interface Profile { id: number; skills: string; languages: string; availability: string; maxTravelKm: number; verified: boolean; lat: number | null; lng: number | null; completedTasks: number }
interface Task { id: number; title: string; description: string; requiredSkills: string; status: string; createdAt: string }

export default function VolunteerHub() {
  const { data, reload } = useApi<{ profile: Profile | null; tasks: Task[] }>("/api/volunteers/profile");
  const [f, setF] = useState({ skills: "", languages: "en", availability: "available", maxTravelKm: "30", lat: "", lng: "" });
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { if (data?.profile) setF({ skills: data.profile.skills, languages: data.profile.languages, availability: data.profile.availability, maxTravelKm: String(data.profile.maxTravelKm), lat: data.profile.lat?.toString() ?? "", lng: data.profile.lng?.toString() ?? "" }); }, [data]);
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); setMsg(ok); reload(); } catch (e) { setMsg((e as Error).message); } };
  return (
    <div className="space-y-6">
      <PageHeader title="Volunteer hub" sub={<>Keep your skills and availability current so the coordinator can match you to tasks.</>} />
      {msg && <Alert tone="blue">{msg}</Alert>}
      {data && (<div className="flex gap-2">{data.profile?.verified ? <Badge tone="green">verified volunteer</Badge> : <Badge tone="amber">pending verification by coordinator</Badge>}<Badge>{data.profile?.completedTasks ?? 0} tasks completed</Badge></div>)}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="My profile & availability">
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); act(() => api("/api/volunteers/profile", { method: "PUT", json: { ...f, maxTravelKm: Number(f.maxTravelKm), lat: f.lat ? Number(f.lat) : undefined, lng: f.lng ? Number(f.lng) : undefined } }), "Profile saved."); }}>
            <Field label="Skills" hint="medical, driving, logistics, translation, search_rescue, counselling"><input className={inputCls} value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} /></Field>
            <Field label="Languages"><input className={inputCls} value={f.languages} onChange={(e) => setF({ ...f, languages: e.target.value })} /></Field>
            <Field label="Availability"><select className={inputCls} value={f.availability} onChange={(e) => setF({ ...f, availability: e.target.value })}><option value="available">Available</option><option value="busy">Busy</option><option value="unavailable">Unavailable</option></select></Field>
            <div className="grid grid-cols-3 gap-2"><Field label="Max travel km"><input className={inputCls} type="number" value={f.maxTravelKm} onChange={(e) => setF({ ...f, maxTravelKm: e.target.value })} /></Field><Field label="Base lat"><input className={inputCls} value={f.lat} onChange={(e) => setF({ ...f, lat: e.target.value })} /></Field><Field label="Base lng"><input className={inputCls} value={f.lng} onChange={(e) => setF({ ...f, lng: e.target.value })} /></Field></div>
            <Button type="button" variant="secondary" size="sm" onClick={() => navigator.geolocation?.getCurrentPosition((p) => setF({ ...f, lat: p.coords.latitude.toFixed(5), lng: p.coords.longitude.toFixed(5) }))}>📍 Use device location</Button>
            <div><Button type="submit">Save profile</Button></div>
          </form>
        </Card>
        <Card title="My tasks">
          {!data ? null : data.tasks.length === 0 ? <Empty>No tasks offered yet. Keep your availability updated.</Empty> : <ul className="space-y-2">{data.tasks.map((t) => (<li key={t.id} className="rounded-lg border border-slate-200 p-3 text-sm"><div className="flex items-start justify-between"><div><p className="font-medium">{t.title}</p><p className="text-xs text-slate-600">{t.description}</p><p className="text-xs text-slate-400">{t.requiredSkills} · {fmtAgo(t.createdAt)}</p></div><Badge tone={statusTone(t.status)}>{t.status}</Badge></div><div className="mt-2 flex gap-1">{t.status === "offered" && <><Button size="sm" variant="success" onClick={() => act(() => api(`/api/volunteers/tasks/${t.id}/status`, { method: "POST", json: { status: "accepted" } }), "Task accepted.")}>Accept</Button><Button size="sm" variant="ghost" onClick={() => act(() => api(`/api/volunteers/tasks/${t.id}/status`, { method: "POST", json: { status: "open" } }), "Task declined.")}>Decline</Button></>}{t.status === "accepted" && <Button size="sm" onClick={() => act(() => api(`/api/volunteers/tasks/${t.id}/status`, { method: "POST", json: { status: "in_progress" } }), "Started.")}>Start</Button>}{["accepted", "in_progress"].includes(t.status) && <Button size="sm" variant="success" onClick={() => act(() => api(`/api/volunteers/tasks/${t.id}/status`, { method: "POST", json: { status: "completed" } }), "Completed — thank you!")}>Complete</Button>}</div></li>))}</ul>}
        </Card>
      </div>
    </div>
  );
}

"use client";
import { use, useState } from "react";
import Link from "next/link";
import { api, fmtDate, useApi } from "@/lib/api-client";
import { Alert, Badge, Button, Card, Field, inputCls, priorityLabel, priorityTone, statusTone } from "@/components/ui";

interface Detail { request: { id: number; referenceCode: string; title: string; description: string; category: string; status: string; priorityScore: number | null; locationText: string; peopleAffected: number; createdAt: string; dueAt: string | null; feedbackRating: number | null; feedbackComment: string | null; mergedIntoId: number | null }; timeline: { id: number; action: string; toStatus: string | null; note: string | null; createdAt: string; actorRole: string | null }[]; shelterAllocations: { id: number; shelterName: string; people: number; status: string }[]; resourceAllocations: { id: number; resourceName: string; quantity: number; unit: string; status: string }[] }

export default function CitizenRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error, reload } = useApi<Detail>(`/api/requests/${id}`);
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  if (error) return <Alert>{error}</Alert>;
  if (!data) return <p className="text-sm text-slate-500">Loading…</p>;
  const r = data.request;
  async function feedback(e: React.FormEvent) {
    e.preventDefault();
    try { await api(`/api/requests/${id}/feedback`, { method: "POST", json: { rating: Number(rating), comment } }); setMsg("Thank you for your feedback."); reload(); } catch (err) { setMsg((err as Error).message); }
  }
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/portal" className="text-sm text-slate-600">← My requests</Link>
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-xs text-slate-500">{r.referenceCode}</p><h1 className="text-xl font-semibold">{r.title}</h1><p className="mt-1 text-sm text-slate-600">{r.description}</p><p className="mt-2 text-sm text-slate-500">{r.category} · {r.peopleAffected} people · {r.locationText}</p></div>
          <div className="flex flex-col items-end gap-1"><Badge tone={statusTone(r.status)}>{r.status.replace("_", " ")}</Badge><Badge tone={priorityTone(r.priorityScore)}>priority {priorityLabel(r.priorityScore)}</Badge>{r.dueAt && <span className="text-xs text-slate-500">Target response by {fmtDate(r.dueAt)}</span>}</div>
        </div>
        {(data.shelterAllocations.length > 0 || data.resourceAllocations.length > 0) && (
          <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
            <p className="font-medium">Assistance arranged for you</p>
            <ul className="mt-1 list-disc pl-5">{data.shelterAllocations.map((a) => <li key={`s${a.id}`}>{a.people} place(s) at <strong>{a.shelterName}</strong> ({a.status})</li>)}{data.resourceAllocations.map((a) => <li key={`r${a.id}`}>{a.quantity} {a.unit} of {a.resourceName} ({a.status})</li>)}</ul>
          </div>
        )}
      </Card>
      <Card title="Status timeline">
        <ol className="space-y-3">{data.timeline.map((t) => (<li key={t.id} className="flex gap-3 text-sm"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-slate-400" /><div><p className="font-medium">{t.action.replace(/_/g, " ")}{t.toStatus ? ` → ${t.toStatus.replace("_", " ")}` : ""}</p>{t.note && <p className="text-slate-600">{t.note}</p>}<p className="text-xs text-slate-400">{fmtDate(t.createdAt)} · {t.actorRole ?? "system"}</p></div></li>))}</ol>
      </Card>
      {["fulfilled", "closed"].includes(r.status) && (
        <Card title="Your feedback">
          {r.feedbackRating ? <p className="text-sm">You rated this assistance {"★".repeat(r.feedbackRating)}{"☆".repeat(5 - r.feedbackRating)}{r.feedbackComment ? ` — "${r.feedbackComment}"` : ""}</p> : (
            <form onSubmit={feedback} className="space-y-3">
              <Field label="How was the assistance? (1–5)"><select className={inputCls} value={rating} onChange={(e) => setRating(e.target.value)}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} {"★".repeat(n)}</option>)}</select></Field>
              <Field label="Comment (optional)"><textarea className={inputCls} rows={3} value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
              {msg && <Alert tone="blue">{msg}</Alert>}
              <Button type="submit">Send feedback</Button>
            </form>
          )}
        </Card>
      )}
    </div>
  );
}

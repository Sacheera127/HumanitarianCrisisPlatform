"use client";
import { use, useState } from "react";
import Link from "next/link";
import CitizenShell from "@/components/citizen-shell";
import { api, fmtDate, useApi } from "@/lib/api-client";
import { Alert, Badge, Button, Card, Field, inputCls, priorityLabel, priorityTone, statusTone } from "@/components/ui";

interface Detail { request: { id: number; referenceCode: string; title: string; description: string; category: string; status: string; priorityScore: number | null; locationText: string; peopleAffected: number; createdAt: string; dueAt: string | null; feedbackRating: number | null; feedbackComment: string | null; mergedIntoId: number | null }; timeline: { id: number; action: string; toStatus: string | null; note: string | null; createdAt: string; actorRole: string | null }[]; shelterAllocations: { id: number; shelterName: string; people: number; status: string }[]; resourceAllocations: { id: number; resourceName: string; quantity: number; unit: string; status: string }[] }

export default function CitizenRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error, reload } = useApi<Detail>(`/api/requests/${id}`);
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  if (error) {
    return (
      <CitizenShell activeTab="inquiries" title="Inquiry Status">
        <div className="mx-auto max-w-4xl space-y-4">
          <Link href="/portal" className="text-xs font-bold text-[#ff8c42] hover:underline mb-4 inline-block">
            ← Back to Citizen Dashboard
          </Link>
          <Alert>{error}</Alert>
        </div>
      </CitizenShell>
    );
  }

  if (!data) {
    return (
      <CitizenShell activeTab="inquiries" title="Loading Request…">
        <div className="mx-auto max-w-4xl py-16 text-center text-slate-500 text-sm">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#ff8c42] border-t-transparent mx-auto mb-2"></div>
          Loading inquiry details…
        </div>
      </CitizenShell>
    );
  }

  const r = data.request;
  async function feedback(e: React.FormEvent) {
    e.preventDefault();
    try { await api(`/api/requests/${id}/feedback`, { method: "POST", json: { rating: Number(rating), comment } }); setMsg("Thank you for your feedback."); reload(); } catch (err) { setMsg((err as Error).message); }
  }

  return (
    <CitizenShell activeTab="inquiries" title={`Request ${r.referenceCode}`}>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link href="/portal" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ff8c42] hover:underline">
            <span>← Back to Citizen Dashboard</span>
          </Link>
          <Link href="/" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800">
            <span>Home</span>
          </Link>
        </div>
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-bold text-[#ff8c42] uppercase">{r.referenceCode}</p>
              <h1 className="text-xl font-bold text-slate-900 mt-1">{r.title}</h1>
              <p className="mt-1 text-sm text-slate-600">{r.description}</p>
              <p className="mt-2 text-xs text-slate-500">{r.category} · {r.peopleAffected} people · {r.locationText}</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Badge tone={statusTone(r.status)}>{r.status.replace("_", " ")}</Badge>
              <Badge tone={priorityTone(r.priorityScore)}>priority {priorityLabel(r.priorityScore)}</Badge>
              {r.dueAt && <span className="text-[11px] text-slate-500">Target response by {fmtDate(r.dueAt)}</span>}
            </div>
          </div>
          {(data.shelterAllocations.length > 0 || data.resourceAllocations.length > 0) && (
            <div className="mt-4 rounded-2xl bg-emerald-50 p-4 text-xs text-emerald-900 border border-emerald-200">
              <p className="font-bold text-sm">Assistance Arranged for You</p>
              <ul className="mt-1.5 list-disc pl-5 space-y-1">
                {data.shelterAllocations.map((a) => <li key={`s${a.id}`}>{a.people} place(s) at <strong>{a.shelterName}</strong> ({a.status})</li>)}
                {data.resourceAllocations.map((a) => <li key={`r${a.id}`}>{a.quantity} {a.unit} of {a.resourceName} ({a.status})</li>)}
              </ul>
            </div>
          )}
        </Card>
        <Card title="Status Timeline">
          <ol className="space-y-3">
            {data.timeline.map((t) => (
              <li key={t.id} className="flex gap-3 text-xs">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#ff8c42]" />
                <div>
                  <p className="font-bold text-slate-800">{t.action.replace(/_/g, " ")}{t.toStatus ? ` → ${t.toStatus.replace("_", " ")}` : ""}</p>
                  {t.note && <p className="text-slate-600 mt-0.5">{t.note}</p>}
                  <p className="text-[11px] text-slate-400 mt-0.5">{fmtDate(t.createdAt)} · {t.actorRole ?? "system"}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
        {["fulfilled", "closed"].includes(r.status) && (
          <Card title="Your Feedback">
            {r.feedbackRating ? (
              <p className="text-xs text-slate-700">You rated this assistance {"★".repeat(r.feedbackRating)}{"☆".repeat(5 - r.feedbackRating)}{r.feedbackComment ? ` — "${r.feedbackComment}"` : ""}</p>
            ) : (
              <form onSubmit={feedback} className="space-y-3 text-xs">
                <Field label="How was the assistance? (1–5)">
                  <select className={inputCls} value={rating} onChange={(e) => setRating(e.target.value)}>
                    {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} {"★".repeat(n)}</option>)}
                  </select>
                </Field>
                <Field label="Comment (optional)">
                  <textarea className={inputCls} rows={2} value={comment} onChange={(e) => setComment(e.target.value)} />
                </Field>
                {msg && <Alert tone="blue">{msg}</Alert>}
                <Button type="submit">Submit Feedback</Button>
              </form>
            )}
          </Card>
        )}
      </div>
    </CitizenShell>
  );
}

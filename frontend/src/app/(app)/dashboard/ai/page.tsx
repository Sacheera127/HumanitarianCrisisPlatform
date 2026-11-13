"use client";
import { useState } from "react";
import Link from "next/link";
import { api, fmtAgo, fmtDate, useApi } from "@/lib/api-client";
import { Alert, Badge, Button, Card, Confidence, Empty, Stat, Table, inputCls, statusTone, PageHeader } from "@/components/ui";

interface Rec { id: number; requestId: number | null; type: string; provider: string; recommendation: Record<string, unknown>; confidence: number; rationale: string; decision: string; decisionNote: string | null; finalValue: Record<string, unknown> | null; decidedAt: string | null; createdAt: string; referenceCode: string | null; title: string | null; requestStatus: string | null }
interface Metrics { ai: { total: number; pending: number; approved: number; modified: number; rejected: number; deferred: number; overrideRatePct: number; avgConfidencePct: number; provider: string } }
interface AuditRow { id: number; action: string; actorName: string; createdAt: string; details: Record<string, unknown> | null; entityId: number | null }

function summary(r: Rec) {
  const v = r.recommendation;
  switch (r.type) {
    case "priority": return `priority ${v.score} (${v.level})`;
    case "classification": return `category ${v.category}`;
    case "duplicate": return `${(v.candidates as unknown[]).length} potential duplicate(s)`;
    case "anomaly": return `risk ${v.riskScore}/100`;
    case "volunteer_match": return `volunteer ${(v.best as { name?: string } | null)?.name ?? "none"}`;
    case "summary": return `briefing (${v.language})`;
    default: return r.type;
  }
}

export default function AiGovernancePage() {
  const [view, setView] = useState("pending");
  const { data, reload } = useApi<Rec[]>(`/api/ai/recommendations?decision=${view}`);
  const { data: m, reload: reloadM } = useApi<Metrics>("/api/metrics");
  const { data: audit, reload: reloadA } = useApi<AuditRow[]>("/api/audit?ai=1");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const { data: me } = useApi<{ role: string }>("/api/auth/me");
  const canDecide = me && ["coordinator", "case_manager", "admin"].includes(me.role);

  async function decide(id: number, decision: string) {
    try { await api(`/api/ai/recommendations/${id}/decide`, { method: "POST", json: { decision, note } }); setMsg(`Recommendation #${id} ${decision}.`); reload(); reloadM(); reloadA(); } catch (e) { setMsg((e as Error).message); }
  }
  return (
    <div className="space-y-6">
      <PageHeader title="AI governance & human-in-the-loop review" sub={<>AI never acts autonomously on critical decisions. Every recommendation is approved, modified, rejected or deferred by an authorised person and recorded for post-incident review. Provider: <code>{m?.ai.provider}</code></>} />
      {m && <div className="grid grid-cols-2 gap-3 md:grid-cols-6 stagger"><Stat label="Pending review" value={m.ai.pending} tone="amber" icon="⏳" /><Stat label="Approved" value={m.ai.approved} tone="green" icon="✓" /><Stat label="Modified" value={m.ai.modified} tone="blue" icon="✎" /><Stat label="Rejected" value={m.ai.rejected} tone="red" icon="✕" /><Stat label="Override rate" value={`${m.ai.overrideRatePct}%`} sub="modified + rejected / decided" tone="purple" icon="⚖️" /><Stat label="Avg confidence" value={`${m.ai.avgConfidencePct}%`} icon="◎" /></div>}
      {msg && <Alert tone="blue">{msg}</Alert>}
      <Card accent="purple" title="Recommendation queue" actions={<div className="flex gap-1">{["pending", "deferred", "approved", "modified", "rejected", "all"].map((v) => <button key={v} onClick={() => setView(v)} className={`rounded-full px-3 py-1 text-xs ${view === v ? "bg-slate-900 text-white" : "bg-slate-100 hover:bg-slate-200"}`}>{v}</button>)}</div>}>
        {canDecide && <input className={`${inputCls} mb-3 max-w-md`} placeholder="Decision note applied to quick actions" value={note} onChange={(e) => setNote(e.target.value)} />}
        {!data ? <p className="text-sm text-slate-500">Loading…</p> : data.length === 0 ? <Empty>Nothing in this view.</Empty> : (
          <Table head={["Type", "Request", "AI suggestion", "Confidence", "Decision", "Created", ""]}>
            {data.map((r) => (
              <tr key={r.id}>
                <td className="px-2 py-2"><Badge tone="purple">{r.type.replace("_", " ")}</Badge></td>
                <td className="px-2 py-2">{r.requestId ? <Link href={`/dashboard/requests/${r.requestId}`} className="underline">{r.referenceCode}</Link> : "—"}<p className="max-w-xs truncate text-xs text-slate-500">{r.title}</p></td>
                <td className="px-2 py-2"><p className="text-sm">{summary(r)}</p><p className="max-w-sm truncate text-xs text-slate-500" title={r.rationale}>{r.rationale}</p></td>
                <td className="px-2 py-2"><Confidence value={r.confidence} /></td>
                <td className="px-2 py-2"><Badge tone={statusTone(r.decision)}>{r.decision}</Badge>{r.decidedAt && <p className="text-[11px] text-slate-400">{fmtDate(r.decidedAt)}</p>}</td>
                <td className="px-2 py-2 text-xs text-slate-500">{fmtAgo(r.createdAt)}</td>
                <td className="px-2 py-2">{canDecide && ["pending", "deferred"].includes(r.decision) && r.type !== "duplicate" && <div className="flex gap-1"><Button size="sm" variant="success" onClick={() => decide(r.id, "approved")}>Approve</Button><Button size="sm" variant="danger" onClick={() => decide(r.id, "rejected")}>Reject</Button>{r.decision === "pending" && <Button size="sm" variant="ghost" onClick={() => decide(r.id, "deferred")}>Defer</Button>}</div>}{r.type === "duplicate" && r.requestId && ["pending", "deferred"].includes(r.decision) && <Link href={`/dashboard/requests/${r.requestId}`} className="text-xs underline">Review in case</Link>}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      <Card accent="blue" title="AI decision audit trail (post-incident review)" subtitle="Immutable record: original recommendation, confidence, human action, responsible user and timestamp">
        {!audit ? <p className="text-sm text-slate-500">Loading…</p> : audit.length === 0 ? <Empty>No AI decisions recorded yet.</Empty> : (
          <Table head={["When", "Action", "By", "Recommendation", "Confidence", "Final value", "Note"]}>
            {audit.slice(0, 50).map((a) => { const d = a.details ?? {}; return (
              <tr key={a.id}><td className="px-2 py-2 text-xs">{fmtDate(a.createdAt)}</td><td className="px-2 py-2"><Badge tone={statusTone(a.action.split(".").pop() ?? "")}>{a.action}</Badge></td><td className="px-2 py-2 text-sm">{a.actorName}</td><td className="max-w-xs truncate px-2 py-2 text-xs" title={JSON.stringify(d.aiRecommendation)}>{String(d.type ?? "")}: {JSON.stringify(d.aiRecommendation ?? {}).slice(0, 80)}</td><td className="px-2 py-2 text-xs">{d.confidence != null ? `${Math.round(Number(d.confidence) * 100)}%` : "—"}</td><td className="max-w-xs truncate px-2 py-2 text-xs">{d.finalValue ? JSON.stringify(d.finalValue).slice(0, 60) : "—"}</td><td className="max-w-xs truncate px-2 py-2 text-xs">{String(d.note ?? "")}</td></tr>
            ); })}
          </Table>
        )}
      </Card>
    </div>
  );
}

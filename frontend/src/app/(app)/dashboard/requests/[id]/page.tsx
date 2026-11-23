"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { api, fmtAgo, fmtDate, useApi } from "@/lib/api-client";
import { Alert, Badge, Button, Card, Confidence, Factors, Field, inputCls, priorityLabel, priorityTone, statusTone } from "@/components/ui";
const CrisisMap = dynamic(() => import("@/components/map"), { ssr: false });

interface Rec { id: number; type: string; provider: string; recommendation: Record<string, unknown>; confidence: number; rationale: string; decision: string; decisionNote: string | null; finalValue: Record<string, unknown> | null; decidedAt: string | null; deciderName: string | null; createdAt: string }
interface Detail {
  request: { id: number; referenceCode: string; title: string; description: string; category: string; status: string; priorityScore: number | null; locationText: string; lat: number; lng: number; peopleAffected: number; selfReportedUrgency: number; createdAt: string; dueAt: string | null; escalated: boolean; suspicious: boolean; medicalEmergency: boolean; hasVulnerablePersons: boolean; evidenceUrl: string | null; language: string; assignedToId: number | null; assignedOrganisationId: number | null; mergedIntoId: number | null; feedbackRating: number | null; feedbackComment: string | null };
  requester: { fullName: string; phone?: string | null; email?: string; preferredLanguage?: string };
  assignee: { fullName: string } | null;
  recommendations: Rec[];
  timeline: { id: number; action: string; fromStatus: string | null; toStatus: string | null; note: string | null; createdAt: string; actorName: string | null; actorRole: string | null }[];
  resourceAllocations: { id: number; resourceName: string; quantity: number; unit: string; status: string }[];
  shelterAllocations: { id: number; shelterName: string; people: number; status: string }[];
}
interface Matches {
  resourceMatch: {
    value?: { best: ResMatch | null; alternatives: ResMatch[]; shortage: boolean; neededQty: number };
    best?: ResMatch | null;
    alternatives?: ResMatch[];
    shortage?: boolean;
    neededQty?: number;
    confidence: number;
    rationale: string;
  };
  shelterMatch: {
    value?: { best: ShMatch | null; alternatives: ShMatch[]; people?: number };
    best?: ShMatch | null;
    alternatives?: ShMatch[];
    people?: number;
    confidence: number;
    rationale: string;
  };
}
interface ResMatch { resourceId: number; name: string; warehouse: string; distanceKm: number; etaMinutes: number; available: number; unit: string; suggestedQuantity: number; canFulfil: boolean; score: number; factors: { name: string; weight: number; contribution: number; note?: string }[] }
interface ShMatch { shelterId: number; name: string; distanceKm: number; free: number; capacity: number; fits: boolean; accessOk: boolean; medOk: boolean; score: number; factors: { name: string; weight: number; contribution: number; note?: string }[] }

export default function RequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error, reload } = useApi<Detail>(`/api/requests/${id}`);
  const { data: me } = useApi<{ role: string; organisationId: number | null }>("/api/auth/me");
  const [matches, setMatches] = useState<Matches | null>(null);
  const [matchingLoading, setMatchingLoading] = useState(false);
  const [msg, setMsg] = useState<{ tone: "red" | "green" | "amber" | "blue"; text: string } | null>(null);
  const [note, setNote] = useState("");
  const [modScore, setModScore] = useState("");
  const [modCat, setModCat] = useState("");
  const [mergeTarget, setMergeTarget] = useState("");
  const [qty, setQty] = useState("");
  const [staff, setStaff] = useState<{ id: number; fullName: string; role: string }[]>([]);
  const [orgs, setOrgs] = useState<{ id: number; name: string }[]>([]);
  const [assignee, setAssignee] = useState("");
  const [org, setOrg] = useState("");
  const canDecide = me && ["coordinator", "case_manager", "admin"].includes(me.role);
  const canLogistics = me && ["logistics_manager", "coordinator", "admin", "partner_officer"].includes(me.role);
  const canShelter = me && ["shelter_admin", "coordinator", "admin"].includes(me.role);

  useEffect(() => {
    api<{ id: number; fullName: string; role: string }[]>("/api/admin/users").then((u) => setStaff(u.filter((x) => !["citizen", "donor", "volunteer"].includes(x.role)))).catch(() => {});
    api<{ id: number; name: string }[]>("/api/admin/organisations").then(setOrgs).catch(() => {});
  }, []);

  async function run(fn: () => Promise<unknown>, okText: string) {
    setMsg(null);
    try { await fn(); setMsg({ tone: "green", text: okText }); reload(); } catch (e) {
      const m = (e as Error).message;
      try { const parsed = JSON.parse(m); setMsg({ tone: "amber", text: parsed.message + (parsed.alternatives?.best ? ` AI alternative: ${parsed.alternatives.best.name} at ${parsed.alternatives.best.warehouse} (${parsed.alternatives.best.available} ${parsed.alternatives.best.unit}, ${parsed.alternatives.best.distanceKm} km).` : " No alternatives available — consider a partner request.") }); } catch { setMsg({ tone: "red", text: m }); }
    }
  }
  const decide = (rec: Rec, decision: string, finalValue?: Record<string, unknown>) => run(() => api(`/api/ai/recommendations/${rec.id}/decide`, { method: "POST", json: { decision, note, finalValue } }), `Recommendation ${decision}. Audit record created.`);
  const loadMatches = async () => {
    setMatchingLoading(true);
    setMsg(null);
    try {
      const matchResult = await api<Matches>(`/api/requests/${id}/matches${qty ? `?qty=${qty}` : ""}`);
      setMatches(matchResult);
      setMsg({ tone: "blue", text: "AI matching completed. Ranked resources and shelters are displayed below." });
    } catch (e) {
      const errorMsg = (e as Error).message || "AI matching request failed";
      setMsg({ tone: "red", text: `AI matching error: ${errorMsg}` });
    } finally {
      setMatchingLoading(false);
    }
  };

  if (error) return <Alert>{error}</Alert>;
  if (!data) return <p className="text-sm text-slate-500">Loading…</p>;
  const r = data.request;
  const closed = ["closed", "rejected", "merged"].includes(r.status);
  const pri = data.recommendations.find((x) => x.type === "priority");
  const nextStatuses: Record<string, string[]> = { submitted: ["under_review", "rejected"], under_review: ["verified", "rejected"], verified: ["assigned", "rejected"], assigned: ["in_progress", "fulfilled"], in_progress: ["fulfilled"], fulfilled: ["closed"] };

  return (
    <div className="space-y-6">
      <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-900">← Back to queue</Link>
      <div className="card-surface relative overflow-hidden p-5 animate-fade-up">
        <span className={`absolute inset-y-0 left-0 w-1.5 ${r.priorityScore == null ? "bg-slate-300" : r.priorityScore >= 75 ? "bg-gradient-to-b from-rose-500 to-blue-400" : r.priorityScore >= 55 ? "bg-amber-500" : "bg-blue-500"}`} />
        <div className="flex flex-wrap items-start justify-between gap-4 pl-2">
        <div className="flex items-start gap-4">
          <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-xl font-bold tabular-nums shadow-sm ${r.priorityScore == null ? "bg-slate-100 text-slate-500" : r.priorityScore >= 75 ? "bg-rose-600 text-white shadow-rose-500/40" : r.priorityScore >= 55 ? "bg-amber-500 text-white" : "bg-blue-500 text-white"}`}>{r.priorityScore ?? "—"}</span>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">{r.referenceCode} · submitted {fmtAgo(r.createdAt)} · language {r.language}</p>
          <h1 className="page-title">{r.title}</h1>
          <div className="mt-2 flex flex-wrap gap-1"><Badge tone={statusTone(r.status)}>{r.status.replace("_", " ")}</Badge><Badge tone={priorityTone(r.priorityScore)}>priority {r.priorityScore ?? "unscored"} ({priorityLabel(r.priorityScore)})</Badge><Badge>{r.category}</Badge>{r.escalated && <Badge tone="purple">escalated</Badge>}{r.suspicious && <Badge tone="red">flagged for verification</Badge>}{r.medicalEmergency && <Badge tone="red">medical emergency</Badge>}{r.hasVulnerablePersons && <Badge tone="amber">vulnerable persons</Badge>}{r.dueAt && <Badge tone={new Date(r.dueAt) < new Date() && !closed ? "red" : "slate"} dot pulse={new Date(r.dueAt) < new Date() && !closed}>SLA {fmtAgo(r.dueAt)}</Badge>}</div>
        </div>
        </div>
        <div className="hidden text-right text-xs text-slate-500 md:block"><p className="font-medium text-slate-700">{data.requester.fullName}</p><p>{r.peopleAffected} people · {r.locationText}</p></div>
        </div>
      </div>
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title="Request details">
            <p className="text-sm text-slate-800">{r.description}</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
              <div><dt className="text-xs text-slate-500">People affected</dt><dd className="font-medium">{r.peopleAffected}</dd></div>
              <div><dt className="text-xs text-slate-500">Self-reported urgency</dt><dd className="font-medium">{r.selfReportedUrgency}/5</dd></div>
              <div><dt className="text-xs text-slate-500">Requester</dt><dd className="font-medium">{data.requester.fullName}</dd><dd className="text-xs text-slate-500">{data.requester.phone ?? ""} {data.requester.email ?? ""}</dd></div>
              <div><dt className="text-xs text-slate-500">Assigned to</dt><dd className="font-medium">{data.assignee?.fullName ?? "Unassigned"}</dd></div>
              <div className="col-span-2"><dt className="text-xs text-slate-500">Location</dt><dd className="font-medium">{r.locationText}</dd><dd className="text-xs text-slate-500">{r.lat}, {r.lng}</dd></div>
              {r.evidenceUrl && <div className="col-span-2"><dt className="text-xs text-slate-500">Evidence</dt><dd><a href={r.evidenceUrl} target="_blank" rel="noopener noreferrer" className="underline">{r.evidenceUrl}</a></dd></div>}
              {r.feedbackRating && <div className="col-span-2"><dt className="text-xs text-slate-500">Feedback</dt><dd>{"★".repeat(r.feedbackRating)} {r.feedbackComment}</dd></div>}
            </dl>
            <div className="mt-4"><CrisisMap center={{ lat: r.lat, lng: r.lng }} zoom={12} markers={[{ lat: r.lat, lng: r.lng, label: r.title, color: "#dc2626" }]} height={220} /></div>
          </Card>

          <Card accent="purple" title={<span>🧠 AI recommendations <span className="ml-2 text-xs font-normal text-slate-500">advisory — every decision is recorded with the original recommendation, confidence, human action, user and timestamp</span></span>}>
            {data.recommendations.length === 0 && <p className="text-sm text-slate-500">Analysis queued… the background worker will attach recommendations shortly.</p>}
            <div className="space-y-4">
              {data.recommendations.map((rec) => {
                const v = rec.recommendation as Record<string, unknown>;
                return (
                  <div key={rec.id} className={`relative rounded-2xl border p-4 transition ${rec.decision === "pending" ? "border-amber-300/80 bg-gradient-to-br from-amber-50/70 to-white shadow-sm" : rec.decision === "deferred" ? "border-slate-200 bg-slate-50/60" : "border-slate-200 bg-white"}`}>{rec.decision === "pending" && <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">Needs decision</span>}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2"><Badge tone="purple">{rec.type.replace("_", " ")}</Badge><Badge tone={statusTone(rec.decision)}>{rec.decision}</Badge><span className="text-xs text-slate-500">{rec.provider} · {fmtAgo(rec.createdAt)}</span></div>
                      <Confidence value={rec.confidence} />
                    </div>
                    <div className="mt-2 text-sm">
                      {rec.type === "priority" && <p>Suggested priority <strong>{String(v.score)}</strong> ({String(v.level)}), SLA {String(v.slaHours)}h.</p>}
                      {rec.type === "classification" && <p>Suggested category <strong>{String(v.category)}</strong>{Array.isArray(v.alternatives) && v.alternatives.length > 1 ? ` (alternatives: ${(v.alternatives as { category: string; score: number }[]).slice(1).map((a) => a.category).join(", ")})` : ""}.</p>}
                      {rec.type === "duplicate" && (<div><p>Potential duplicates (not auto-merged):</p><ul className="mt-1 space-y-1">{(v.candidates as { requestId: number; referenceCode: string; similarity: number; reasons: string[] }[]).map((c) => <li key={c.requestId} className="flex flex-wrap items-center gap-2 text-xs"><Link href={`/dashboard/requests/${c.requestId}`} className="font-medium underline">{c.referenceCode}</Link><Badge tone={c.similarity > 0.6 ? "red" : "amber"}>{Math.round(c.similarity * 100)}% similar</Badge><span className="text-slate-500">{c.reasons.join(" · ")}</span>{canDecide && !closed && <Button size="sm" variant="secondary" onClick={() => setMergeTarget(String(c.requestId))}>Use as merge target</Button>}</li>)}</ul></div>)}
                      {rec.type === "anomaly" && <p>Risk score <strong>{String(v.riskScore)}/100</strong>. Signals: {(v.signals as string[]).join("; ")}.</p>}
                      {rec.type === "volunteer_match" && <p>Suggested volunteer: <strong>{(v.best as { name?: string } | null)?.name ?? "none"}</strong>.</p>}
                      {rec.type === "resource_match" && <p>Suggested resource: <strong>{(v.best as { name?: string } | null)?.name ?? "none"}</strong>.</p>}
                      <p className="mt-1 text-xs text-slate-600"><span className="font-medium">Rationale:</span> {rec.rationale}</p>
                      {rec.type === "priority" && <Factors factors={v.factors as never} />}
                    </div>
                    {rec.decision !== "pending" && rec.decision !== "deferred" && <p className="mt-2 rounded bg-slate-100 px-2 py-1 text-xs text-slate-700">Human decision: <strong>{rec.decision}</strong> by {rec.deciderName ?? "staff"} at {fmtDate(rec.decidedAt)}{rec.finalValue && rec.decision === "modified" ? ` → ${JSON.stringify(rec.finalValue)}` : ""}{rec.decisionNote ? ` — "${rec.decisionNote}"` : ""}</p>}
                    {canDecide && (rec.decision === "pending" || rec.decision === "deferred") && !closed && (
                      <div className="mt-3 flex flex-wrap items-end gap-2">
                        <input className={`${inputCls} max-w-xs`} placeholder="Decision note (why)" value={note} onChange={(e) => setNote(e.target.value)} />
                        <Button size="sm" variant="success" onClick={() => decide(rec, "approved")}>Approve</Button>
                        {rec.type === "priority" && <><input className={`${inputCls} w-24`} type="number" min={0} max={100} placeholder="score" value={modScore} onChange={(e) => setModScore(e.target.value)} /><Button size="sm" variant="secondary" disabled={!modScore} onClick={() => decide(rec, "modified", { score: Number(modScore) })}>Modify</Button></>}
                        {rec.type === "classification" && <><select className={`${inputCls} w-40`} value={modCat} onChange={(e) => setModCat(e.target.value)}><option value="">change to…</option>{["food", "water", "medicine", "shelter", "transport", "rescue", "accessibility", "other"].map((c) => <option key={c}>{c}</option>)}</select><Button size="sm" variant="secondary" disabled={!modCat} onClick={() => decide(rec, "modified", { category: modCat })}>Modify</Button></>}
                        {rec.type === "anomaly" && <Button size="sm" variant="secondary" onClick={() => decide(rec, "modified", { suspicious: false, riskScore: 0, cleared: true })}>Clear flag</Button>}
                        <Button size="sm" variant="danger" onClick={() => decide(rec, "rejected")}>Reject</Button>
                        <Button size="sm" variant="ghost" onClick={() => decide(rec, "deferred")}>Defer</Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>

          <Card
            accent="blue"
            title="📦 Resource & shelter matching (multi-constraint)"
            actions={
              <div className="flex items-center gap-2">
                <input
                  className={`${inputCls} w-28`}
                  type="number"
                  min={1}
                  placeholder={`qty (${r.peopleAffected})`}
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                />
                <Button variant="secondary" size="sm" disabled={matchingLoading} onClick={loadMatches}>
                  {matchingLoading ? "Running AI matching…" : "Run AI matching"}
                </Button>
              </div>
            }
          >
            {!matches ? (
              <p className="text-sm text-slate-500">
                Run matching to rank inventory and shelters by category fit, distance/ETA, coverage, expiry, scarcity, accessibility and medical suitability.
              </p>
            ) : (() => {
              const resObj = matches.resourceMatch?.value ?? matches.resourceMatch;
              const resBest = resObj?.best ?? null;
              const resAlts = Array.isArray(resObj?.alternatives) ? resObj.alternatives : [];
              const resShortage = Boolean(resObj?.shortage);
              const neededCount = resObj?.neededQty ?? r.peopleAffected;
              const allResources = [resBest, ...resAlts].filter((m): m is ResMatch => Boolean(m));

              const shObj = matches.shelterMatch?.value ?? matches.shelterMatch;
              const shBest = shObj?.best ?? null;
              const shAlts = Array.isArray(shObj?.alternatives) ? shObj.alternatives : [];
              const allShelters = [shBest, ...shAlts].filter((m): m is ShMatch => Boolean(m));

              return (
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <h3 className="text-sm font-semibold flex items-center gap-2">
                      Resources {resShortage && <Badge tone="red">shortage</Badge>}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">{matches.resourceMatch?.rationale || "AI Resource Analysis"}</p>
                    {allResources.length === 0 ? (
                      <p className="mt-2 text-xs italic text-slate-500">No matching resources currently available in inventory.</p>
                    ) : (
                      allResources.map((m, i) => (
                        <div key={m.resourceId} className={`mt-2 rounded-lg border p-3 ${i === 0 ? "border-emerald-300 bg-emerald-50/40" : "border-slate-200"}`}>
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium">{m.name} <span className="text-xs text-slate-500">· {m.warehouse}</span></p>
                            <Badge tone={m.canFulfil ? "green" : "amber"}>score {m.score}</Badge>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {m.available} {m.unit} available · {m.distanceKm} km · ETA ~{m.etaMinutes} min · suggest {m.suggestedQuantity}
                          </p>
                          {m.factors && <Factors factors={m.factors} />}
                          {canLogistics && !closed && (
                            <div className="mt-2 flex gap-2">
                              <Button
                                size="sm"
                                onClick={() =>
                                  run(
                                    () =>
                                      api(`/api/resources/${m.resourceId}/allocate`, {
                                        method: "POST",
                                        json: { quantity: Number(qty) || neededCount, requestId: r.id, note: "Allocated from AI match" },
                                      }),
                                    `Allocated ${m.name}. Requester notified.`
                                  )
                                }
                              >
                                Allocate {qty || neededCount}
                              </Button>
                              {!m.canFulfil && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() =>
                                    run(
                                      () =>
                                        api(`/api/resources/${m.resourceId}/allocate`, {
                                          method: "POST",
                                          json: { quantity: Number(qty) || neededCount, requestId: r.id, allowPartial: true, note: "Partial allocation accepted by logistics" },
                                        }),
                                      `Partial allocation of ${m.name} recorded.`
                                    )
                                  }
                                >
                                  Allocate partial ({m.available})
                                </Button>
                              )}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold">Shelters</h3>
                    <p className="text-xs text-slate-600 mt-1">{matches.shelterMatch?.rationale || "AI Shelter Analysis"}</p>
                    {allShelters.length === 0 ? (
                      <p className="mt-2 text-xs italic text-slate-500">No open shelters currently available.</p>
                    ) : (
                      allShelters.map((m, i) => (
                        <div key={m.shelterId} className={`mt-2 rounded-lg border p-3 ${i === 0 ? "border-emerald-300 bg-emerald-50/40" : "border-slate-200"}`}>
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium">{m.name}</p>
                            <Badge tone={m.fits ? "green" : "red"}>score {m.score}</Badge>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {m.free}/{m.capacity} free · {m.distanceKm} km · access {m.accessOk ? "✓" : "✗"} · medical {m.medOk ? "✓" : "✗"}
                          </p>
                          {m.factors && <Factors factors={m.factors} />}
                          {canShelter && !closed && (
                            <Button
                              size="sm"
                              className="mt-2"
                              disabled={!m.fits}
                              onClick={() =>
                                run(
                                  () =>
                                    api(`/api/shelters/${m.shelterId}/allocate`, {
                                      method: "POST",
                                      json: { people: r.peopleAffected, requestId: r.id },
                                    }),
                                  `Allocated ${r.peopleAffected} place(s) at ${m.name}. Requester notified.`
                                )
                              }
                            >
                              Allocate {r.peopleAffected} place(s)
                            </Button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })()}
          </Card>
        </div>

        <div className="space-y-6">
          <Card accent="red" title="Case actions">
            {closed ? <p className="text-sm text-slate-500">This case is {r.status}.{r.mergedIntoId && <> Merged into <Link className="underline" href={`/dashboard/requests/${r.mergedIntoId}`}>request #{r.mergedIntoId}</Link>.</>}</p> : (
              <div className="space-y-4 text-sm">
                <div><p className="mb-1 font-medium">Change status</p><div className="flex flex-wrap gap-1">{(nextStatuses[r.status] ?? []).map((s) => <Button key={s} size="sm" variant={s === "rejected" ? "danger" : "secondary"} onClick={() => run(() => api(`/api/requests/${r.id}/status`, { method: "POST", json: { status: s, note } }), `Status changed to ${s}. Requester notified (idempotent).`)}>{s.replace("_", " ")}</Button>)}</div></div>
                {canDecide && (<>
                  <div><p className="mb-1 font-medium">Assign</p><div className="grid gap-2"><select className={inputCls} value={assignee} onChange={(e) => setAssignee(e.target.value)}><option value="">— staff member —</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.role})</option>)}</select><select className={inputCls} value={org} onChange={(e) => setOrg(e.target.value)}><option value="">— organisation —</option>{orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select><Button size="sm" disabled={!assignee && !org} onClick={() => run(() => api(`/api/requests/${r.id}/assign`, { method: "POST", json: { assigneeId: assignee ? Number(assignee) : null, organisationId: org ? Number(org) : null, note } }), "Assigned.")}>Assign</Button></div></div>
                  <div><p className="mb-1 font-medium">Escalate</p><Button size="sm" variant="danger" disabled={r.escalated} onClick={() => run(() => api(`/api/requests/${r.id}/escalate`, { method: "POST", json: { note: note || "Escalated by coordinator" } }), "Escalated; priority raised to ≥80.")}>{r.escalated ? "Already escalated" : "Escalate"}</Button></div>
                  <div><p className="mb-1 font-medium">Merge as duplicate into</p><div className="flex gap-2"><input className={inputCls} placeholder="primary request id" value={mergeTarget} onChange={(e) => setMergeTarget(e.target.value)} /><Button size="sm" variant="secondary" disabled={!mergeTarget} onClick={() => run(() => api(`/api/requests/${r.id}/merge`, { method: "POST", json: { primaryId: Number(mergeTarget), note } }), "Merged (non-destructive). Requester notified.")}>Merge</Button></div></div>
                </>)}
                <Field label="Note for actions above"><textarea className={inputCls} rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
              </div>
            )}
          </Card>
          {(data.resourceAllocations.length > 0 || data.shelterAllocations.length > 0) && (
            <Card title="Allocations">
              <ul className="space-y-1 text-sm">{data.shelterAllocations.map((a) => <li key={`s${a.id}`}>🏠 {a.people} place(s) at {a.shelterName} <Badge tone={statusTone(a.status)}>{a.status}</Badge></li>)}{data.resourceAllocations.map((a) => <li key={`r${a.id}`}>📦 {a.quantity} {a.unit} {a.resourceName} <Badge tone={statusTone(a.status)}>{a.status}</Badge></li>)}</ul>
            </Card>
          )}
          <Card title="Decision timeline">
            <ol className="space-y-3">{data.timeline.map((t) => <li key={t.id} className="flex gap-2 text-sm"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-slate-400" /><div><p className="font-medium">{t.action.replace(/_/g, " ")}{t.toStatus && t.toStatus !== t.fromStatus ? ` → ${t.toStatus.replace("_", " ")}` : ""}</p>{t.note && <p className="text-xs text-slate-600">{t.note}</p>}<p className="text-[11px] text-slate-400">{fmtDate(t.createdAt)} · {t.actorName ?? "system"} {t.actorRole ? `(${t.actorRole})` : ""}</p></div></li>)}</ol>
          </Card>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { api, fmtAgo, fmtDate, useApi } from "@/lib/api-client";
import {
  Alert,
  Badge,
  Button,
  Card,
  Confidence,
  Empty,
  Stat,
  Table,
  inputCls,
  statusTone,
  PageHeader,
  Factors,
} from "@/components/ui";

interface Rec {
  id: number;
  requestId: number | null;
  type: string;
  provider: string;
  recommendation: Record<string, unknown>;
  confidence: number;
  rationale: string;
  decision: string;
  decisionNote: string | null;
  finalValue: Record<string, unknown> | null;
  decidedAt: string | null;
  createdAt: string;
  referenceCode: string | null;
  title: string | null;
  requestStatus: string | null;
}

interface Metrics {
  ai: {
    total: number;
    pending: number;
    approved: number;
    modified: number;
    rejected: number;
    deferred: number;
    overrideRatePct: number;
    avgConfidencePct: number;
    provider: string;
  };
  forecast?: {
    days: string[];
    forecasts: {
      category: string;
      history: number[];
      forecast: number[];
      trend: number;
      baseline: number;
      confidence: number;
      rationale: string;
    }[];
  };
}

interface AuditRow {
  id: number;
  action: string;
  actorName: string;
  createdAt: string;
  details: Record<string, unknown> | null;
  entityId: number | null;
}

function summary(r: Rec) {
  const v = r.recommendation;
  switch (r.type) {
    case "priority":
      return `priority ${v.score} (${v.level})`;
    case "classification":
      return `category ${v.category}`;
    case "duplicate":
      return `${Array.isArray(v.candidates) ? v.candidates.length : 0} potential duplicate(s)`;
    case "anomaly":
      return `risk ${v.riskScore}/100`;
    case "volunteer_match":
      return `volunteer ${(v.best as { name?: string } | null)?.name ?? "none"}`;
    case "summary":
      return `briefing (${v.language})`;
    default:
      return r.type;
  }
}

export default function AiGovernancePage() {
  const [activeTab, setActiveTab] = useState<
    "governance" | "triage" | "duplicates" | "matching" | "forecasting" | "briefing"
  >("governance");

  const [view, setView] = useState("pending");
  const { data, reload } = useApi<Rec[]>(`/api/ai/recommendations?decision=${view}`);
  const { data: m, reload: reloadM } = useApi<Metrics>("/api/metrics");
  const { data: audit, reload: reloadA } = useApi<AuditRow[]>("/api/audit?ai=1");
  const { data: me } = useApi<{ role: string }>("/api/auth/me");
  const canDecide = me && ["coordinator", "case_manager", "admin"].includes(me.role);

  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ tone: "green" | "red" | "blue" | "amber"; text: string } | null>(null);

  // ── 1. Classification & Priority Sandbox State ─────────────────────────────
  const [triageTitle, setTriageTitle] = useState("Flood water rising rapidly into elderly resident home");
  const [triageDesc, setTriageDesc] = useState("Water is 3 feet high near Ratnapura bridge. 2 bedridden elderly people need immediate boat evacuation.");
  const [triageCat, setTriageCat] = useState("rescue");
  const [triagePeople, setTriagePeople] = useState(3);
  const [triageUrgency, setTriageUrgency] = useState(5);
  const [triageMed, setTriageMed] = useState(true);
  const [triageVul, setTriageVul] = useState(true);
  const [triageClassResult, setTriageClassResult] = useState<any>(null);
  const [triagePriResult, setTriagePriResult] = useState<any>(null);
  const [isClassifying, setIsClassifying] = useState(false);

  // ── 2. Duplicates & Anomalies Sandbox State ────────────────────────────────
  const [dupTitle, setDupTitle] = useState("Need drinking water and dry rations for 4 families");
  const [dupDesc, setDupDesc] = useState("Stranded on high ground near Pelmadulla temple. No clean water.");
  const [dupResult, setDupResult] = useState<any>(null);
  const [isCheckingDups, setIsCheckingDups] = useState(false);

  const [anomTitle, setAnomTitle] = useState("URGENT: send 500,000 cash to bank account immediately for relief");
  const [anomDesc, setAnomDesc] = useState("Wire money to BOC branch 00234 urgently for 50 people.");
  const [anomPeople, setAnomPeople] = useState(50);
  const [anomUrgency, setAnomUrgency] = useState(5);
  const [anomResult, setAnomResult] = useState<any>(null);
  const [isCheckingAnom, setIsCheckingAnom] = useState(false);

  // ── 3. Resource & Shelter Matching Sandbox State ───────────────────────────
  const [matchCat, setMatchCat] = useState("food");
  const [matchQty, setMatchQty] = useState(25);
  const [matchPeople, setMatchPeople] = useState(4);
  const [matchNeedsAccess, setMatchNeedsAccess] = useState(false);
  const [matchNeedsMed, setMatchNeedsMed] = useState(false);
  const [resMatchResult, setResMatchResult] = useState<any>(null);
  const [shMatchResult, setShMatchResult] = useState<any>(null);
  const [isMatchingRes, setIsMatchingRes] = useState(false);

  // ── 4. Demand Forecasting State ────────────────────────────────────────────
  const [selectedForecastCat, setSelectedForecastCat] = useState("all");
  const [forecastHorizon, setForecastHorizon] = useState(7);
  const [forecastData, setForecastData] = useState<any>(null);
  const [isForecasting, setIsForecasting] = useState(false);

  // ── 5. Multilingual & Crisis Briefing State ─────────────────────────────────
  const [transText, setTransText] = useState("Your assistance request has been verified and emergency relief items have been dispatched.");
  const [transLang, setTransLang] = useState<"si" | "ta" | "en" | "es">("si");
  const [transResult, setTransResult] = useState<any>(null);
  const [isTranslating, setIsTranslating] = useState(false);

  const [briefingCrisisId, setBriefingCrisisId] = useState(1);
  const [briefingLang, setBriefingLang] = useState<"en" | "si" | "ta">("en");
  const [briefingResult, setBriefingResult] = useState<any>(null);
  const [isGeneratingBriefing, setIsGeneratingBriefing] = useState(false);

  // ── 6. AI Predictive Early-Warning Alert State ─────────────────────────────
  const [predRiver, setPredRiver] = useState("Kalu Ganga");
  const [predGauge, setPredGauge] = useState("Ratnapura gauge");
  const [predLevel, setPredLevel] = useState(9.4);
  const [predRain, setPredRain] = useState(18.4);
  const [isPredictingAlert, setIsPredictingAlert] = useState(false);
  const [predAlertResult, setPredAlertResult] = useState<any>(null);

  // Initial load for forecast data
  useEffect(() => {
    loadForecast(selectedForecastCat, forecastHorizon);
  }, []);

  async function loadForecast(cat: string, horizon: number) {
    setIsForecasting(true);
    try {
      const res = await api(`/api/ai/forecast?category=${cat}&horizon=${horizon}`);
      setForecastData(res);
    } catch {
      // Fallback to metrics forecast if available
      if (m?.forecast) {
        setForecastData({
          historyDays: m.forecast.days,
          forecastDays: ["Day +1", "Day +2", "Day +3", "Day +4", "Day +5", "Day +6", "Day +7"],
          forecasts: m.forecast.forecasts,
        });
      }
    } finally {
      setIsForecasting(false);
    }
  }

  async function decide(id: number, decision: string) {
    try {
      await api(`/api/ai/recommendations/${id}/decide`, {
        method: "POST",
        json: { decision, note },
      });
      setMsg({ tone: "green", text: `Recommendation #${id} ${decision}.` });
      reload();
      reloadM();
      reloadA();
    } catch (e) {
      setMsg({ tone: "red", text: (e as Error).message });
    }
  }

  // ── Service Execution Handlers ─────────────────────────────────────────────
  async function runClassificationAndPriority() {
    setIsClassifying(true);
    setMsg(null);
    try {
      const cRes = await api("/api/ai/classify", {
        method: "POST",
        json: { title: triageTitle, description: triageDesc, category: triageCat },
      });
      setTriageClassResult(cRes);

      const pRes = await api("/api/ai/priority", {
        method: "POST",
        json: {
          title: triageTitle,
          description: triageDesc,
          category: triageCat,
          peopleAffected: triagePeople,
          selfReportedUrgency: triageUrgency,
          medicalEmergency: triageMed,
          hasVulnerablePersons: triageVul,
          severity: 4,
        },
      });
      setTriagePriResult(pRes);
    } catch (e) {
      setMsg({ tone: "red", text: (e as Error).message });
    } finally {
      setIsClassifying(false);
    }
  }

  async function runDuplicateCheck() {
    setIsCheckingDups(true);
    setMsg(null);
    try {
      const res = await api("/api/ai/duplicates", {
        method: "POST",
        json: { title: dupTitle, description: dupDesc, category: "water", lat: 6.6828, lng: 80.3992 },
      });
      setDupResult(res);
    } catch (e) {
      setMsg({ tone: "red", text: (e as Error).message });
    } finally {
      setIsCheckingDups(false);
    }
  }

  async function runAnomalyCheck() {
    setIsCheckingAnom(true);
    setMsg(null);
    try {
      const res = await api("/api/ai/anomalies", {
        method: "POST",
        json: {
          title: anomTitle,
          description: anomDesc,
          category: "other",
          peopleAffected: anomPeople,
          selfReportedUrgency: anomUrgency,
          recentCount: 4,
        },
      });
      setAnomResult(res);
    } catch (e) {
      setMsg({ tone: "red", text: (e as Error).message });
    } finally {
      setIsCheckingAnom(false);
    }
  }

  async function runAllocationMatching() {
    setIsMatchingRes(true);
    setMsg(null);
    try {
      const rRes = await api("/api/ai/resource-match", {
        method: "POST",
        json: { category: matchCat, neededQty: matchQty, lat: 6.6828, lng: 80.3992 },
      });
      setResMatchResult(rRes);

      const sRes = await api("/api/ai/shelter-match", {
        method: "POST",
        json: {
          people: matchPeople,
          needsAccessibility: matchNeedsAccess,
          needsMedical: matchNeedsMed,
          lat: 6.6828,
          lng: 80.3992,
        },
      });
      setShMatchResult(sRes);
    } catch (e) {
      setMsg({ tone: "red", text: (e as Error).message });
    } finally {
      setIsMatchingRes(false);
    }
  }

  async function runTranslation() {
    setIsTranslating(true);
    setMsg(null);
    try {
      const res = await api("/api/ai/translate", {
        method: "POST",
        json: { text: transText, language: transLang },
      });
      setTransResult(res);
    } catch (e) {
      setMsg({ tone: "red", text: (e as Error).message });
    } finally {
      setIsTranslating(false);
    }
  }

  async function runBriefing() {
    setIsGeneratingBriefing(true);
    setMsg(null);
    try {
      const res = await api("/api/ai/briefing", {
        method: "POST",
        json: { crisisId: briefingCrisisId, language: briefingLang },
      });
      setBriefingResult(res);
      reload(); // reload recommendations to show new approved summary
    } catch (e) {
      setMsg({ tone: "red", text: (e as Error).message });
    } finally {
      setIsGeneratingBriefing(false);
    }
  }

  async function runPredictAlert(autoDispatch = false) {
    setIsPredictingAlert(true);
    setMsg(null);
    try {
      const res: any = await api("/api/ai/predict-alert", {
        method: "POST",
        json: {
          triggerAutoSend: autoDispatch,
          river: predRiver,
          gauge: predGauge,
          waterLevel: predLevel,
          rainMm: predRain,
          crisisId: briefingCrisisId,
        },
      });
      setPredAlertResult(res);
      if (autoDispatch) {
        if (res?.deliveryStatus?.includes("SMTP_NOT_CONFIGURED")) {
          setMsg({
            tone: "yellow" as any,
            text: `🤖 AI Predictive Alert published! ⚠️ Live Gmail dispatch requires setting your 16-character Google App Password in backend/appsettings.json.`,
          });
        } else if (res?.deliveryStatus?.includes("SMTP_AUTH_FAILED")) {
          setMsg({
            tone: "red",
            text: `🤖 AI Predictive Alert published! ⚠️ Gmail SMTP authentication failed. Check your Google App Password in backend/appsettings.json.`,
          });
        } else {
          setMsg({
            tone: "green",
            text: `🤖 AI Predictive Alert dispatched to ${res.dispatchedCount} users including your login email (${res.targetEmail})!`,
          });
        }
        reload();
      } else {
        setMsg({
          tone: "blue",
          text: `🤖 AI Threat Model calculated ${(res.riskScore * 100).toFixed(0)}% flood risk (${res.severity.toUpperCase()}). Draft generated below.`,
        });
      }
    } catch (e) {
      setMsg({ tone: "red", text: (e as Error).message });
    } finally {
      setIsPredictingAlert(false);
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* ── Top Header ── */}
      <PageHeader
        title="AI Decision-Support Command Centre"
        sub={
          <>
            Comprehensive multi-constraint AI services covering triage, priority scoring, duplicate detection, resource & shelter allocation, volunteer matching, demand forecasting, anomaly alerts, multilingual translation, and crisis executive summaries.
            Active Engine Provider: <code className="font-bold text-violet-700 bg-violet-50 px-1.5 py-0.5 rounded">{m?.ai.provider ?? "heuristic-v1"}</code>
          </>
        }
      />

      {/* ── High-Level Operational Metrics ── */}
      {m && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6 stagger">
          <Stat label="Pending Review" value={m.ai.pending} tone="amber" icon="⏳" />
          <Stat label="Approved" value={m.ai.approved} tone="green" icon="✓" />
          <Stat label="Modified" value={m.ai.modified} tone="blue" icon="✎" />
          <Stat label="Rejected" value={m.ai.rejected} tone="red" icon="✕" />
          <Stat label="Override Rate" value={`${m.ai.overrideRatePct}%`} sub="human oversight" tone="purple" icon="⚖️" />
          <Stat label="Avg Confidence" value={`${m.ai.avgConfidencePct}%`} icon="◎" />
        </div>
      )}

      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}

      {/* ── Navigation Tab Strip for All 10 Services ── */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {[
          { key: "governance", label: "⚖️ Governance & Queue", badge: m?.ai.pending },
          { key: "triage", label: "🎯 1. Classification & 2. Priority" },
          { key: "duplicates", label: "🔍 3. Duplicates & 8. Anomalies" },
          { key: "matching", label: "📦 4. Resources, 5. Shelters & 6. Volunteers" },
          { key: "forecasting", label: "📈 7. Demand Forecasting" },
          { key: "briefing", label: "🌐 9. Multilingual & 10. Crisis Briefing" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key as any)}
            className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              activeTab === t.key
                ? "bg-slate-900 text-white shadow-sm"
                : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
            }`}
          >
            <span>{t.label}</span>
            {t.badge != null && t.badge > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 py-0.2 text-[10px] text-white font-black">
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ========================================================
          TAB 1: GOVERNANCE QUEUE & AUDIT TRAIL
          ======================================================== */}
      {activeTab === "governance" && (
        <div className="space-y-6">
          <Card
            accent="purple"
            title="Human-in-the-Loop Recommendation Queue"
            subtitle="Advisory artificial intelligence only — critical allocations and triage must be approved, modified, or rejected by authorised personnel."
            actions={
              <div className="flex gap-1 flex-wrap">
                {["pending", "deferred", "approved", "modified", "rejected", "all"].map((v) => (
                  <button
                    key={v}
                    onClick={() => setView(v)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                      view === v ? "bg-slate-900 text-white shadow-xs" : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            }
          >
            {canDecide && (
              <input
                className={`${inputCls} mb-3 max-w-md text-xs`}
                placeholder="Decision note applied to quick approve/reject actions"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            )}
            {!data ? (
              <p className="text-sm text-slate-500">Loading queue…</p>
            ) : data.length === 0 ? (
              <Empty>No recommendations in &quot;{view}&quot; view.</Empty>
            ) : (
              <Table head={["Type", "Request", "AI Suggestion", "Confidence", "Status", "Created", "Actions"]}>
                {data.map((r) => (
                  <tr key={r.id}>
                    <td className="px-2 py-2.5">
                      <Badge tone="purple">{r.type.replace("_", " ")}</Badge>
                    </td>
                    <td className="px-2 py-2.5">
                      {r.requestId ? (
                        <Link href={`/dashboard/requests/${r.requestId}`} className="underline font-bold text-slate-900">
                          {r.referenceCode}
                        </Link>
                      ) : (
                        "—"
                      )}
                      <p className="max-w-xs truncate text-xs text-slate-500">{r.title}</p>
                    </td>
                    <td className="px-2 py-2.5">
                      <p className="text-xs font-bold text-slate-900">{summary(r)}</p>
                      <p className="max-w-sm truncate text-xs text-slate-500" title={r.rationale}>
                        {r.rationale}
                      </p>
                    </td>
                    <td className="px-2 py-2.5">
                      <Confidence value={r.confidence} />
                    </td>
                    <td className="px-2 py-2.5">
                      <Badge tone={statusTone(r.decision)}>{r.decision}</Badge>
                      {r.decidedAt && <p className="text-[10px] text-slate-400 font-mono">{fmtDate(r.decidedAt)}</p>}
                    </td>
                    <td className="px-2 py-2.5 text-xs text-slate-500 whitespace-nowrap">{fmtAgo(r.createdAt)}</td>
                    <td className="px-2 py-2.5">
                      {canDecide && ["pending", "deferred"].includes(r.decision) && r.type !== "duplicate" && (
                        <div className="flex gap-1 flex-wrap">
                          <Button size="sm" variant="success" onClick={() => decide(r.id, "approved")}>
                            Approve
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => decide(r.id, "rejected")}>
                            Reject
                          </Button>
                          {r.decision === "pending" && (
                            <Button size="sm" variant="ghost" onClick={() => decide(r.id, "deferred")}>
                              Defer
                            </Button>
                          )}
                        </div>
                      )}
                      {r.type === "duplicate" && r.requestId && (
                        <Link href={`/dashboard/requests/${r.requestId}`} className="text-xs font-bold underline text-blue-600">
                          Review in Case →
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>

          <Card
            accent="blue"
            title="AI Decision Audit Trail (Post-Incident Compliance)"
            subtitle="Immutable audit log recording the original recommendation, confidence, human action, responsible actor, and timestamp."
          >
            {!audit ? (
              <p className="text-sm text-slate-500">Loading audit log…</p>
            ) : audit.length === 0 ? (
              <Empty>No AI decisions recorded yet.</Empty>
            ) : (
              <Table head={["Timestamp", "Action", "Actor", "AI Output", "Confidence", "Final Value", "Note"]}>
                {audit.slice(0, 30).map((a) => {
                  const d = a.details ?? {};
                  return (
                    <tr key={a.id}>
                      <td className="px-2 py-2 text-xs font-mono">{fmtDate(a.createdAt)}</td>
                      <td className="px-2 py-2">
                        <Badge tone={statusTone(a.action.split(".").pop() ?? "")}>{a.action}</Badge>
                      </td>
                      <td className="px-2 py-2 text-xs font-bold">{a.actorName}</td>
                      <td className="max-w-xs truncate px-2 py-2 text-xs text-slate-600" title={JSON.stringify(d)}>
                        {String(d.type ?? "")}: {JSON.stringify(d.aiRecommendation ?? d.priority ?? {}).slice(0, 80)}
                      </td>
                      <td className="px-2 py-2 text-xs font-bold">
                        {d.confidence != null ? `${Math.round(Number(d.confidence) * 100)}%` : "—"}
                      </td>
                      <td className="max-w-xs truncate px-2 py-2 text-xs font-mono">{d.finalValue ? JSON.stringify(d.finalValue) : "—"}</td>
                      <td className="max-w-xs truncate px-2 py-2 text-xs text-slate-500">{String(d.note ?? "")}</td>
                    </tr>
                  );
                })}
              </Table>
            )}
          </Card>
        </div>
      )}

      {/* ========================================================
          TAB 2: FEATURES 1 & 2 (CLASSIFICATION & PRIORITY SCORING)
          ======================================================== */}
      {activeTab === "triage" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Input Workbench Card */}
          <Card
            accent="purple"
            title="1. Automatic Assistance-Request Classification & 2. Urgency Scoring"
            subtitle="Analyzes citizen distress inquiries in real time, classifies category, and computes explainable 0-100 priority with emergency SLA."
          >
            <div className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Request Title</label>
                <input
                  className={`${inputCls} text-xs`}
                  value={triageTitle}
                  onChange={(e) => setTriageTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Description & Urgent Cues</label>
                <textarea
                  className={`${inputCls} text-xs`}
                  rows={3}
                  value={triageDesc}
                  onChange={(e) => setTriageDesc(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Self-Declared Category</label>
                  <select
                    className={`${inputCls} text-xs`}
                    value={triageCat}
                    onChange={(e) => setTriageCat(e.target.value)}
                  >
                    {["rescue", "medicine", "water", "food", "shelter", "transport", "accessibility", "other"].map(
                      (c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">People Affected</label>
                  <input
                    type="number"
                    min={1}
                    className={`${inputCls} text-xs`}
                    value={triagePeople}
                    onChange={(e) => setTriagePeople(Number(e.target.value))}
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Citizen Urgency (1-5)</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    className={`${inputCls} text-xs`}
                    value={triageUrgency}
                    onChange={(e) => setTriageUrgency(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-1.5 font-bold text-rose-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={triageMed}
                    onChange={(e) => setTriageMed(e.target.checked)}
                    className="rounded text-rose-600"
                  />
                  <span>🚨 Medical Emergency (+20 pts)</span>
                </label>

                <label className="flex items-center gap-1.5 font-bold text-amber-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={triageVul}
                    onChange={(e) => setTriageVul(e.target.checked)}
                    className="rounded text-amber-600"
                  />
                  <span>⚠️ Vulnerable Persons (+10 pts)</span>
                </label>
              </div>

              <Button
                variant="brand"
                disabled={isClassifying}
                onClick={runClassificationAndPriority}
                className="w-full"
              >
                {isClassifying ? "AI Processing…" : "⚡ Execute Real-Time AI Triage & Scoring"}
              </Button>
            </div>
          </Card>

          {/* AI Decision Output Card */}
          <Card
            accent="blue"
            title="Explainable Decision-Support Output"
            subtitle="Instant classification, confidence calculation, and multi-factor priority determination."
          >
            {!triageClassResult && !triagePriResult ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                Click &quot;Execute Real-Time AI Triage &amp; Scoring&quot; to see live categorization and factor breakdown.
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                {/* Feature 1 Result */}
                <div className="rounded-2xl border border-purple-200 bg-purple-50/50 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-purple-900 uppercase tracking-wider text-[11px]">
                      • Feature 1: Automatic Classification
                    </span>
                    <Confidence value={triageClassResult?.confidence ?? 0.9} />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-black text-purple-900 uppercase">
                      {triageClassResult?.category}
                    </span>
                    <Badge tone="purple">Provider: {triageClassResult?.provider}</Badge>
                  </div>
                  <p className="mt-1.5 text-slate-600">{triageClassResult?.rationale}</p>
                </div>

                {/* Feature 2 Result */}
                <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-blue-900 uppercase tracking-wider text-[11px]">
                      • Feature 2: Urgency &amp; Priority Scoring
                    </span>
                    <Confidence value={triagePriResult?.confidence ?? 0.9} />
                  </div>
                  <div className="flex items-baseline gap-3">
                    <span className="text-4xl font-black text-blue-950 tabular-nums">
                      {triagePriResult?.score}/100
                    </span>
                    <span
                      className={`text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        triagePriResult?.level === "critical"
                          ? "bg-rose-600 text-white"
                          : triagePriResult?.level === "high"
                          ? "bg-amber-600 text-white"
                          : "bg-blue-600 text-white"
                      }`}
                    >
                      {triagePriResult?.level} Priority
                    </span>
                    <span className="text-xs font-bold text-slate-600">
                      Response SLA: <strong>{triagePriResult?.slaHours} Hours</strong>
                    </span>
                  </div>

                  <p className="mt-2 text-slate-600 font-medium">{triagePriResult?.rationale}</p>

                  {/* Explainable Factor Weights */}
                  {triagePriResult?.factors && (
                    <div className="mt-3 pt-3 border-t border-blue-200/80">
                      <span className="font-bold text-slate-700 block mb-1.5">
                        Contributing Factor Decomposition:
                      </span>
                      <Factors factors={triagePriResult.factors} />
                    </div>
                  )}
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ========================================================
          TAB 3: FEATURES 3 & 8 (DUPLICATES & ANOMALY DETECTION)
          ======================================================== */}
      {activeTab === "duplicates" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Feature 3: Duplicates */}
          <Card
            accent="amber"
            title="3. Duplicate or Near-Duplicate Request Detection"
            subtitle="Uses Jaccard token overlap, geographic proximity (km), same category, and recency to identify repeated distress calls without auto-deleting."
          >
            <div className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">New Incoming Request Title</label>
                <input
                  className={`${inputCls} text-xs`}
                  value={dupTitle}
                  onChange={(e) => setDupTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Description</label>
                <textarea
                  className={`${inputCls} text-xs`}
                  rows={2}
                  value={dupDesc}
                  onChange={(e) => setDupDesc(e.target.value)}
                />
              </div>

              <Button
                variant="secondary"
                disabled={isCheckingDups}
                onClick={runDuplicateCheck}
                className="w-full"
              >
                {isCheckingDups ? "Scanning Database…" : "🔍 Scan Open Requests for Duplicates"}
              </Button>

              {dupResult && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-slate-800">
                      Found {dupResult.candidates?.length ?? 0} Near-Duplicate Candidate(s)
                    </span>
                    <Confidence value={dupResult.confidence} />
                  </div>
                  <p className="text-[11px] text-slate-500 mb-2">{dupResult.rationale}</p>

                  <div className="space-y-2">
                    {(dupResult.candidates || []).map((c: any) => (
                      <div
                        key={c.requestId}
                        className="rounded-xl border border-amber-200 bg-white p-3 flex items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-bold text-slate-900 block">{c.referenceCode}</span>
                          <span className="text-[10px] text-slate-500">{c.reasons?.join(" · ")}</span>
                        </div>
                        <span className="rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-xs font-black">
                          {Math.round(c.similarity * 100)}% match
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Feature 8: Anomalies */}
          <Card
            accent="red"
            title="8. Suspicious or Anomalous Request Detection"
            subtitle="Multi-signal risk detection: repeated submissions in 24h, implausible family size, out-of-boundary geo-fences, and scam keywords."
          >
            <div className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Subject / Inquiry</label>
                <input
                  className={`${inputCls} text-xs`}
                  value={anomTitle}
                  onChange={(e) => setAnomTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Detailed Description</label>
                <textarea
                  className={`${inputCls} text-xs`}
                  rows={2}
                  value={anomDesc}
                  onChange={(e) => setAnomDesc(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Household Size</label>
                  <input
                    type="number"
                    className={`${inputCls} text-xs`}
                    value={anomPeople}
                    onChange={(e) => setAnomPeople(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Urgency Score</label>
                  <input
                    type="number"
                    max={5}
                    min={1}
                    className={`${inputCls} text-xs`}
                    value={anomUrgency}
                    onChange={(e) => setAnomUrgency(Number(e.target.value))}
                  />
                </div>
              </div>

              <Button
                variant="danger"
                disabled={isCheckingAnom}
                onClick={runAnomalyCheck}
                className="w-full"
              >
                {isCheckingAnom ? "Analyzing Signals…" : "🚨 Run Multi-Signal Fraud / Anomaly Scan"}
              </Button>

              {anomResult && (
                <div
                  className={`rounded-2xl border p-4 ${
                    anomResult.suspicious
                      ? "border-rose-300 bg-rose-50"
                      : "border-emerald-300 bg-emerald-50"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`text-xs font-black uppercase tracking-wider ${
                        anomResult.suspicious ? "text-rose-900" : "text-emerald-900"
                      }`}
                    >
                      {anomResult.suspicious ? "⚠️ Suspicious Anomaly Flagged" : "✓ Request Validated"}
                    </span>
                    <span className="font-mono font-bold text-sm">
                      Risk Score: {anomResult.riskScore}/100
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-700">{anomResult.rationale}</p>

                  {anomResult.signals?.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-rose-200">
                      <span className="font-bold text-rose-900 block mb-1">Triggered Risk Signals:</span>
                      <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-rose-800 font-semibold">
                        {anomResult.signals.map((s: string, idx: number) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* ========================================================
          TAB 4: FEATURES 4, 5 & 6 (RESOURCES, SHELTERS, VOLUNTEERS)
          ======================================================== */}
      {activeTab === "matching" && (
        <div className="space-y-6">
          <Card
            accent="blue"
            title="Multi-Constraint Decision Matching Engine"
            subtitle="Advisory ranking for warehouse supplies (Feature 4), evacuation shelters (Feature 5), and verified volunteer dispatch (Feature 6)."
          >
            <div className="grid gap-4 sm:grid-cols-4 text-xs mb-4">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Resource Category</label>
                <select
                  className={`${inputCls} text-xs`}
                  value={matchCat}
                  onChange={(e) => setMatchCat(e.target.value)}
                >
                  {["food", "water", "medicine", "shelter", "rescue", "transport"].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Needed Resource Qty</label>
                <input
                  type="number"
                  min={1}
                  className={`${inputCls} text-xs`}
                  value={matchQty}
                  onChange={(e) => setMatchQty(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Shelter Group Size</label>
                <input
                  type="number"
                  min={1}
                  className={`${inputCls} text-xs`}
                  value={matchPeople}
                  onChange={(e) => setMatchPeople(Number(e.target.value))}
                />
              </div>

              <div className="flex flex-col justify-end gap-1.5">
                <label className="flex items-center gap-1 font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={matchNeedsAccess}
                    onChange={(e) => setMatchNeedsAccess(e.target.checked)}
                    className="rounded"
                  />
                  <span>Wheelchair Access</span>
                </label>
                <label className="flex items-center gap-1 font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={matchNeedsMed}
                    onChange={(e) => setMatchNeedsMed(e.target.checked)}
                    className="rounded"
                  />
                  <span>Medical Unit Required</span>
                </label>
              </div>
            </div>

            <Button
              variant="brand"
              disabled={isMatchingRes}
              onClick={runAllocationMatching}
              className="w-full"
            >
              {isMatchingRes ? "Calculating Logistics Ranks…" : "⚡ Execute Multi-Constraint Matching"}
            </Button>
          </Card>

          {/* Results Comparison Grid */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Feature 4: Resource Matches */}
            <Card title="• Feature 4: Resource-to-Request Matching">
              {!resMatchResult ? (
                <p className="text-xs text-slate-400">Click execute above to evaluate warehouse inventory.</p>
              ) : (
                <div className="space-y-3 text-xs">
                  <p className="text-slate-600">{resMatchResult.rationale}</p>
                  {resMatchResult.best && (
                    <div className="rounded-xl border border-emerald-300 bg-emerald-50/50 p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-emerald-900 text-sm">
                          ⭐ Best Option: {resMatchResult.best.name}
                        </span>
                        <Badge tone="green">Score: {resMatchResult.best.score}</Badge>
                      </div>
                      <p className="text-slate-600 mt-1">
                        Depot: <strong>{resMatchResult.best.warehouse}</strong> · Distance:{" "}
                        <strong>{resMatchResult.best.distanceKm} km</strong> · Available:{" "}
                        <strong>
                          {resMatchResult.best.available} {resMatchResult.best.unit}
                        </strong>
                      </p>
                      <Factors factors={resMatchResult.best.factors} />
                    </div>
                  )}

                  {resMatchResult.alternatives?.length > 0 && (
                    <div>
                      <span className="font-bold text-slate-700 block mb-1">Alternative Warehouses:</span>
                      {resMatchResult.alternatives.map((alt: any) => (
                        <div key={alt.resourceId} className="rounded-lg border border-slate-200 p-2 mb-1">
                          <span className="font-semibold">{alt.name}</span> ({alt.warehouse} · {alt.distanceKm} km · Score: {alt.score})
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>

            {/* Feature 5: Shelter Matches */}
            <Card title="• Feature 5: Shelter Recommendations">
              {!shMatchResult ? (
                <p className="text-xs text-slate-400">Click execute above to evaluate open evacuation centers.</p>
              ) : (
                <div className="space-y-3 text-xs">
                  <p className="text-slate-600">{shMatchResult.rationale}</p>
                  {shMatchResult.best && (
                    <div className="rounded-xl border border-blue-300 bg-blue-50/50 p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-blue-900 text-sm">
                          🏠 Top Shelter: {shMatchResult.best.name}
                        </span>
                        <Badge tone="blue">Score: {shMatchResult.best.score}</Badge>
                      </div>
                      <p className="text-slate-600 mt-1">
                        Free Capacity: <strong>{shMatchResult.best.free} beds</strong> · Distance:{" "}
                        <strong>{shMatchResult.best.distanceKm} km</strong> · Wheelchair:{" "}
                        <strong>{shMatchResult.best.accessOk ? "✓ Yes" : "✗ No"}</strong> · Medical:{" "}
                        <strong>{shMatchResult.best.medOk ? "✓ Yes" : "✗ No"}</strong>
                      </p>
                      <Factors factors={shMatchResult.best.factors} />
                    </div>
                  )}

                  {shMatchResult.alternatives?.length > 0 && (
                    <div>
                      <span className="font-bold text-slate-700 block mb-1">Alternative Evacuation Centers:</span>
                      {shMatchResult.alternatives.map((alt: any) => (
                        <div key={alt.shelterId} className="rounded-lg border border-slate-200 p-2 mb-1">
                          <span className="font-semibold">{alt.name}</span> ({alt.free} free beds · {alt.distanceKm} km · Score: {alt.score})
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 5: FEATURE 7 (DEMAND FORECASTING)
          ======================================================== */}
      {activeTab === "forecasting" && (
        <Card
          accent="purple"
          title="7. Demand Forecasting for Selected Resource Categories"
          subtitle="Computes weighted moving average (WMA) baseline and trend projection over 14-day history to predict 7-day future resource consumption."
          actions={
            <div className="flex items-center gap-2">
              <select
                className={`${inputCls} text-xs`}
                value={selectedForecastCat}
                onChange={(e) => {
                  setSelectedForecastCat(e.target.value);
                  loadForecast(e.target.value, forecastHorizon);
                }}
              >
                <option value="all">All Resource Categories</option>
                {["food", "water", "medicine", "shelter", "rescue", "transport"].map((c) => (
                  <option key={c} value={c}>
                    {c.toUpperCase()}
                  </option>
                ))}
              </select>

              <select
                className={`${inputCls} text-xs`}
                value={forecastHorizon}
                onChange={(e) => {
                  const h = Number(e.target.value);
                  setForecastHorizon(h);
                  loadForecast(selectedForecastCat, h);
                }}
              >
                <option value={7}>7-Day Forecast</option>
                <option value={14}>14-Day Forecast</option>
              </select>
            </div>
          }
        >
          {isForecasting ? (
            <p className="text-xs text-slate-500 py-6 text-center">Calculating future demand curves…</p>
          ) : !forecastData?.forecasts || forecastData.forecasts.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No historical request counts available for this category.</p>
          ) : (
            <div className="space-y-6">
              {forecastData.forecasts.map((f: any) => (
                <div key={f.category} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <span className="text-sm font-black text-slate-900 uppercase tracking-wide">
                        📦 {f.category} Demand Trajectory
                      </span>
                      <p className="text-xs text-slate-500">{f.rationale}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-mono font-bold">
                        Trend:{" "}
                        <strong className={f.trend > 0 ? "text-rose-600" : "text-emerald-600"}>
                          {f.trend > 0 ? `+${f.trend}/day` : `${f.trend}/day`}
                        </strong>
                      </span>
                      <Confidence value={f.confidence} />
                    </div>
                  </div>

                  {/* Forecast Projection Bar Chart */}
                  <div className="rounded-xl bg-white border border-slate-200 p-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                      Next {forecastHorizon} Days Projected Relief Requirements:
                    </span>
                    <div className="flex items-end justify-between gap-2 h-28">
                      {f.forecast?.map((val: number, idx: number) => {
                        const maxVal = Math.max(...f.forecast, 10);
                        const pct = Math.min(100, Math.max(15, (val / maxVal) * 100));
                        return (
                          <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                            <span className="text-[10px] font-mono font-bold text-slate-700">{val}</span>
                            <div
                              className="w-full rounded-t-lg bg-gradient-to-t from-violet-600 to-indigo-500 transition-all duration-500"
                              style={{ height: `${pct}%` }}
                            />
                            <span className="text-[9px] text-slate-400">Day +{idx + 1}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* ========================================================
          TAB 6: FEATURES 9 & 10 (TRANSLATION & CRISIS BRIEFING)
          ======================================================== */}
      {activeTab === "briefing" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Feature 9: Multilingual Response */}
          <Card
            accent="blue"
            title="9. Multilingual Response & Notification Generation"
            subtitle="Automated translation engine used to deliver SMS, email, and push notifications to citizens in their preferred language (Sinhala, Tamil, English, Spanish)."
          >
            <div className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Citizen Notification Text</label>
                <textarea
                  className={`${inputCls} text-xs`}
                  rows={3}
                  value={transText}
                  onChange={(e) => setTransText(e.target.value)}
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Target Language</label>
                <select
                  className={`${inputCls} text-xs`}
                  value={transLang}
                  onChange={(e) => setTransLang(e.target.value as any)}
                >
                  <option value="si">Sinhala (සිංහල)</option>
                  <option value="ta">Tamil (தமிழ்)</option>
                  <option value="en">English</option>
                  <option value="es">Spanish (Español)</option>
                </select>
              </div>

              <Button
                variant="brand"
                disabled={isTranslating}
                onClick={runTranslation}
                className="w-full"
              >
                {isTranslating ? "Translating…" : "🌐 Generate Localized Notification"}
              </Button>

              {transResult && (
                <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-blue-900 uppercase tracking-wider text-[11px]">
                      Localized Output ({transResult.targetLanguage})
                    </span>
                    <Confidence value={transResult.confidence} />
                  </div>
                  <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                    {transResult.translatedText}
                  </p>
                  <p className="mt-2 text-[10px] text-slate-400 font-mono">
                    Provider: {transResult.provider} · Rationale: {transResult.rationale}
                  </p>
                </div>
              )}
            </div>
          </Card>

          {/* Feature 10: AI-Generated Crisis Summaries */}
          <Card
            accent="purple"
            title="10. AI-Generated Crisis Summaries for Coordinators"
            subtitle="Synthesizes open distress requests, critical emergency priority cases, shelter occupancy, inventory stock, and volunteer readiness into an executive briefing."
          >
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Active Crisis Event</label>
                  <select
                    className={`${inputCls} text-xs`}
                    value={briefingCrisisId}
                    onChange={(e) => setBriefingCrisisId(Number(e.target.value))}
                  >
                    <option value={1}>South-West Monsoon Floods 2026</option>
                    <option value={2}>Central Highlands Landslide Alert</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Briefing Language</label>
                  <select
                    className={`${inputCls} text-xs`}
                    value={briefingLang}
                    onChange={(e) => setBriefingLang(e.target.value as any)}
                  >
                    <option value="en">English</option>
                    <option value="si">Sinhala (සිංහල)</option>
                    <option value="ta">Tamil (தமிழ்)</option>
                  </select>
                </div>
              </div>

              <Button
                variant="brand"
                disabled={isGeneratingBriefing}
                onClick={runBriefing}
                className="w-full"
              >
                {isGeneratingBriefing ? "Synthesizing Telemetry…" : "📑 Generate Coordinator Crisis Briefing"}
              </Button>

              {briefingResult && (
                <div className="rounded-2xl border border-purple-200 bg-purple-50/60 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-purple-900 uppercase tracking-wider text-[11px]">
                      Executive Briefing: {briefingResult.crisis?.name}
                    </span>
                    <Confidence value={briefingResult.summary?.confidence ?? 0.85} />
                  </div>
                  <p className="text-xs font-medium text-slate-800 leading-relaxed">
                    {briefingResult.translated || briefingResult.summary?.value}
                  </p>

                  <div className="mt-3 pt-2 border-t border-purple-200 grid grid-cols-3 gap-2 text-center text-[10px]">
                    <div className="p-1 rounded bg-white font-bold">
                      {briefingResult.stats?.open} Open Cases
                    </div>
                    <div className="p-1 rounded bg-white font-bold text-rose-600">
                      {briefingResult.stats?.critical} Critical
                    </div>
                    <div className="p-1 rounded bg-white font-bold text-emerald-600">
                      {briefingResult.stats?.volunteersAvailable} Volunteers
                    </div>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* ── Feature 11: AI Autonomous Early-Warning Email Dispatcher ── */}
          <div className="md:col-span-2">
            <Card
              accent="green"
              title="🤖 AI Predictive Early-Warning & Autonomous Alert Dispatcher"
              subtitle="The AI continuously monitors hydrometric sensors (waterlevels.lk) and live monsoon catchment rainfall (Open-Meteo) to predict flood surges and dispatch emergency email warnings directly to your login email and citizens."
            >
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Target River Basin</label>
                    <select
                      className={`${inputCls} text-xs`}
                      value={predRiver}
                      onChange={(e) => {
                        const r = e.target.value;
                        setPredRiver(r);
                        if (r === "Kalu Ganga") { setPredGauge("Ratnapura gauge"); setPredLevel(9.4); setPredRain(18.4); }
                        else if (r === "Kelani Ganga") { setPredGauge("Nagalagam Street gauge"); setPredLevel(6.4); setPredRain(12.6); }
                        else if (r === "Gin Ganga") { setPredGauge("Baddegama gauge"); setPredLevel(3.1); setPredRain(6.2); }
                        else if (r === "Nilwala Ganga") { setPredGauge("Pitabeddara gauge"); setPredLevel(2.2); setPredRain(1.8); }
                      }}
                    >
                      <option value="Kalu Ganga">Kalu Ganga (Ratnapura - 9.4m Major Flood)</option>
                      <option value="Kelani Ganga">Kelani Ganga (Nagalagam - 6.4m Minor Flood)</option>
                      <option value="Gin Ganga">Gin Ganga (Baddegama - 3.1m Alert)</option>
                      <option value="Nilwala Ganga">Nilwala Ganga (Pitabeddara - 2.2m Normal)</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Gauge Station</label>
                    <input
                      className={`${inputCls} text-xs`}
                      value={predGauge}
                      onChange={(e) => setPredGauge(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Water Level (m)</label>
                    <input
                      type="number"
                      step="0.1"
                      className={`${inputCls} text-xs`}
                      value={predLevel}
                      onChange={(e) => setPredLevel(Number(e.target.value))}
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Catchment Rain (mm/h)</label>
                    <input
                      type="number"
                      step="0.1"
                      className={`${inputCls} text-xs`}
                      value={predRain}
                      onChange={(e) => setPredRain(Number(e.target.value))}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    variant="secondary"
                    disabled={isPredictingAlert}
                    onClick={() => runPredictAlert(false)}
                    className="flex-1"
                  >
                    {isPredictingAlert ? "Evaluating Sensors…" : "⚡ Run AI Threat Prediction (Draft)"}
                  </Button>

                  <Button
                    variant="brand"
                    disabled={isPredictingAlert}
                    onClick={() => runPredictAlert(true)}
                    className="flex-1 bg-rose-600 hover:bg-rose-700 text-white"
                  >
                    {isPredictingAlert ? "Dispatching Emails…" : "📢 AI Autonomous Broadcast to Logged-in Email & Citizens"}
                  </Button>
                </div>

                {predAlertResult && (
                  <div className={`rounded-2xl border p-4 ${predAlertResult.severity === "danger" ? "bg-rose-50/70 border-rose-200" : "bg-amber-50/70 border-amber-200"}`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Badge tone={predAlertResult.severity === "danger" ? "red" : "amber"}>
                          {predAlertResult.severity.toUpperCase()} THREAT
                        </Badge>
                        <span className="font-bold text-slate-900 text-xs">
                          {predAlertResult.title}
                        </span>
                      </div>
                      <Confidence value={predAlertResult.confidence} />
                    </div>

                    <p className="text-xs text-slate-800 leading-relaxed font-medium">
                      {predAlertResult.body}
                    </p>

                    <div className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-600 font-mono">
                        Rationale: {predAlertResult.rationale}
                      </span>
                      {predAlertResult.dispatched && (
                        <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-xl">
                          <span>✓ Dispatched to {predAlertResult.dispatchedCount} users including {predAlertResult.targetEmail}</span>
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";
import { useState } from "react";
import { api, useApi } from "@/lib/api-client";
import { Alert, Badge, Button, Card, Stat, Table, inputCls, PageHeader } from "@/components/ui";

interface Metrics {
  requests: {
    total: number;
    open: number;
    critical: number;
    overdue: number;
    fulfilled: number;
    avgFirstResponseMin: number;
    avgResolutionHours: number;
    avgFeedback: number;
    byCategory: { category: string; count: number }[];
    byStatus: { status: string; count: number }[];
  };
  shelters: {
    occupancyPct: number;
    capacity: number;
    occupancy: number;
  };
  resources: {
    utilisationPct: number;
    lowStock: number;
  };
  volunteers: {
    total: number;
    available: number;
  };
  ai: {
    overrideRatePct: number;
    avgConfidencePct: number;
    total: number;
  };
  donations: {
    raised: number;
    spent: number;
    goal: number;
  };
  forecast: {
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
  system: {
    jobs: Record<string, number>;
    breakers: Record<string, { failures: number; open: boolean }>;
  };
}
interface Crisis {
  id: number;
  name: string;
}
interface Briefing {
  summary: { value: string; provider: string; confidence: number };
  translated: string | null;
  stats: Record<string, number>;
}

function Bars({ values, labels, color = "bg-[#005288]" }: { values: number[]; labels?: string[]; color?: string }) {
  const max = Math.max(...values, 1);
  return (
    <div className="flex h-24 items-end gap-1">
      {values.map((v, i) => (
        <div key={i} className="flex flex-1 flex-col items-center gap-1" title={`${labels?.[i] ?? i}: ${v}`}>
          <div
            className={`w-full rounded-t-md transition-all ${color}`}
            style={{ height: `${(v / max) * 100}%`, minHeight: v ? 2 : 0 }}
          />
          <span className="text-[9px] text-slate-400">{labels?.[i]?.slice(-2)}</span>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const { data: m } = useApi<Metrics>("/api/metrics");
  const { data: crises } = useApi<Crisis[]>("/api/crises");
  const [crisisId, setCrisisId] = useState("");
  const [lang, setLang] = useState("en");
  const [brief, setBrief] = useState<Briefing | null>(null);
  const [err, setErr] = useState<string | null>(null);

  if (!m) return <p className="text-sm text-slate-500">Loading metrics…</p>;
  const horizon = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() + (i + 1) * 864e5);
    return d.toISOString().slice(5, 10);
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Analytics & operational KPIs"
        sub={<>Unresolved cases, response times, utilisation, occupancy, AI override frequency and demand forecasts.</>}
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8 stagger">
        <Stat label="Unresolved" value={m.requests.open} tone="amber" icon="📋" />
        <Stat label="Critical" value={m.requests.critical} tone="red" icon="🚨" />
        <Stat label="Overdue" value={m.requests.overdue} tone="red" icon="⏰" />
        <Stat label="Avg first response" value={`${m.requests.avgFirstResponseMin} min`} icon="⚡" />
        <Stat label="Avg resolution" value={`${m.requests.avgResolutionHours} h`} icon="✅" />
        <Stat label="Resource utilisation" value={`${m.resources.utilisationPct}%`} tone="blue" icon="📦" />
        <Stat label="Shelter occupancy" value={`${m.shelters.occupancyPct}%`} tone="green" icon="🏠" />
        <Stat
          label="AI override rate"
          value={`${m.ai.overrideRatePct}%`}
          tone="purple"
          sub={`${m.ai.total} recommendations`}
          icon="⚖️"
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Open requests by category">
          <ul className="space-y-2">
            {m.requests.byCategory.map((c) => (
              <li key={c.category} className="text-sm">
                <div className="flex justify-between">
                  <span className="font-medium text-slate-700">{c.category}</span>
                  <span className="tabular-nums font-bold text-slate-900">{c.count}</span>
                </div>
                <div className="h-2 overflow-hidden rounded bg-slate-100 mt-1">
                  <div
                    className="h-full bg-[#005288]"
                    style={{ width: `${(c.count / Math.max(1, m.requests.open)) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Requests by status">
          <ul className="space-y-1.5 text-sm">
            {m.requests.byStatus.map((s) => (
              <li key={s.status} className="flex justify-between items-center py-0.5">
                <span className="capitalize text-slate-700">{s.status.replace("_", " ")}</span>
                <span className="tabular-nums font-bold text-slate-900">{s.count}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
            Average feedback {m.requests.avgFeedback.toFixed(1)} / 5 · Volunteers available {m.volunteers.available}/{m.volunteers.total}
          </p>
        </Card>
        <Card title="System health">
          <ul className="space-y-2 text-sm">
            <li>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Job queue:</span>
              <div className="flex flex-wrap gap-1">
                {Object.entries(m.system.jobs).map(([k, v]) => (
                  <Badge key={k} tone={k === "dead" && v ? "red" : "slate"}>
                    {k}: {v}
                  </Badge>
                ))}
              </div>
            </li>
            <li className="pt-2">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Circuit breakers:</span>
              {Object.keys(m.system.breakers).length === 0 ? (
                <Badge tone="green">all closed (healthy)</Badge>
              ) : (
                <div className="flex flex-wrap gap-1">
                  {Object.entries(m.system.breakers).map(([k, v]) => (
                    <Badge key={k} tone={v.open ? "red" : "green"}>
                      {k}: {v.open ? "OPEN" : "closed"} ({v.failures} fails)
                    </Badge>
                  ))}
                </div>
              )}
            </li>
            <li className="pt-2 border-t border-slate-100 text-xs text-slate-600 font-medium">
              Donations raised ${m.donations.raised.toLocaleString()} · spent ${m.donations.spent.toLocaleString()}
            </li>
          </ul>
        </Card>
      </div>
      <Card accent="blue" title="Demand forecast (7-day, weighted moving average + trend)">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {m.forecast.forecasts.map((f) => (
            <div key={f.category} className="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <p className="font-bold text-slate-900">{f.category}</p>
                <Badge tone={f.trend > 0.1 ? "red" : f.trend < -0.1 ? "green" : "slate"}>
                  trend {f.trend >= 0 ? "+" : ""}{f.trend}/day
                </Badge>
              </div>
              <p className="text-[11px] font-semibold text-slate-500 mt-2">Past 14 days</p>
              <Bars values={f.history} labels={m.forecast.days} color="bg-slate-400" />
              <p className="mt-2 text-[11px] font-semibold text-[#005288]">Next 7 days (forecast)</p>
              <Bars values={f.forecast} labels={horizon} color="bg-[#005288]" />
              <p className="mt-2 text-[11px] text-slate-500 font-medium">
                {f.rationale} <span className="font-bold text-slate-700">Confidence {Math.round(f.confidence * 100)}%.</span>
              </p>
            </div>
          ))}
        </div>
      </Card>
      <Card accent="blue" title="🧠 AI crisis briefing (multilingual)">
        <div className="flex flex-wrap gap-2.5">
          <select className={`${inputCls} max-w-xs`} value={crisisId} onChange={(e) => setCrisisId(e.target.value)}>
            <option value="">Select crisis</option>
            {crises?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select className={`${inputCls} w-32`} value={lang} onChange={(e) => setLang(e.target.value)}>
            {["en", "si", "ta", "es", "fr", "ar"].map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <Button
            disabled={!crisisId}
            onClick={async () => {
              setErr(null);
              try {
                setBrief(
                  await api<Briefing>("/api/ai/briefing", {
                    method: "POST",
                    json: { crisisId: Number(crisisId), language: lang },
                  })
                );
              } catch (e) {
                setErr((e as Error).message);
              }
            }}
          >
            Generate briefing
          </Button>
        </div>
        {err && (
          <div className="mt-2">
            <Alert tone="red">{err}</Alert>
          </div>
        )}
        {brief && (
          <div className="mt-3 rounded-2xl bg-blue-50/50 border border-blue-100 p-4 text-sm text-slate-800">
            <p className="font-medium leading-relaxed">{brief.summary.value}</p>
            {brief.translated && (
              <p className="mt-2 border-t border-blue-200/80 pt-2 font-medium" dir={lang === "ar" ? "rtl" : "ltr"}>
                {brief.translated}
              </p>
            )}
            <p className="mt-2 text-xs text-slate-500">
              Provider {brief.summary.provider} · confidence {Math.round(brief.summary.confidence * 100)}% · generated for authorised coordinators and logged.
            </p>
          </div>
        )}
      </Card>
      <Card title="KPI definitions">
        <Table head={["Metric", "Definition"]}>
          {[
            ["Unresolved cases", "Requests in submitted/under_review/verified/assigned/in_progress"],
            ["Average first response", "Mean minutes from submission to first verification/assignment"],
            ["Resource utilisation", "(total − available) / total across inventory lines"],
            ["Shelter occupancy", "Sum occupancy / sum capacity of open shelters"],
            ["AI override frequency", "(modified + rejected) / all decided recommendations"],
          ].map(([k, v]) => (
            <tr key={k}>
              <td className="px-2 py-1.5 font-bold text-slate-800">{k}</td>
              <td className="px-2 py-1.5 text-slate-600">{v}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}

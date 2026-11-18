"use client";

import { useState, useEffect } from "react";
import { api, useApi } from "@/lib/api-client";
import { Alert, Badge, Button, inputCls } from "@/components/ui";
import {
  IconActivity,
  IconAlertTriangle,
  IconCheckCircle2,
  IconClock,
  IconFileText,
  IconHome,
  IconPackage,
  IconRefresh,
  IconSearch,
  IconShieldCheck,
  IconUsers,
} from "@/components/citizen/icons";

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

function Bars({
  values,
  labels,
  color = "bg-slate-800",
}: {
  values: number[];
  labels?: string[];
  color?: string;
}) {
  const max = Math.max(...values, 1);
  return (
    <div className="flex h-24 items-end gap-1.5 pt-2">
      {values.map((v, i) => {
        const pct = Math.max(v ? 6 : 0, Math.round((v / max) * 100));
        return (
          <div
            key={i}
            className="flex flex-1 flex-col items-center gap-1 group relative cursor-pointer"
            title={`${labels?.[i] ?? i}: ${v}`}
          >
            <div
              className={`w-full rounded-t-md transition-all duration-300 group-hover:opacity-80 ${color}`}
              style={{ height: `${pct}%` }}
            />
            <span className="text-[9px] font-mono text-slate-400 group-hover:text-slate-700">
              {labels?.[i]?.slice(-2)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function AnalyticsPage() {
  const { data: m, reload, loading } = useApi<Metrics>("/api/metrics");
  const { data: crises } = useApi<Crisis[]>("/api/crises");
  const [crisisId, setCrisisId] = useState("");
  const [lang, setLang] = useState("en");
  const [brief, setBrief] = useState<Briefing | null>(null);
  const [generating, setGenerating] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Live Clock & Date matching other command dashboards
  const [currentTime, setCurrentTime] = useState("");
  const [currentDate, setCurrentDate] = useState("");

  useEffect(() => {
    function updateClock() {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("en-US", {
          hour12: true,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
      setCurrentDate(
        now.toLocaleDateString("en-US", {
          weekday: "short",
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      );
    }
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!m) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-blue-600 border-t-transparent" />
        <p className="text-xs font-semibold text-slate-600">
          Loading operational intelligence & predictive metrics…
        </p>
      </div>
    );
  }

  const horizon = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() + (i + 1) * 864e5);
    return d.toISOString().slice(5, 10);
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* ── 1. Top Command Header ── */}
      <div className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs">
        {/* Subtle decorative top accent line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-purple-600 to-emerald-500" />

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          {/* Left: Custom SVG Analytics App Icon + Title */}
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            <div className="relative shrink-0 h-[64px] w-[64px]">
              <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-lg">
                <rect width="64" height="64" rx="18" fill="url(#analyticsBg)" />
                <rect width="64" height="64" rx="18" fill="url(#analyticsShine)" />
                <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="17.25" stroke="white" strokeOpacity="0.16" strokeWidth="1.5" />

                {/* Analytical Bar Vectors */}
                <rect x="14" y="36" width="6" height="16" rx="2" fill="#38BDF8" fillOpacity="0.8" />
                <rect x="24" y="26" width="6" height="26" rx="2" fill="#38BDF8" />
                <rect x="34" y="18" width="6" height="34" rx="2" fill="#F97316" />
                <rect x="44" y="28" width="6" height="24" rx="2" fill="#10B981" />

                {/* Trend line */}
                <path d="M14 36L27 26L37 18L47 28" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="37" cy="18" r="3" fill="white" />

                <defs>
                  <linearGradient id="analyticsBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#0F172A" />
                    <stop offset="1" stopColor="#1E293B" />
                  </linearGradient>
                  <linearGradient id="analyticsShine" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                    <stop stopColor="white" stopOpacity="0.12" />
                    <stop offset="1" stopColor="white" stopOpacity="0" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#0F172A] whitespace-nowrap">
                  Operational Analytics & Predictive KPIs
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/90 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Telemetry Engine Active
                </span>
                <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-200/90 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                  SL-DMS Insights
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-[#64748B] leading-relaxed max-w-2xl">
                Unresolved case queues, response velocity benchmarks, resource utilization telemetry, and 7-day predictive demand forecasting.
              </p>
            </div>
          </div>

          {/* Right: Live Clock & Action Button */}
          <div className="flex flex-wrap items-center gap-2.5 xl:justify-end shrink-0">
            {/* Live Clock Pill */}
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-xs text-slate-700 shadow-2xs">
              <IconClock className="h-4 w-4 text-[#F97316]" />
              <span className="font-bold text-slate-800">{currentDate}</span>
              <span className="font-mono text-slate-500 font-semibold">• {currentTime}</span>
            </div>

            {/* Refresh Button */}
            <button
              type="button"
              onClick={() => reload()}
              disabled={loading}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition cursor-pointer disabled:opacity-50 shadow-2xs"
              title="Refresh Analytics Telemetry"
            >
              <IconRefresh className={`h-4 w-4 ${loading ? "animate-spin text-blue-600" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {/* ── 2. Executive Dual-Tier Operational KPI Grid ── */}
      <div className="space-y-4">
        {/* Tier 1: 4 Vital Crisis Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Unresolved Cases */}
          <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/50 to-white p-5 shadow-xs border-l-4 border-l-[#2563EB] hover:shadow-md transition">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Unresolved Cases
                </span>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-4xl font-black text-[#172033] tabular-nums">
                    {m.requests.open}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">of {m.requests.total} Total</span>
                </div>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 shadow-2xs">
                <IconFileText className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-4 border-t border-blue-100 pt-3 flex items-center justify-between text-xs">
              <span className="text-slate-600 font-medium">In triage or field queue</span>
              <span className="rounded-md bg-blue-100 text-blue-800 px-2 py-0.5 text-[10px] font-black uppercase">
                Active
              </span>
            </div>
          </div>

          {/* Card 2: Critical Immediate */}
          <div className="rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50/50 to-white p-5 shadow-xs border-l-4 border-l-[#DC2626] hover:shadow-md transition">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
                  Critical Immediate
                </span>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-4xl font-black text-rose-600 tabular-nums">
                    {m.requests.critical}
                  </span>
                  <span className="text-xs font-semibold text-rose-500">P1 Triage</span>
                </div>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 shadow-2xs">
                <IconAlertTriangle className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-4 border-t border-rose-100 pt-3 flex items-center justify-between text-xs">
              <span className="text-rose-700 font-bold flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-ping" />
                Urgent Dispatch
              </span>
              <span className="rounded-md bg-rose-100 text-rose-800 px-2 py-0.5 text-[10px] font-black uppercase">
                Critical
              </span>
            </div>
          </div>

          {/* Card 3: SLA Overdue Incidents */}
          <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/50 to-white p-5 shadow-xs border-l-4 border-l-[#F59E0B] hover:shadow-md transition">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                  SLA Breaches
                </span>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-4xl font-black text-amber-600 tabular-nums">
                    {m.requests.overdue}
                  </span>
                  <span className="text-xs font-semibold text-amber-600">Delayed</span>
                </div>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 shadow-2xs">
                <IconClock className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-4 border-t border-amber-100 pt-3 flex items-center justify-between text-xs">
              <span className="text-amber-700 font-bold">Past response deadline</span>
              <span className="rounded-md bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-black uppercase">
                Overdue
              </span>
            </div>
          </div>

          {/* Card 4: Average First Response */}
          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/50 to-white p-5 shadow-xs border-l-4 border-l-[#059669] hover:shadow-md transition">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Avg First Response
                </span>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-4xl font-black text-emerald-700 tabular-nums">
                    {m.requests.avgFirstResponseMin}
                  </span>
                  <span className="text-base font-bold text-emerald-600">min</span>
                </div>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 shadow-2xs">
                <IconCheckCircle2 className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-4 border-t border-emerald-100 pt-3 flex items-center justify-between text-xs">
              <span className="text-emerald-700 font-semibold">Triage to contact</span>
              <span className="rounded-md bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-black uppercase">
                Optimal
              </span>
            </div>
          </div>
        </div>

        {/* Tier 2: 4 Secondary Operational Performance Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 5. Avg Resolution Time */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs border-l-4 border-l-[#0284C7] hover:shadow-sm transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Avg Resolution
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <IconActivity className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-black text-[#172033] tabular-nums">
                {m.requests.avgResolutionHours} h
              </span>
              <span className="text-xs font-semibold text-emerald-600">
                {m.requests.fulfilled} cases fulfilled
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Total duration to relief completion</p>
          </div>

          {/* 6. Resource Utilisation */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs border-l-4 border-l-[#F97316] hover:shadow-sm transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Resource Utilisation
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                <IconPackage className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-black text-[#172033] tabular-nums">
                {m.resources.utilisationPct}%
              </span>
              <span className="text-xs font-semibold text-orange-600">
                {m.resources.lowStock} low-stock lines
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-[#F97316] rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, m.resources.utilisationPct)}%` }}
              />
            </div>
          </div>

          {/* 7. Shelter Occupancy */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs border-l-4 border-l-[#10B981] hover:shadow-sm transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Shelter Occupancy
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <IconHome className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-black text-[#172033] tabular-nums">
                {m.shelters.occupancyPct}%
              </span>
              <span className="text-xs font-semibold text-slate-500">
                {m.shelters.occupancy} / {m.shelters.capacity} beds
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, m.shelters.occupancyPct)}%` }}
              />
            </div>
          </div>

          {/* 8. AI Override Rate */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs border-l-4 border-l-[#9333EA] hover:shadow-sm transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                AI Override Rate
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                <span className="text-xs font-bold">🤖</span>
              </div>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-black text-[#172033] tabular-nums">
                {m.ai.overrideRatePct}%
              </span>
              <span className="text-xs font-semibold text-purple-600">
                {m.ai.total} recommendations
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              Confidence {m.ai.avgConfidencePct}% · Human verified
            </p>
          </div>
        </div>
      </div>

      {/* ── 3. Operational Analysis Grid (3 Cards) ── */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Card 1: Open Requests by Category */}
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-sm text-[#172033]">Open Requests by Category</h3>
              <span className="text-xs font-semibold text-slate-400">Distribution</span>
            </div>
            <ul className="mt-4 space-y-3">
              {m.requests.byCategory.map((c) => {
                const pct = Math.round((c.count / Math.max(1, m.requests.open)) * 100);
                return (
                  <li key={c.category} className="text-xs">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-slate-700 capitalize flex items-center gap-1.5">
                        {c.category === "rescue" && "🌊"}
                        {c.category === "medicine" && "💊"}
                        {c.category === "food_water" && "🥫"}
                        {c.category === "shelter" && "⛺"}
                        {c.category === "landslide" && "⛰️"}
                        {c.category}
                      </span>
                      <span className="tabular-nums font-mono font-bold text-slate-900">
                        {c.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full bg-slate-800 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500">
            Real-time categorization driven by NLP emergency classifiers.
          </p>
        </div>

        {/* Card 2: Lifecycle Status & Volunteer Readiness */}
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-sm text-[#172033]">Requests by Workflow Status</h3>
              <span className="text-xs font-semibold text-slate-400">Lifecycle</span>
            </div>
            <ul className="mt-4 space-y-2.5">
              {m.requests.byStatus.map((s) => (
                <li
                  key={s.status}
                  className="flex items-center justify-between text-xs p-2 rounded-xl bg-[#F8FAFC] border border-slate-100"
                >
                  <span className="font-semibold text-slate-700 capitalize">
                    {s.status.replace("_", " ")}
                  </span>
                  <span className="font-bold text-slate-900 tabular-nums bg-white px-2 py-0.5 rounded-lg border border-slate-200">
                    {s.count}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
            <div className="flex items-center justify-between">
              <span>Citizen Satisfaction:</span>
              <span className="font-bold text-amber-600">⭐ {m.requests.avgFeedback.toFixed(1)} / 5.0</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Volunteer Responders:</span>
              <span className="font-bold text-emerald-700">
                {m.volunteers.available} of {m.volunteers.total} active
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: System Health & Circuit Breakers */}
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-sm text-[#172033]">Infrastructure & Health</h3>
              <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Operational
              </span>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <p className="font-semibold text-slate-500 mb-1.5">Background Async Queue</p>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(m.system.jobs).map(([k, v]) => (
                    <span
                      key={k}
                      className={`rounded-lg px-2 py-1 text-[11px] font-bold border ${
                        k === "dead" && v > 0
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      {k}: {v}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="font-semibold text-slate-500 mb-1.5">API Circuit Breakers</p>
                <div className="flex flex-wrap gap-1.5">
                  {Object.keys(m.system.breakers).length === 0 ? (
                    <span className="rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 text-[11px] font-bold">
                      ✓ All services operational
                    </span>
                  ) : (
                    Object.entries(m.system.breakers).map(([k, v]) => (
                      <span
                        key={k}
                        className={`rounded-lg px-2 py-1 text-[11px] font-bold border ${
                          v.open
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-emerald-50 text-emerald-800 border-emerald-200"
                        }`}
                      >
                        {k}: {v.open ? "OPEN" : "OK"} ({v.failures} fails)
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
            <div className="flex justify-between items-center mb-1">
              <span>Emergency Relief Funds:</span>
              <span className="font-bold text-slate-800">
                ${m.donations.spent.toLocaleString()} / ${m.donations.raised.toLocaleString()}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((m.donations.spent / Math.max(1, m.donations.raised)) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── 4. 7-Day Predictive Demand Forecast ── */}
      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-[#172033]">
                AI Demand Forecast Engine (7-Day Predictive Projection)
              </h3>
              <span className="rounded-full bg-purple-50 border border-purple-200 px-2.5 py-0.5 text-[11px] font-bold text-purple-700">
                Weighted Moving Average
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Anticipated influx by category based on historical rainfall correlation and 14-day trailing moving average.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-slate-300" />
              <span className="text-slate-500">Past 14 Days</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-violet-600" />
              <span className="text-purple-700 font-bold">Predicted Next 7 Days</span>
            </span>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {m.forecast.forecasts.map((f) => (
            <div
              key={f.category}
              className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 flex flex-col justify-between hover:border-purple-300 transition"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="font-bold text-sm text-[#172033] capitalize flex items-center gap-1.5">
                    {f.category === "rescue" && "🌊"}
                    {f.category === "medicine" && "💊"}
                    {f.category === "food_water" && "🥫"}
                    {f.category === "shelter" && "⛺"}
                    {f.category === "landslide" && "⛰️"}
                    {f.category}
                  </p>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-black uppercase tracking-wider border ${
                      f.trend > 0.1
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : f.trend < -0.1
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    Trend {f.trend >= 0 ? "+" : ""}
                    {f.trend}/day
                  </span>
                </div>

                <div className="space-y-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Historical Trajectory
                    </span>
                    <Bars values={f.history} labels={m.forecast.days} color="bg-slate-300" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700">
                      AI Projected Influx
                    </span>
                    <Bars values={f.forecast} labels={horizon} color="bg-gradient-to-t from-violet-600 to-purple-500" />
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-200/80 flex items-center justify-between text-[11px] text-slate-500">
                <span className="truncate max-w-[190px]">{f.rationale}</span>
                <span className="font-bold text-purple-700 shrink-0">
                  {Math.round(f.confidence * 100)}% Conf.
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── 5. Multilingual AI Crisis Briefing Generator ── */}
      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs border-l-4 border-l-purple-600">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-[#172033]">
                🧠 AI Operational Crisis Briefing (Multilingual Synthesis)
              </h3>
              <span className="rounded-full bg-purple-50 border border-purple-200 px-2.5 py-0.5 text-[11px] font-bold text-purple-700">
                NLP Intelligence
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Generates executive summary briefs synthesized across live field telemetry, incident reports, and weather models.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <select
            className={`${inputCls} max-w-xs text-xs`}
            value={crisisId}
            onChange={(e) => setCrisisId(e.target.value)}
          >
            <option value="">Select Crisis Event…</option>
            {crises?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            className={`${inputCls} w-32 text-xs`}
            value={lang}
            onChange={(e) => setLang(e.target.value)}
          >
            <option value="en">English (EN)</option>
            <option value="si">සිංහල (Sinhala)</option>
            <option value="ta">தமிழ் (Tamil)</option>
            <option value="fr">Français (FR)</option>
            <option value="es">Español (ES)</option>
            <option value="ar">العربية (Arabic)</option>
          </select>

          <Button
            disabled={!crisisId || generating}
            onClick={async () => {
              setErr(null);
              setGenerating(true);
              try {
                const res = await api<Briefing>("/api/ai/briefing", {
                  method: "POST",
                  json: { crisisId: Number(crisisId), language: lang },
                });
                setBrief(res);
              } catch (e) {
                setErr((e as Error).message);
              } finally {
                setGenerating(false);
              }
            }}
          >
            {generating ? "Generating Briefing…" : "⚡ Synthesize Briefing"}
          </Button>
        </div>

        {err && (
          <div className="mt-3">
            <Alert>{err}</Alert>
          </div>
        )}

        {brief && (
          <div className="mt-4 rounded-2xl bg-[#F8FAFC] border border-purple-200 p-5 text-sm space-y-3 animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="font-bold text-xs uppercase tracking-wider text-purple-900">
                Executive Synthesis Output
              </span>
              <span className="text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                Confidence: {Math.round(brief.summary.confidence * 100)}% · Model: {brief.summary.provider}
              </span>
            </div>

            <p className="text-slate-800 leading-relaxed font-medium">{brief.summary.value}</p>

            {brief.translated && (
              <div
                className="mt-3 pt-3 border-t border-slate-200 text-slate-800 leading-relaxed font-medium"
                dir={lang === "ar" ? "rtl" : "ltr"}
              >
                <p className="text-[11px] font-bold text-slate-400 mb-1">
                  Translated Output ({lang.toUpperCase()}):
                </p>
                <p>{brief.translated}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── 6. KPI Definitions Table ── */}
      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs">
        <h3 className="font-bold text-sm text-[#172033] mb-1">Operational Metric Standards & Formulas</h3>
        <p className="text-xs text-[#64748B] mb-3">
          Standardized formulas utilized across NEOC for emergency logistics benchmarking.
        </p>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-2.5 px-4">Metric</th>
                <th className="py-2.5 px-4">Standard Formula / Definition</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[
                [
                  "Unresolved cases",
                  "Requests in submitted / under_review / verified / assigned / in_progress state",
                ],
                [
                  "Average first response",
                  "Mean duration (minutes) from submission to first verification or unit assignment",
                ],
                [
                  "Resource utilisation",
                  "(total − available) / total across all registered inventory logistics lines",
                ],
                [
                  "Shelter occupancy",
                  "Sum current occupancy / sum capacity across all operational assembly centers",
                ],
                [
                  "AI override frequency",
                  "(modified + rejected) / all decided automated triage recommendations",
                ],
              ].map(([k, v]) => (
                <tr key={k} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-bold text-slate-800">{k}</td>
                  <td className="py-2.5 px-4 text-slate-600">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

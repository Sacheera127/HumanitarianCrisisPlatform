"use client";

import Link from "next/link";
import { useEffect, useState, useMemo } from "react";
import { api, fmtAgo, useApi } from "@/lib/api-client";
import { Badge, Empty, priorityLabel, statusTone } from "@/components/ui";
import {
  IconAlertTriangle,
  IconClock,
  IconFileText,
  IconHome,
  IconMapPin,
  IconPackage,
  IconRefresh,
  IconSearch,
  IconActivity,
  IconUsers,
  IconCheckCircle2,
  IconRadio,
  IconShield,
  IconWaves,
  IconHeartPulse,
} from "@/components/citizen/icons";

interface Req {
  id: number;
  referenceCode: string;
  title: string;
  category: string;
  status: string;
  priorityScore: number | null;
  createdAt: string;
  dueAt: string | null;
  locationText: string;
  peopleAffected: number;
  escalated: boolean;
  suspicious: boolean;
  requesterName: string;
  assignedToId: number | null;
  medicalEmergency: boolean;
  hasVulnerablePersons: boolean;
}

interface Crisis {
  id: number;
  name: string;
  type: string;
  severity: number;
  status: string;
  region: string;
  country: string;
}

interface Metrics {
  requests: {
    open: number;
    critical: number;
    overdue: number;
    escalated: number;
    suspicious: number;
    awaitingTriage: number;
    avgFirstResponseMin: number;
    fulfilled: number;
  };
  shelters: {
    occupancyPct: number;
    full: number;
    count: number;
  };
  resources: {
    lowStock: number;
    utilisationPct: number;
  };
  volunteers: {
    available: number;
  };
  ai: {
    pending: number;
    overrideRatePct: number;
  };
  system: {
    jobs: Record<string, number>;
  };
}

const FILTERS = [
  ["open", "All Open", "📋"],
  ["overdue=1&status=open", "Overdue SLA", "⏰"],
  ["escalated=1&status=open", "Escalated", "⬆️"],
  ["suspicious=1&status=open", "Flagged", "⚠️"],
  ["under_review", "Awaiting Triage", "🔍"],
  ["assigned", "Assigned", "👤"],
  ["in_progress", "In Progress", "⚡"],
  ["fulfilled", "Fulfilled", "✅"],
  ["closed", "Closed", "📁"],
];

export default function DashboardPage() {
  const [filter, setFilter] = useState("open");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const qs = filter.includes("=") ? filter : `status=${filter}`;
  const { data: reqs, reload, loading: loadingReqs } = useApi<Req[]>(`/api/requests?${qs}`);
  const { data: m, reload: reloadM, loading: loadingM } = useApi<Metrics>("/api/metrics");
  const { data: crises } = useApi<Crisis[]>("/api/crises");
  const active = crises?.find((c) => c.status === "active");
  const [tick, setTick] = useState<string | null>(null);

  // Live Clock & Date matching Shelter Command Center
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

  // Poll the async worker so queued AI analyses complete while the dashboard is open
  useEffect(() => {
    const run = async () => {
      try {
        const r = await api<{ processed: unknown[] }>("/api/jobs/process", { method: "POST" });
        if (r.processed.length) {
          setTick(`Synced ${r.processed.length} telemetry event(s)`);
          reload();
          reloadM();
        }
      } catch {}
    };
    run();
    const t = setInterval(run, 10000);
    return () => clearInterval(t);
  }, [reload, reloadM]);

  // Client-side search and category filtering
  const filteredReqs = useMemo(() => {
    if (!reqs) return [];
    return reqs.filter((r) => {
      if (selectedCategory !== "all" && r.category?.toLowerCase() !== selectedCategory.toLowerCase()) {
        return false;
      }
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      return (
        r.title.toLowerCase().includes(q) ||
        r.referenceCode.toLowerCase().includes(q) ||
        r.requesterName.toLowerCase().includes(q) ||
        r.locationText.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
      );
    });
  }, [reqs, searchTerm, selectedCategory]);

  // Extract unique categories
  const categories = useMemo(() => {
    if (!reqs) return [];
    const set = new Set(reqs.map((r) => r.category).filter(Boolean));
    return Array.from(set);
  }, [reqs]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* ── 1. Top Mission Control Header ── */}
      <div className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs">
        {/* Subtle decorative top bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-[#F97316] to-emerald-500" />

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          {/* Left: Custom Radar App Icon + Title */}
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            {/* Custom High-Tech Tactical Radar Icon */}
            <div className="relative shrink-0 h-[64px] w-[64px]">
              <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-xl">
                {/* Outer frame */}
                <rect width="64" height="64" rx="18" fill="url(#cmdBg)" />
                <rect width="64" height="64" rx="18" fill="url(#cmdGlow)" />
                <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="17.25" stroke="white" strokeOpacity="0.16" strokeWidth="1.5" />

                {/* Radar Grid Circles */}
                <circle cx="32" cy="32" r="22" stroke="#38BDF8" strokeOpacity="0.2" strokeWidth="1.5" strokeDasharray="3 3" />
                <circle cx="32" cy="32" r="14" stroke="#38BDF8" strokeOpacity="0.4" strokeWidth="1.5" />
                <circle cx="32" cy="32" r="6" fill="#F97316" />

                {/* Pulsing Beacon Dot */}
                <circle cx="32" cy="32" r="2.5" fill="white" />

                {/* Tactical Reticle Lines */}
                <line x1="32" y1="6" x2="32" y2="15" stroke="#F97316" strokeWidth="2" strokeLinecap="round" />
                <line x1="32" y1="49" x2="32" y2="58" stroke="#F97316" strokeWidth="2" strokeLinecap="round" />
                <line x1="6" y1="32" x2="15" y2="32" stroke="#F97316" strokeWidth="2" strokeLinecap="round" />
                <line x1="49" y1="32" x2="58" y2="32" stroke="#F97316" strokeWidth="2" strokeLinecap="round" />

                {/* Blip */}
                <circle cx="44" cy="22" r="2.5" fill="#10B981" />
                <circle cx="44" cy="22" r="4.5" stroke="#10B981" strokeOpacity="0.5" strokeWidth="1" />

                <defs>
                  <linearGradient id="cmdBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#0B132B" />
                    <stop offset="1" stopColor="#1C2541" />
                  </linearGradient>
                  <radialGradient id="cmdGlow" cx="50%" cy="50%" r="50%">
                    <stop stopColor="#38BDF8" stopOpacity="0.12" />
                    <stop offset="1" stopColor="#0B132B" stopOpacity="0" />
                  </radialGradient>
                </defs>
              </svg>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#0F172A] whitespace-nowrap">
                  National Emergency Operations Command
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/90 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live Coordination Active
                </span>
                <span className="inline-flex items-center rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-2xs">
                  SL-DMS · Level 4
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-[#64748B] leading-relaxed max-w-2xl">
                Real-time multi-agency situational telemetry, priority incident triage, and automated resource dispatch across national response networks.
              </p>
            </div>
          </div>

          {/* Right Side: Live Clock, AI Review Queue & Refresh */}
          <div className="flex flex-wrap items-center gap-2.5 xl:justify-end shrink-0">
            {/* Live Clock Pill */}
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-xs text-slate-700 shadow-2xs">
              <IconClock className="h-4 w-4 text-[#F97316]" />
              <span className="font-bold text-slate-800">{currentDate}</span>
              <span className="font-mono text-slate-500 font-semibold">• {currentTime}</span>
            </div>

            {/* AI Review Queue */}
            <Link href="/dashboard/ai">
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-2xl border border-purple-200 bg-purple-50/80 hover:bg-purple-100 px-4 py-2.5 text-xs font-bold text-purple-900 shadow-2xs transition cursor-pointer"
              >
                <span>🧠 AI Triage Queue</span>
                {m && m.ai.pending > 0 && (
                  <span className="rounded-full bg-purple-600 px-2 py-0.5 text-[10px] font-black text-white shadow-xs">
                    {m.ai.pending}
                  </span>
                )}
              </button>
            </Link>

            {/* Analytics */}
            <Link href="/dashboard/analytics">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-2xs transition cursor-pointer"
              >
                <IconActivity className="h-4 w-4 text-blue-600" />
                <span>Analytics</span>
              </button>
            </Link>

            {/* Telemetry Refresh */}
            <button
              type="button"
              onClick={() => {
                reload();
                reloadM();
              }}
              disabled={loadingReqs || loadingM}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition cursor-pointer disabled:opacity-50 shadow-2xs"
              title="Refresh Crisis Telemetry"
            >
              <IconRefresh className={`h-4 w-4 ${loadingReqs || loadingM ? "animate-spin text-blue-600" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {/* ── 2. Active Crisis Incident Card (Clean Luxury Light Theme) ── */}
      {active && (
        <div className="rounded-3xl border border-[#E2E8F0] bg-white p-6 sm:p-7 shadow-xs border-l-4 border-l-[#F97316]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Left Column: Disaster Metadata & Telemetry */}
            <div className="space-y-3.5 max-w-3xl">
              {/* Badges strip */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200/90 px-3 py-1 text-xs font-black text-rose-700">
                  <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
                  ACTIVE OPERATION · {active.type.toUpperCase()}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200/80 px-3 py-1 text-xs font-bold text-slate-700">
                  <IconMapPin className="h-3.5 w-3.5 text-[#F97316]" />
                  {active.region}, {active.country}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/90 px-3 py-1 text-xs font-bold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Multi-Agency Mutual Aid Active
                </span>
              </div>

              {/* Title & Description */}
              <div>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#0F172A]">
                  {active.name}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#64748B] leading-relaxed max-w-2xl">
                  Continuous high-intensity precipitation causing river basin overflow. Immediate water rescue and high-ground evacuation protocols enforced across affected divisional secretariats.
                </p>
              </div>

              {/* Real-time incident breakdown chips (Light luxury pills) */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-1.5 text-xs">
                  <span className="text-slate-500 font-medium">Open Cases: </span>
                  <span className="font-bold text-[#0F172A] tabular-nums">{m?.requests.open ?? 5}</span>
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-1.5 text-xs text-rose-800">
                  <span className="text-rose-600 font-medium">Critical (P1): </span>
                  <span className="font-black text-rose-700 tabular-nums">{m?.requests.critical ?? 2}</span>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-1.5 text-xs text-amber-800">
                  <span className="text-amber-600 font-medium">SLA Overdue: </span>
                  <span className="font-black text-amber-700 tabular-nums">{m?.requests.overdue ?? 5}</span>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-1.5 text-xs text-emerald-800">
                  <span className="text-emerald-600 font-medium">Evacuees Housed: </span>
                  <span className="font-bold text-emerald-700 tabular-nums">495 citizens</span>
                </div>
              </div>
            </div>

            {/* Right Column: Clean Telemetry Box with Severity Meter & Tactical Map Action */}
            <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-4 shrink-0 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 sm:p-5 shadow-2xs">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-4 text-xs">
                  <span className="font-bold uppercase tracking-wider text-slate-500">
                    Disaster Severity Scale
                  </span>
                  <span className="rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-black text-rose-700">
                    Level {active.severity}/5 · Extreme Risk
                  </span>
                </div>

                {/* Modern Clean Severity Bar */}
                <div className="flex items-center gap-1.5 pt-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div
                      key={i}
                      className={`h-7 w-3 rounded-full transition-all duration-300 ${
                        i < active.severity
                          ? "bg-gradient-to-t from-[#EA580C] to-[#DC2626]"
                          : "bg-slate-200"
                      }`}
                    />
                  ))}
                  <span className="ml-2 text-xs font-black text-slate-700">
                    {Math.round((active.severity / 5) * 100)}% Max
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">Telemetry synced with DM Centre</p>
              </div>

              <Link href="/dashboard/map" className="w-full sm:w-auto">
                <button
                  type="button"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white px-5 py-2.5 text-xs font-bold shadow-xs transition cursor-pointer"
                >
                  <IconMapPin className="h-4 w-4 text-[#F97316]" />
                  <span>Launch Tactical Map →</span>
                </button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ── 3. Executive Dual-Tier Operational Grid ── */}
      {m && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Executive Situation Telemetry
            </h3>
            <span className="text-[11px] font-semibold text-slate-400">Live SLA & Resource Sync</span>
          </div>

          {/* Tier 1: 4 Vital Crisis Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Critical Immediate */}
            <div className="rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50/60 to-white p-5 shadow-xs border-l-4 border-l-[#DC2626] hover:shadow-md transition">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
                    Critical Immediate (P1)
                  </span>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-4xl font-black text-rose-600 tabular-nums">
                      {m.requests.critical}
                    </span>
                    <span className="text-xs font-semibold text-rose-500">Cases</span>
                  </div>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 shadow-2xs">
                  <IconAlertTriangle className="h-6 w-6" />
                </div>
              </div>
              <div className="mt-4 border-t border-rose-100 pt-3 flex items-center justify-between text-xs">
                <span className="text-rose-700 font-bold flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-ping" />
                  Immediate Dispatch
                </span>
                <span className="rounded-md bg-rose-100 text-rose-800 px-2 py-0.5 text-[10px] font-black uppercase">
                  P1 Priority
                </span>
              </div>
            </div>

            {/* Card 2: Open Assistance Requests */}
            <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/60 to-white p-5 shadow-xs border-l-4 border-l-[#2563EB] hover:shadow-md transition">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    Open Assistance Requests
                  </span>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-4xl font-black text-[#172033] tabular-nums">
                      {m.requests.open}
                    </span>
                    <span className="text-xs font-semibold text-blue-600">Active</span>
                  </div>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 shadow-2xs">
                  <IconFileText className="h-6 w-6" />
                </div>
              </div>
              <div className="mt-4 border-t border-blue-100 pt-3 flex items-center justify-between text-xs">
                <span className="text-slate-600 font-medium">Assigned to response units</span>
                <span className="rounded-md bg-blue-100 text-blue-800 px-2 py-0.5 text-[10px] font-black uppercase">
                  Queue Active
                </span>
              </div>
            </div>

            {/* Card 3: SLA Overdue Incidents */}
            <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/60 to-white p-5 shadow-xs border-l-4 border-l-[#F59E0B] hover:shadow-md transition">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                    SLA Deadline Breaches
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
                <span className="text-amber-700 font-bold">Exceeded 2h initial SLA</span>
                <span className="rounded-md bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-black uppercase">
                  Escalate
                </span>
              </div>
            </div>

            {/* Card 4: Average First Response */}
            <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/60 to-white p-5 shadow-xs border-l-4 border-l-[#059669] hover:shadow-md transition">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Average Response Time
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
                <span className="text-emerald-700 font-semibold">Triage to field unit contact</span>
                <span className="rounded-md bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-black uppercase">
                  Optimal
                </span>
              </div>
            </div>
          </div>

          {/* Tier 2: 4 Secondary Operational Telemetry Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 5. Shelter Bed Capacity */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs border-l-4 border-l-[#4F46E5] hover:shadow-sm transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Shelter Occupancy
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <IconHome className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-black text-[#172033] tabular-nums">
                  {m.shelters.occupancyPct}%
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  {m.shelters.full} of {m.shelters.count || 4} centers full
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, m.shelters.occupancyPct)}%` }}
                />
              </div>
            </div>

            {/* 6. AI Triage In-Review */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs border-l-4 border-l-[#0284C7] hover:shadow-sm transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Awaiting AI Triage
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <IconSearch className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-black text-[#172033] tabular-nums">
                  {m.requests.awaitingTriage}
                </span>
                <span className="text-xs font-semibold text-sky-600">Pending review</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">Automated NLP priority scoring</p>
            </div>

            {/* 7. Escalated to District Secretariat */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs border-l-4 border-l-[#9333EA] hover:shadow-sm transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Escalated Incidents
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                  <span className="text-xs font-bold">⬆️</span>
                </div>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-black text-[#172033] tabular-nums">
                  {m.requests.escalated}
                </span>
                <span className="text-xs font-semibold text-purple-600">High level</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">District Sec & Tri-Forces liaison</p>
            </div>

            {/* 8. Supply Depletion Alert */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs border-l-4 border-l-[#EA580C] hover:shadow-sm transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Critical Supplies
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                  <IconPackage className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-black text-[#172033] tabular-nums">
                  {m.resources.lowStock}
                </span>
                <span className="text-xs font-semibold text-orange-600">Low stock lines</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">Disaster relief warehouses notified</p>
            </div>
          </div>
        </div>
      )}

      {/* ── 4. Assistance Request Dispatch Queue ── */}
      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs">
        {/* Header & Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="text-lg font-black text-[#172033]">Assistance Request Dispatch Queue</h3>
              <span className="rounded-full bg-slate-900 px-3 py-0.5 text-xs font-black text-white">
                {filteredReqs.length} Active
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Prioritized citizen requests dynamically triaged by NLP urgency, vulnerability flags, and SLA deadlines.
            </p>
          </div>

          {/* Quick Search & Category Dropdown */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Category Filter */}
            {categories.length > 0 && (
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="h-9 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-xs font-bold text-slate-700 focus:border-[#F97316] focus:outline-none transition cursor-pointer"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c} className="capitalize">
                    {c}
                  </option>
                ))}
              </select>
            )}

            {/* Instant Search Bar */}
            <div className="relative w-full sm:w-64">
              <IconSearch className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search reference, victim, location..."
                className="h-9 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-9 pr-8 text-xs text-[#172033] focus:border-[#F97316] focus:bg-white focus:outline-none transition"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2.5 top-2.5 text-xs text-slate-400 hover:text-slate-600"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 py-3 border-b border-slate-100 overflow-x-auto">
          {FILTERS.map(([v, l, icon]) => (
            <button
              key={v}
              type="button"
              onClick={() => setFilter(v)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition cursor-pointer shrink-0 ${
                filter === v
                  ? "bg-[#0F172A] text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span>{icon}</span>
              <span>{l}</span>
            </button>
          ))}
        </div>

        {/* High-Fidelity Requests Table */}
        <div className="mt-4">
          {!reqs ? (
            <div className="py-16 text-center text-xs text-slate-500">
              <div className="inline-block h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-[#F97316] mb-3" />
              <p className="font-semibold text-slate-700">Connecting to National Telemetry Engine…</p>
            </div>
          ) : filteredReqs.length === 0 ? (
            <div className="py-12 text-center">
              <Empty>No emergency requests match your current filters.</Empty>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-3.5 px-4">Priority Score</th>
                    <th className="py-3.5 px-4">Incident / Requester</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">People</th>
                    <th className="py-3.5 px-4">Dispatch Status</th>
                    <th className="py-3.5 px-4">SLA Deadline</th>
                    <th className="py-3.5 px-4">Risk Flags</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredReqs.map((r) => {
                    const overdue =
                      r.dueAt &&
                      new Date(r.dueAt) < new Date() &&
                      !["fulfilled", "closed", "rejected", "merged"].includes(r.status);

                    return (
                      <tr key={r.id} className="hover:bg-slate-50/80 transition group">
                        {/* Priority Score Gauge */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`grid h-10 w-10 place-items-center rounded-xl text-xs font-black tabular-nums shadow-xs ${
                                r.priorityScore == null
                                  ? "bg-slate-100 text-slate-500"
                                  : r.priorityScore >= 75
                                  ? "bg-gradient-to-br from-rose-500 to-rose-700 text-white shadow-rose-500/30"
                                  : r.priorityScore >= 55
                                  ? "bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-amber-500/30"
                                  : r.priorityScore >= 35
                                  ? "bg-gradient-to-br from-blue-500 to-indigo-600 text-white"
                                  : "bg-slate-200 text-slate-700"
                              }`}
                            >
                              {r.priorityScore ?? "—"}
                            </span>
                            <div>
                              <span className="text-[10px] font-black uppercase tracking-wider block text-slate-700">
                                {priorityLabel(r.priorityScore)}
                              </span>
                              <span className="text-[10px] text-slate-400">Score</span>
                            </div>
                          </div>
                        </td>

                        {/* Title, Ref, Requester & Geo */}
                        <td className="py-3.5 px-4 max-w-md">
                          <p className="font-bold text-sm text-[#0F172A] group-hover:text-[#F97316] transition line-clamp-1">
                            {r.title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                            <span className="font-mono font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded text-[10px] border border-slate-200/80">
                              {r.referenceCode}
                            </span>
                            <span>•</span>
                            <span className="font-semibold text-slate-700">{r.requesterName}</span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1 text-slate-500 truncate max-w-[180px]">
                              <IconMapPin className="h-3 w-3 text-[#F97316] shrink-0" />
                              {r.locationText}
                            </span>
                          </div>
                        </td>

                        {/* Category */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 capitalize">
                            {r.category === "rescue" && "🌊 Rescue"}
                            {r.category === "medicine" && "💊 Medical"}
                            {r.category === "food_water" && "🥫 Rations"}
                            {r.category === "shelter" && "⛺ Shelter"}
                            {r.category === "landslide" && "⛰️ Landslide"}
                            {!["rescue", "medicine", "food_water", "shelter", "landslide"].includes(
                              r.category
                            ) && r.category}
                          </span>
                        </td>

                        {/* People Affected */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 font-bold text-slate-800 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg">
                            <IconUsers className="h-3.5 w-3.5 text-slate-500" />
                            <span>{r.peopleAffected}</span>
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <Badge tone={statusTone(r.status)}>
                            {r.status.replace("_", " ").toUpperCase()}
                          </Badge>
                        </td>

                        {/* Age & SLA */}
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                          <p className="text-slate-600 font-semibold">{fmtAgo(r.createdAt)}</p>
                          {r.dueAt && (
                            <p
                              className={`mt-0.5 text-[11px] font-bold ${
                                overdue ? "text-rose-600 animate-pulse" : "text-slate-400"
                              }`}
                            >
                              {overdue ? "⚠️ OVERDUE " : "due "}
                              {fmtAgo(r.dueAt)}
                            </p>
                          )}
                        </td>

                        {/* Risk Flags */}
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1">
                            {r.medicalEmergency && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                                🏥 Medical
                              </span>
                            )}
                            {r.hasVulnerablePersons && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                🧓 Vulnerable
                              </span>
                            )}
                            {r.escalated && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-purple-50 border border-purple-200 px-2 py-0.5 text-[10px] font-bold text-purple-800">
                                ⬆️ Escalated
                              </span>
                            )}
                            {r.suspicious && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                                ⚠️ Verify
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Action Link */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <Link
                            href={`/dashboard/requests/${r.id}`}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 px-4 py-2 text-xs font-bold text-white shadow-2xs transition cursor-pointer"
                          >
                            <span>Open Dossier</span>
                            <span>→</span>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

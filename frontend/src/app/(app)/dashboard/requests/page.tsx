"use client";

import Link from "next/link";
import { useEffect, useState, useMemo } from "react";
import { api, fmtAgo, useApi } from "@/lib/api-client";
import {
  Alert,
  Badge,
  Button,
  Empty,
  inputCls,
  priorityLabel,
  statusTone,
} from "@/components/ui";
import {
  IconAlertTriangle,
  IconCheckCircle2,
  IconClock,
  IconFileText,
  IconMapPin,
  IconRefresh,
  IconSearch,
  IconUsers,
  IconActivity,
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
  shelters: { occupancyPct: number; full: number; count: number };
  resources: { lowStock: number; utilisationPct: number };
  volunteers: { available: number };
  ai: { pending: number; overrideRatePct: number };
  system: { jobs: Record<string, number> };
}

const STATUS_FILTERS = [
  { id: "all_open", label: "All Open", query: "status=open", icon: "📋" },
  { id: "under_review", label: "Awaiting Triage", query: "status=under_review", icon: "🔍" },
  { id: "critical", label: "Critical Priority", query: "status=open", icon: "🚨" },
  { id: "medical", label: "Medical Emergency", query: "status=open", icon: "🏥" },
  { id: "vulnerable", label: "Vulnerable Persons", query: "status=open", icon: "🧓" },
  { id: "overdue", label: "Overdue SLA", query: "overdue=1&status=open", icon: "⏰" },
  { id: "escalated", label: "Escalated", query: "escalated=1&status=open", icon: "⬆️" },
  { id: "verified", label: "Verified", query: "status=verified", icon: "✓" },
  { id: "assigned", label: "Assigned", query: "status=assigned", icon: "👤" },
  { id: "in_progress", label: "In Progress", query: "status=in_progress", icon: "⚡" },
  { id: "fulfilled", label: "Fulfilled", query: "status=fulfilled", icon: "✅" },
  { id: "closed", label: "Closed", query: "status=closed", icon: "📁" },
];

export default function RequestsPage() {
  const [activeTab, setActiveTab] = useState("all_open");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [msg, setMsg] = useState<{ tone: "green" | "red" | "amber" | "blue"; text: string } | null>(null);
  const [tick, setTick] = useState<string | null>(null);

  const selectedFilter = STATUS_FILTERS.find((f) => f.id === activeTab) ?? STATUS_FILTERS[0];
  const { data: reqs, reload, loading: loadingReqs } = useApi<Req[]>(`/api/requests?${selectedFilter.query}`);
  const { data: m, reload: reloadM, loading: loadingM } = useApi<Metrics>("/api/metrics");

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

  // Background worker polling for live updates
  useEffect(() => {
    const run = async () => {
      try {
        const r = await api<{ processed: unknown[] }>("/api/jobs/process", { method: "POST" });
        if (r.processed.length) {
          setTick(`Synced ${r.processed.length} background telemetry event(s)`);
          reload();
          reloadM();
        }
      } catch {}
    };
    run();
    const t = setInterval(run, 12000);
    return () => clearInterval(t);
  }, [reload, reloadM]);

  // Quick triage actions
  const changeStatus = async (id: number, newStatus: string, actionNote: string) => {
    setMsg(null);
    try {
      await api(`/api/requests/${id}/status`, {
        method: "POST",
        json: { status: newStatus, note: actionNote },
      });
      setMsg({ tone: "green", text: `Case status updated to ${newStatus.replace("_", " ")}.` });
      reload();
      reloadM();
    } catch (e) {
      setMsg({ tone: "red", text: (e as Error).message });
    }
  };

  const escalateCase = async (id: number) => {
    setMsg(null);
    try {
      await api(`/api/requests/${id}/escalate`, {
        method: "POST",
        json: { note: "Escalated by Case Manager via rapid queue triage." },
      });
      setMsg({ tone: "amber", text: `Case has been escalated to Priority 80+ and flagged for immediate dispatch.` });
      reload();
      reloadM();
    } catch (e) {
      setMsg({ tone: "red", text: (e as Error).message });
    }
  };

  // Client-side filtering for sub-filters and search text
  const filteredReqs = useMemo(() => {
    if (!reqs) return [];
    return reqs.filter((r) => {
      // Tab-specific filters
      if (activeTab === "critical" && (r.priorityScore == null || r.priorityScore < 75)) return false;
      if (activeTab === "medical" && !r.medicalEmergency) return false;
      if (activeTab === "vulnerable" && !r.hasVulnerablePersons) return false;

      // Category filter
      if (categoryFilter !== "all" && r.category.toLowerCase() !== categoryFilter.toLowerCase()) return false;

      // Search query
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchesRef = r.referenceCode.toLowerCase().includes(q);
        const matchesTitle = r.title.toLowerCase().includes(q);
        const matchesRequester = r.requesterName.toLowerCase().includes(q);
        const matchesLoc = r.locationText.toLowerCase().includes(q);
        const matchesCat = r.category.toLowerCase().includes(q);
        if (!matchesRef && !matchesTitle && !matchesRequester && !matchesLoc && !matchesCat) return false;
      }

      return true;
    });
  }, [reqs, activeTab, categoryFilter, search]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* ── 1. Top Executive Command Header ── */}
      <div className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs">
        {/* Subtle decorative top accent line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-rose-500 to-[#F97316]" />

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          {/* Left: Custom SVG Request Queue App Icon + Title */}
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            <div className="relative shrink-0 h-[64px] w-[64px]">
              <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-lg">
                <rect width="64" height="64" rx="18" fill="url(#reqBg)" />
                <rect width="64" height="64" rx="18" fill="url(#reqShine)" />
                <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="17.25" stroke="white" strokeOpacity="0.16" strokeWidth="1.5" />

                {/* Clipboard body */}
                <rect x="18" y="20" width="28" height="32" rx="4" fill="white" fillOpacity="0.12" stroke="white" strokeWidth="1.5" />
                <rect x="25" y="16" width="14" height="6" rx="2.5" fill="#F97316" />

                {/* List lines */}
                <line x1="24" y1="28" x2="40" y2="28" stroke="white" strokeWidth="2" strokeLinecap="round" />
                <line x1="24" y1="35" x2="36" y2="35" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
                <line x1="24" y1="42" x2="32" y2="42" stroke="white" strokeWidth="2" strokeLinecap="round" />

                {/* Priority Alert Dot */}
                <circle cx="44" cy="22" r="4.5" fill="#EF4444" />
                <circle cx="44" cy="22" r="2" fill="white" />

                <defs>
                  <linearGradient id="reqBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#0F172A" />
                    <stop offset="1" stopColor="#1E293B" />
                  </linearGradient>
                  <linearGradient id="reqShine" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                    <stop stopColor="white" stopOpacity="0.12" />
                    <stop offset="1" stopColor="white" stopOpacity="0" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#0F172A] whitespace-nowrap">
                  Case Review & Inquiry Dispatch Command
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/90 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live Triage Queue Active
                </span>
                <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-200/90 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                  SL-DMS Rapid Response
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-[#64748B] leading-relaxed max-w-2xl">
                Triage, verify, prioritize and dispatch citizen emergency assistance requests across multi-agency operational response units.
                {tick && <span className="ml-2 font-mono text-emerald-600 font-semibold text-xs">({tick})</span>}
              </p>
            </div>
          </div>

          {/* Right: Live Clock & Action Shortcuts */}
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
                <span>🧠 AI Review Queue</span>
                {m && m.ai.pending > 0 && (
                  <span className="rounded-full bg-purple-600 px-2 py-0.5 text-[10px] font-black text-white shadow-xs">
                    {m.ai.pending}
                  </span>
                )}
              </button>
            </Link>

            {/* Incident Map */}
            <Link href="/dashboard/map">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-2xs transition cursor-pointer"
              >
                <IconMapPin className="h-4 w-4 text-[#F97316]" />
                <span>Incident Map</span>
              </button>
            </Link>

            {/* Refresh Button */}
            <button
              type="button"
              onClick={() => {
                reload();
                reloadM();
              }}
              disabled={loadingReqs || loadingM}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition cursor-pointer disabled:opacity-50 shadow-2xs"
              title="Refresh Case Queue"
            >
              <IconRefresh className={`h-4 w-4 ${loadingReqs || loadingM ? "animate-spin text-blue-600" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Status Notification Alert ── */}
      {msg && (
        <Alert tone={msg.tone}>
          <div className="flex items-center justify-between">
            <span>{msg.text}</span>
            <button
              type="button"
              onClick={() => setMsg(null)}
              className="text-xs underline ml-4 opacity-75 hover:opacity-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </Alert>
      )}

      {/* ── 2. Executive Dual-Tier Operational Metrics Grid ── */}
      {m && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Assistance Intake & Triage Telemetry
            </h3>
            <span className="text-[11px] font-semibold text-slate-400">Live Intake Benchmarks</span>
          </div>

          {/* Tier 1: 4 Vital Crisis Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Total Open Cases */}
            <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/50 to-white p-5 shadow-xs border-l-4 border-l-[#2563EB] hover:shadow-md transition">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    Total Open Cases
                  </span>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-4xl font-black text-[#172033] tabular-nums">
                      {m.requests.open}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">Active</span>
                  </div>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 shadow-2xs">
                  <IconFileText className="h-6 w-6" />
                </div>
              </div>
              <div className="mt-4 border-t border-blue-100 pt-3 flex items-center justify-between text-xs">
                <span className="text-slate-600 font-medium">Under active handling</span>
                <span className="rounded-md bg-blue-100 text-blue-800 px-2 py-0.5 text-[10px] font-black uppercase">
                  Queue Active
                </span>
              </div>
            </div>

            {/* 2. Critical Immediate */}
            <div className="rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50/50 to-white p-5 shadow-xs border-l-4 border-l-[#DC2626] hover:shadow-md transition">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
                    Critical Immediate (P1)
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

            {/* 3. SLA Deadline Breaches */}
            <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/50 to-white p-5 shadow-xs border-l-4 border-l-[#F59E0B] hover:shadow-md transition">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                    SLA Deadline Overdue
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
                <span className="text-amber-700 font-bold">Past response SLA window</span>
                <span className="rounded-md bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-black uppercase">
                  Overdue
                </span>
              </div>
            </div>

            {/* 4. Average First Response */}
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

          {/* Tier 2: 4 Secondary Operational Triage Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 5. Awaiting Triage */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs border-l-4 border-l-[#0284C7] hover:shadow-sm transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Awaiting Triage
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <IconSearch className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-black text-[#172033] tabular-nums">
                  {m.requests.awaitingTriage}
                </span>
                <span className="text-xs font-semibold text-sky-600">Unassigned</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">Incoming citizen emergency submissions</p>
            </div>

            {/* 6. Escalated Incidents */}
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
                <span className="text-xs font-semibold text-purple-600">HQ Attention</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">District Sec & Tri-Forces liaison</p>
            </div>

            {/* 7. Suspicious / Verify Flags */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs border-l-4 border-l-[#DC2626] hover:shadow-sm transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Fraud / Verify Flagged
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <IconAlertTriangle className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-black text-[#DC2626] tabular-nums">
                  {m.requests.suspicious}
                </span>
                <span className="text-xs font-semibold text-rose-600">Requires proof</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">Flagged by anomaly & duplicate AI detector</p>
            </div>

            {/* 8. Fulfilled Relief */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs border-l-4 border-l-[#10B981] hover:shadow-sm transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Fulfilled Relief
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <IconCheckCircle2 className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-black text-[#172033] tabular-nums">
                  {m.requests.fulfilled}
                </span>
                <span className="text-xs font-semibold text-emerald-600">Completed</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">Victim relief confirmed and archived</p>
            </div>
          </div>
        </div>
      )}

      {/* ── 3. Search & Interactive Filter Controls ── */}
      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="text-base font-bold text-[#172033]">Filter & Dispatch Toolbar</h3>
              <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white">
                {filteredReqs.length} Matching
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Filter by urgency priority, triage lifecycle status, or assistance category.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Category Dropdown */}
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-500 whitespace-nowrap">Category:</label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-10 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-xs font-bold text-slate-700 focus:border-[#F97316] focus:outline-none transition cursor-pointer"
              >
                <option value="all">All Categories</option>
                <option value="rescue">🌊 Rescue & Evacuation</option>
                <option value="medical">💊 Medical Emergency</option>
                <option value="food">🥫 Food & Rations</option>
                <option value="water">💧 Clean Water</option>
                <option value="shelter">⛺ Shelter & Tents</option>
                <option value="logistics">🚚 Logistics & Transport</option>
                <option value="other">📦 Other Relief</option>
              </select>
            </div>

            {/* Instant Search Bar */}
            <div className="relative w-full sm:w-72">
              <IconSearch className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search reference, victim, location..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-9 pr-8 text-xs text-[#172033] focus:border-[#F97316] focus:bg-white focus:outline-none transition"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-2.5 text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Status Filter Tabs (Clean Pills) */}
        <div className="flex flex-wrap items-center gap-2 overflow-x-auto pb-1">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setActiveTab(f.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition cursor-pointer shrink-0 whitespace-nowrap ${
                activeTab === f.id
                  ? "bg-[#0F172A] text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span>{f.icon}</span>
              <span>{f.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── 4. Main Case Queue Table ── */}
      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4 mb-4">
          <div>
            <h3 className="text-base font-bold text-[#172033]">
              Assistance Request Queue ({selectedFilter.label})
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Showing {filteredReqs.length} case(s) sorted by effective priority, SLA age, and urgency flags.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              reload();
              reloadM();
            }}
            disabled={loadingReqs}
            className="text-xs self-start sm:self-auto cursor-pointer"
          >
            ↻ Refresh Queue
          </Button>
        </div>

        {!reqs ? (
          <div className="py-16 text-center text-xs text-slate-500">
            <div className="inline-block h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-[#F97316] mb-3" />
            <p className="font-semibold text-slate-700">Loading case records from dispatch database…</p>
          </div>
        ) : filteredReqs.length === 0 ? (
          <div className="py-12 text-center">
            <Empty>No assistance cases match the current filter or search criteria.</Empty>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3.5 px-4">Priority</th>
                  <th className="py-3.5 px-4">Case & Requester</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">People</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Age / SLA</th>
                  <th className="py-3.5 px-4">Flags</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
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
                      {/* Priority Badge */}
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

                      {/* Title & Requester */}
                      <td className="py-3.5 px-4 max-w-md">
                        <Link
                          href={`/dashboard/requests/${r.id}`}
                          className="font-bold text-sm text-[#0F172A] group-hover:text-[#F97316] transition line-clamp-1"
                        >
                          {r.title}
                        </Link>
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
                          {r.category === "medical" && "💊 Medical"}
                          {r.category === "medicine" && "💊 Medical"}
                          {r.category === "food" && "🥫 Food"}
                          {r.category === "water" && "💧 Water"}
                          {r.category === "shelter" && "⛺ Shelter"}
                          {r.category === "logistics" && "🚚 Logistics"}
                          {!["rescue", "medical", "medicine", "food", "water", "shelter", "logistics"].includes(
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

                      {/* Age / SLA */}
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

                      {/* Flags */}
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

                      {/* Quick Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {r.status === "submitted" && (
                            <button
                              type="button"
                              onClick={() => changeStatus(r.id, "under_review", "Triaged by Case Manager.")}
                              className="rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 px-2.5 py-1.5 text-xs font-bold transition cursor-pointer"
                            >
                              Review
                            </button>
                          )}

                          {r.status === "under_review" && (
                            <button
                              type="button"
                              onClick={() => changeStatus(r.id, "verified", "Verified by Case Manager.")}
                              className="rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 px-2.5 py-1.5 text-xs font-bold transition cursor-pointer"
                            >
                              Verify
                            </button>
                          )}

                          {!r.escalated && !["fulfilled", "closed", "rejected", "merged"].includes(r.status) && (
                            <button
                              type="button"
                              onClick={() => escalateCase(r.id)}
                              title="Escalate Case to Priority 80+"
                              className="rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 px-2.5 py-1.5 text-xs font-bold transition cursor-pointer"
                            >
                              ⬆️ Escalate
                            </button>
                          )}

                          <Link
                            href={`/dashboard/requests/${r.id}`}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#0F172A] hover:bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition cursor-pointer"
                          >
                            <span>Open</span>
                            <span>→</span>
                          </Link>
                        </div>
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
  );
}

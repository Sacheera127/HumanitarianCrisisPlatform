"use client";

import Link from "next/link";
import { useEffect, useState, useMemo } from "react";
import { api, fmtAgo, useApi } from "@/lib/api-client";
import {
  Alert,
  Badge,
  Button,
  Card,
  Empty,
  Stat,
  Table,
  inputCls,
  priorityLabel,
  priorityTone,
  statusTone,
  PageHeader,
} from "@/components/ui";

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
  { id: "all_open", label: "All Open", query: "status=open" },
  { id: "under_review", label: "Awaiting Triage", query: "status=under_review" },
  { id: "critical", label: "Critical Priority", query: "status=open" },
  { id: "medical", label: "Medical Emergency", query: "status=open" },
  { id: "vulnerable", label: "Vulnerable Persons", query: "status=open" },
  { id: "overdue", label: "Overdue SLA", query: "overdue=1&status=open" },
  { id: "escalated", label: "Escalated", query: "escalated=1&status=open" },
  { id: "verified", label: "Verified", query: "status=verified" },
  { id: "assigned", label: "Assigned", query: "status=assigned" },
  { id: "in_progress", label: "In Progress", query: "status=in_progress" },
  { id: "fulfilled", label: "Fulfilled", query: "status=fulfilled" },
  { id: "closed", label: "Closed", query: "status=closed" },
];

export default function RequestsPage() {
  const [activeTab, setActiveTab] = useState("all_open");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [msg, setMsg] = useState<{ tone: "green" | "red" | "amber" | "blue"; text: string } | null>(null);
  const [tick, setTick] = useState<string | null>(null);

  const selectedFilter = STATUS_FILTERS.find((f) => f.id === activeTab) ?? STATUS_FILTERS[0];
  const { data: reqs, reload } = useApi<Req[]>(`/api/requests?${selectedFilter.query}`);
  const { data: m, reload: reloadM } = useApi<Metrics>("/api/metrics");

  // Background worker polling for live updates
  useEffect(() => {
    const run = async () => {
      try {
        const r = await api<{ processed: unknown[] }>("/api/jobs/process", { method: "POST" });
        if (r.processed.length) {
          setTick(`Processed ${r.processed.length} background job(s)`);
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
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader
          title="Case Review & Inquiry Dispatch"
          sub={
            <>
              Triage, verify, prioritize and dispatch citizen emergency assistance requests.{" "}
              {tick && <span className="text-emerald-700 font-semibold">{tick}</span>}
            </>
          }
        />
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/ai">
            <Button variant="secondary" size="sm">
              🧠 AI Review Queue
              {m && m.ai.pending > 0 && (
                <span className="ml-1.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {m.ai.pending}
                </span>
              )}
            </Button>
          </Link>
          <Link href="/dashboard/map">
            <Button variant="secondary" size="sm">
              🗺️ Incident Map
            </Button>
          </Link>
          <Link href="/dashboard/analytics">
            <Button variant="secondary" size="sm">
              📈 Analytics
            </Button>
          </Link>
        </div>
      </div>

      {/* ── Notification Alert ── */}
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}

      {/* ── Key Operational Metrics ── */}
      {m && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8 stagger">
          <Stat label="Total Open" value={m.requests.open} icon="📋" tone="blue" />
          <Stat label="Critical" value={m.requests.critical} tone="red" icon="🚨" />
          <Stat
            label="Overdue SLA"
            value={m.requests.overdue}
            tone={m.requests.overdue > 0 ? "amber" : "slate"}
            icon="⏰"
          />
          <Stat label="Escalated" value={m.requests.escalated} tone="purple" icon="⬆️" />
          <Stat label="Awaiting Triage" value={m.requests.awaitingTriage} tone="blue" icon="🔍" />
          <Stat label="Avg 1st Response" value={`${m.requests.avgFirstResponseMin}m`} icon="⚡" />
          <Stat label="Suspicious Flag" value={m.requests.suspicious} tone="red" icon="⚠️" />
          <Stat label="Fulfilled" value={m.requests.fulfilled} tone="green" icon="✅" />
        </div>
      )}

      {/* ── Search & Filter Controls ── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Search bar */}
          <div className="relative flex-1 max-w-md">
            <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">🔍</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference (REQ-...), title, citizen, location..."
              className={`${inputCls} pl-9`}
            />
          </div>

          {/* Category Dropdown */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-500 whitespace-nowrap">Category:</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className={`${inputCls} w-44`}
            >
              <option value="all">All Categories</option>
              <option value="rescue">Rescue & Evacuation</option>
              <option value="medical">Medical Emergency</option>
              <option value="food">Food & Rations</option>
              <option value="water">Clean Water</option>
              <option value="shelter">Shelter & Tents</option>
              <option value="logistics">Logistics & Transport</option>
              <option value="other">Other Relief</option>
            </select>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setActiveTab(f.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                activeTab === f.id
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Case Queue Table ── */}
      <Card
        accent="red"
        title="Assistance Request & Case Queue"
        subtitle={`Showing ${filteredReqs.length} case(s) matching selected criteria`}
        actions={
          <Button variant="secondary" size="sm" onClick={() => { reload(); reloadM(); }}>
            ↻ Refresh Queue
          </Button>
        }
      >
        {!reqs ? (
          <p className="text-sm text-slate-500 py-6 text-center">Loading case records…</p>
        ) : filteredReqs.length === 0 ? (
          <Empty>No assistance cases match the current filter or search criteria.</Empty>
        ) : (
          <Table head={["Priority", "Case & Requester", "Category", "People", "Status", "Age / SLA", "Flags", "Actions"]}>
            {filteredReqs.map((r) => {
              const overdue =
                r.dueAt &&
                new Date(r.dueAt) < new Date() &&
                !["fulfilled", "closed", "rejected", "merged"].includes(r.status);

              return (
                <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                  {/* Priority Badge */}
                  <td className="px-3 py-3 align-middle">
                    <div className="flex items-center gap-2">
                      <span
                        className={`grid h-9 w-9 place-items-center rounded-xl text-xs font-bold tabular-nums shadow-xs ${
                          r.priorityScore == null
                            ? "bg-slate-100 text-slate-500"
                            : r.priorityScore >= 75
                            ? "bg-rose-600 text-white shadow-rose-500/40"
                            : r.priorityScore >= 55
                            ? "bg-amber-500 text-white"
                            : r.priorityScore >= 35
                            ? "bg-blue-500 text-white"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {r.priorityScore ?? "—"}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {priorityLabel(r.priorityScore)}
                      </span>
                    </div>
                  </td>

                  {/* Title & Requester */}
                  <td className="px-3 py-3">
                    <Link
                      href={`/dashboard/requests/${r.id}`}
                      className="font-bold text-slate-900 hover:text-rose-600 transition"
                    >
                      {r.title}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5">
                      <span className="font-mono text-slate-700 font-semibold">{r.referenceCode}</span> ·{" "}
                      {r.requesterName} · {r.locationText}
                    </p>
                  </td>

                  {/* Category */}
                  <td className="px-3 py-3 text-xs font-medium text-slate-700 capitalize">
                    {r.category}
                  </td>

                  {/* People Affected */}
                  <td className="px-3 py-3 text-xs font-semibold tabular-nums text-slate-800">
                    {r.peopleAffected}
                  </td>

                  {/* Status Badge */}
                  <td className="px-3 py-3">
                    <Badge tone={statusTone(r.status)} dot>
                      {r.status.replace("_", " ")}
                    </Badge>
                  </td>

                  {/* Age / SLA */}
                  <td className="px-3 py-3 text-xs text-slate-600">
                    <p>{fmtAgo(r.createdAt)}</p>
                    {r.dueAt && (
                      <p className={`mt-0.5 text-[11px] font-semibold ${overdue ? "text-rose-600 font-bold" : "text-slate-500"}`}>
                        {overdue ? "OVERDUE " : "due "}
                        {fmtAgo(r.dueAt)}
                      </p>
                    )}
                  </td>

                  {/* Flags */}
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1">
                      {r.medicalEmergency && <Badge tone="red">medical</Badge>}
                      {r.hasVulnerablePersons && <Badge tone="amber">vulnerable</Badge>}
                      {r.escalated && <Badge tone="purple">escalated</Badge>}
                      {r.suspicious && <Badge tone="red">verify</Badge>}
                    </div>
                  </td>

                  {/* Quick Case Actions */}
                  <td className="px-3 py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {r.status === "submitted" && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => changeStatus(r.id, "under_review", "Triaged by Case Manager.")}
                          className="text-[11px] h-7 px-2"
                        >
                          Review
                        </Button>
                      )}

                      {r.status === "under_review" && (
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() => changeStatus(r.id, "verified", "Verified by Case Manager.")}
                          className="text-[11px] h-7 px-2"
                        >
                          Verify
                        </Button>
                      )}

                      {!r.escalated && !["fulfilled", "closed", "rejected", "merged"].includes(r.status) && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => escalateCase(r.id)}
                          className="text-[11px] h-7 px-2 text-rose-600 hover:bg-rose-50"
                        >
                          ⬆
                        </Button>
                      )}

                      <Link href={`/dashboard/requests/${r.id}`}>
                        <Button size="sm" variant="primary" className="text-[11px] h-7 px-2.5">
                          Open →
                        </Button>
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>
    </div>
  );
}

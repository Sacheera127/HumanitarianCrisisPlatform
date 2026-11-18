"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, fmtAgo, useApi } from "@/lib/api-client";
import { Badge, Button, Card, Empty, Stat, Table, priorityLabel, statusTone, PageHeader } from "@/components/ui";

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
  ["open", "All open"],
  ["overdue=1&status=open", "Overdue"],
  ["escalated=1&status=open", "Escalated"],
  ["suspicious=1&status=open", "Flagged"],
  ["under_review", "Awaiting triage"],
  ["assigned", "Assigned"],
  ["in_progress", "In progress"],
  ["fulfilled", "Fulfilled"],
  ["closed", "Closed"],
  ["merged", "Merged"],
];

export default function DashboardPage() {
  const [filter, setFilter] = useState("open");
  const qs = filter.includes("=") ? filter : `status=${filter}`;
  const { data: reqs, reload } = useApi<Req[]>(`/api/requests?${qs}`);
  const { data: m, reload: reloadM } = useApi<Metrics>("/api/metrics");
  const { data: crises } = useApi<Crisis[]>("/api/crises");
  const active = crises?.find((c) => c.status === "active");
  const [tick, setTick] = useState<string | null>(null);

  // Poll the async worker so queued AI analyses complete while the dashboard is open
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
    const t = setInterval(run, 10000);
    return () => clearInterval(t);
  }, [reload, reloadM]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader
          title="Emergency coordination dashboard"
          sub={
            <>
              Live operational picture across partner organisations.{" "}
              {tick && <span className="text-emerald-700 font-bold">{tick}</span>}
            </>
          }
        />
        <div className="flex gap-2">
          <Link href="/dashboard/ai">
            <Button variant="secondary">
              🧠 AI review queue{" "}
              {m && m.ai.pending > 0 && (
                <span className="ml-1 rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white">
                  {m.ai.pending}
                </span>
              )}
            </Button>
          </Link>
          <Link href="/dashboard/analytics">
            <Button variant="secondary">📈 Analytics</Button>
          </Link>
        </div>
      </div>

      {active && (
        <div className="relative overflow-hidden rounded-3xl bg-white border border-slate-200/90 p-6 text-slate-900 shadow-sm animate-fade-up">
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-block rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-700">
                Active Operation · {active.type}
              </span>
              <h2 className="mt-2 text-xl font-extrabold tracking-tight text-slate-900 md:text-2xl">
                {active.name}
              </h2>
              <p className="mt-1 text-sm font-medium text-slate-600">
                {active.region}, {active.country} · Severity Level {active.severity}/5 ·{" "}
                {m
                  ? `${m.requests.open} open · ${m.requests.critical} critical · ${m.requests.overdue} overdue`
                  : "loading…"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex gap-1.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <span
                    key={i}
                    className={`h-8 w-2.5 rounded-full ${
                      i < active.severity ? "bg-gradient-to-t from-blue-600 to-[#005288]" : "bg-slate-100"
                    }`}
                  />
                ))}
              </div>
              <Link href="/dashboard/map">
                <Button variant="secondary" size="sm">
                  🗺️ Open Map
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {m && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8 stagger">
          <Stat label="Open" value={m.requests.open} icon="📋" />
          <Stat label="Critical" value={m.requests.critical} tone="red" icon="🚨" />
          <Stat label="Overdue" value={m.requests.overdue} tone={m.requests.overdue ? "amber" : "slate"} icon="⏰" />
          <Stat label="Escalated" value={m.requests.escalated} tone="purple" icon="⬆️" />
          <Stat label="Awaiting triage" value={m.requests.awaitingTriage} tone="blue" icon="🔍" />
          <Stat label="Avg first response" value={`${m.requests.avgFirstResponseMin}m`} icon="⚡" />
          <Stat
            label="Shelter occupancy"
            value={`${m.shelters.occupancyPct}%`}
            tone={m.shelters.occupancyPct > 85 ? "amber" : "slate"}
            sub={`${m.shelters.full} full`}
            icon="🏠"
          />
          <Stat
            label="Low-stock lines"
            value={m.resources.lowStock}
            tone={m.resources.lowStock ? "amber" : "green"}
            icon="📦"
          />
        </div>
      )}

      <Card
        accent="blue"
        title="Assistance request queue"
        subtitle="Sorted by effective priority, then recency"
        actions={
          <div className="flex flex-wrap gap-1">
            {FILTERS.map(([v, l]) => (
              <button
                key={v}
                onClick={() => setFilter(v)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  filter === v
                    ? "bg-[#005288] text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        }
      >
        {!reqs ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : reqs.length === 0 ? (
          <Empty>No requests match this filter.</Empty>
        ) : (
          <Table head={["Priority", "Request", "Category", "People", "Status", "Age / SLA", "Flags", ""]}>
            {reqs.map((r) => {
              const overdue =
                r.dueAt && new Date(r.dueAt) < new Date() && !["fulfilled", "closed", "rejected", "merged"].includes(r.status);
              return (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td>
                    <div className="flex items-center gap-2">
                      <span
                        className={`grid h-9 w-9 place-items-center rounded-xl text-sm font-bold tabular-nums ${
                          r.priorityScore == null
                            ? "bg-slate-100 text-slate-500"
                            : r.priorityScore >= 75
                            ? "bg-rose-600 text-white shadow-xs shadow-rose-500/40"
                            : r.priorityScore >= 55
                            ? "bg-amber-500 text-white"
                            : r.priorityScore >= 35
                            ? "bg-[#005288] text-white"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {r.priorityScore ?? "—"}
                      </span>
                      <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                        {priorityLabel(r.priorityScore)}
                      </span>
                    </div>
                  </td>
                  <td>
                    <p className="font-semibold text-slate-900">{r.title}</p>
                    <p className="text-xs text-slate-500">
                      {r.referenceCode} · {r.requesterName} · {r.locationText}
                    </p>
                  </td>
                  <td className="px-2 py-2 text-sm font-medium text-slate-700">{r.category}</td>
                  <td className="px-2 py-2 tabular-nums font-semibold text-slate-800">{r.peopleAffected}</td>
                  <td className="px-2 py-2">
                    <Badge tone={statusTone(r.status)}>{r.status.replace("_", " ")}</Badge>
                  </td>
                  <td className="px-2 py-2 text-xs">
                    <p>{fmtAgo(r.createdAt)}</p>
                    {r.dueAt && (
                      <p className={overdue ? "font-bold text-red-600" : "text-slate-500"}>
                        {overdue ? "OVERDUE " : "due "}
                        {fmtAgo(r.dueAt)}
                      </p>
                    )}
                  </td>
                  <td className="px-2 py-2">
                    <div className="flex flex-wrap gap-1">
                      {r.escalated && <Badge tone="purple">escalated</Badge>}
                      {r.suspicious && <Badge tone="red">verify</Badge>}
                      {r.medicalEmergency && <Badge tone="red">medical</Badge>}
                      {r.hasVulnerablePersons && <Badge tone="amber">vulnerable</Badge>}
                    </div>
                  </td>
                  <td className="text-right">
                    <Link
                      href={`/dashboard/requests/${r.id}`}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#005288] hover:bg-[#003e66] px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition"
                    >
                      Open →
                    </Link>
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

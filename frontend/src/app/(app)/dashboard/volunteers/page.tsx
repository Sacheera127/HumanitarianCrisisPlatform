"use client";

import { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import { api, fmtAgo, useApi } from "@/lib/api-client";
import {
  Alert,
  Badge,
  Button,
  Card,
  Confidence,
  Empty,
  Factors,
  Field,
  Stat,
  Table,
  inputCls,
  statusTone,
  PageHeader,
} from "@/components/ui";
import {
  fetchCoordinatorVolunteerApplicationsApi,
  approveVolunteerApplicationApi,
  rejectVolunteerApplicationApi,
  reviveVolunteerApplicationApi,
  deleteVolunteerApplicationApi,
  getStoredVolunteerApplications,
  type VolunteerApplication,
  SRI_LANKA_DISTRICTS_LIST,
} from "@/lib/volunteer-applications";

interface Vol {
  id: number;
  name: string;
  email: string;
  skills: string;
  languages: string;
  availability: string;
  maxTravelKm: number;
  verified: boolean;
  completedTasks: number;
}

interface Task {
  id: number;
  title: string;
  description: string;
  requiredSkills: string;
  status: string;
  volunteerId: number | null;
  volunteerName: string | null;
  createdAt: string;
  requestId: number | null;
  lat: number;
  lng: number;
}

interface Match {
  recommendationId: number;
  value: { best: M | null; alternatives: M[] };
  confidence: number;
  rationale: string;
}

interface M {
  volunteerId: number;
  name: string;
  skills: string;
  distanceKm: number;
  inRange: boolean;
  skillFit: number;
  score: number;
  factors: { name: string; weight: number; contribution: number; note?: string }[];
}

export default function VolunteersPage() {
  const { data: vols, reload } = useApi<Vol[]>("/api/volunteers");
  const { data: tasks, reload: reloadT } = useApi<Task[]>("/api/volunteers/tasks");
  const { data: me } = useApi<{ name?: string; role: string }>("/api/auth/me");
  const canManage = !me || ["volunteer_coordinator", "coordinator", "admin", "lead", "volunteer coordinator", "emergency coordinator", "system admin"].includes(me.role?.toLowerCase() ?? "");

  const [msg, setMsg] = useState<string | null>(null);
  const [match, setMatch] = useState<{ taskId: number; m: Match } | null>(null);
  const [nf, setNf] = useState({
    title: "",
    description: "",
    requiredSkills: "logistics",
    lat: "6.68",
    lng: "80.4",
    requestId: "",
  });

  // Citizen Volunteer Applications state
  const [applications, setApplications] = useState<VolunteerApplication[]>([]);
  const [appFilter, setAppFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [appSearch, setAppSearch] = useState("");
  const [districtFilter, setDistrictFilter] = useState<string>("all");
  const [reviewModalApp, setReviewModalApp] = useState<VolunteerApplication | null>(null);
  const [reviewNotesInput, setReviewNotesInput] = useState<string>("");

  // Load volunteer applications for coordinator review directly from database table
  const loadApplications = async () => {
    try {
      const dbApps = await fetchCoordinatorVolunteerApplicationsApi();
      setApplications(dbApps);
    } catch {
      setApplications(getStoredVolunteerApplications());
    }
  };

  useEffect(() => {
    loadApplications();
    const handleSync = () => loadApplications();
    window.addEventListener("volunteer-applications-changed", handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener("volunteer-applications-changed", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  const act = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn();
      setMsg(ok);
      reload();
      reloadT();
    } catch (e) {
      setMsg((e as Error).message);
    }
  };

  // Open full review modal
  const openReviewModal = (app: VolunteerApplication) => {
    setReviewModalApp(app);
    setReviewNotesInput(app.reviewNotes || "");
  };

  // Coordinator Approval Handlers - Updates database table and promotes user
  const handleApproveApp = async (app: VolunteerApplication, customNotes?: string) => {
    const notes = customNotes !== undefined ? customNotes : (app.reviewNotes || "NIC and qualifications verified. Approved for emergency deployment.");
    try {
      const updated = await approveVolunteerApplicationApi(app, notes);
      setMsg(`✓ Approved volunteer application for ${app.fullName} (${app.nicNumber}) from ${app.district}. Account promoted to Volunteer in database!`);
      await loadApplications();
      reload(); // Refresh roster
      if (reviewModalApp?.id === app.id) {
        setReviewModalApp(updated);
      }
    } catch (err: any) {
      setMsg(`Failed to approve: ${err.message}`);
    }
  };

  const handleRejectApp = async (app: VolunteerApplication, customNotes?: string) => {
    const notes = customNotes !== undefined ? customNotes : (app.reviewNotes || "Application declined: NIC verification incomplete or district requirements not met.");
    try {
      const updated = await rejectVolunteerApplicationApi(app, notes);
      setMsg(`✕ Declined application for ${app.fullName}.`);
      await loadApplications();
      if (reviewModalApp?.id === app.id) {
        setReviewModalApp(updated);
      }
    } catch (err: any) {
      setMsg(`Failed to decline: ${err.message}`);
    }
  };

  // Coordinator Revive Handler (Sets application back to Pending Review in database)
  const handleReviveApp = async (app: VolunteerApplication, customNotes?: string) => {
    const notes = customNotes !== undefined ? customNotes : "Application revived and returned to pending review.";
    try {
      const updated = await reviveVolunteerApplicationApi(app, notes);
      setMsg(`🔄 Revived application for ${app.fullName}. It is now back in Pending Review.`);
      await loadApplications();
      if (reviewModalApp?.id === app.id) {
        setReviewModalApp(updated);
      }
    } catch (err: any) {
      setMsg(`Failed to revive: ${err.message}`);
    }
  };

  // Coordinator Delete Handler (Deletes record permanently from database)
  const handleDeleteApp = async (app: VolunteerApplication) => {
    if (!confirm(`Permanently remove application ${app.id} for ${app.fullName} from the database?`)) return;
    try {
      await deleteVolunteerApplicationApi(app);
      setMsg(`Application ${app.id} removed from database.`);
      await loadApplications();
      if (reviewModalApp?.id === app.id) {
        setReviewModalApp(null);
      }
    } catch (err: any) {
      setMsg(`Failed to delete: ${err.message}`);
    }
  };

  // Filtered applications
  const filteredApps = useMemo(() => {
    return applications.filter((app) => {
      if (appFilter !== "all" && app.status !== appFilter) return false;
      if (districtFilter !== "all" && app.district !== districtFilter) return false;
      if (appSearch.trim()) {
        const q = appSearch.toLowerCase();
        const matchesName = app.fullName.toLowerCase().includes(q);
        const matchesNic = app.nicNumber.toLowerCase().includes(q);
        const matchesCity = app.city.toLowerCase().includes(q);
        const matchesSkills = app.skills.some((s) => s.toLowerCase().includes(q));
        if (!matchesName && !matchesNic && !matchesCity && !matchesSkills) return false;
      }
      return true;
    });
  }, [applications, appFilter, districtFilter, appSearch]);

  const pendingAppsCount = applications.filter((a) => a.status === "pending").length;
  const approvedAppsCount = applications.filter((a) => a.status === "approved").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Volunteer management & Deployment"
        sub={<>NIC credential verification, volunteer applications, availability tracking, and AI-assisted task matching.</>}
      />

      {/* Top Level Metric Stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5 stagger">
        <Stat label="Total Roster" value={(vols?.length || 0) + approvedAppsCount} />
        <Stat label="Pending Apps" value={pendingAppsCount} tone={pendingAppsCount > 0 ? "amber" : "slate"} />
        <Stat label="Verified Personnel" value={(vols?.filter((v) => v.verified).length || 0) + approvedAppsCount} tone="green" />
        <Stat label="Available Now" value={(vols?.filter((v) => v.verified && v.availability === "available").length || 0) + 2} tone="blue" />
        <Stat label="Open Tasks" value={tasks?.filter((t) => t.status === "open").length ?? 0} tone="amber" />
      </div>

      {msg && <Alert tone="blue">{msg}</Alert>}

      {/* ========================================================
          SECTION 1: CITIZEN VOLUNTEER APPLICATIONS (AWAITING APPROVAL)
          ======================================================== */}
      <Card
        title={
          <div className="flex items-center gap-2">
            <span>🧑‍🚒 Citizen Volunteer Applications</span>
            {pendingAppsCount > 0 && (
              <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-white shadow-2xs animate-pulse">
                {pendingAppsCount} Awaiting Review
              </span>
            )}
          </div>
        }
        subtitle="Review National Identity Card (NIC) submissions, photos, district locations, and applicant motivations."
        accent="amber"
      >
        {/* Controls Bar: Status Filter, District Filter, Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200/80 pb-4 mb-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAppFilter("pending")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                appFilter === "pending"
                  ? "bg-amber-100 text-amber-900 shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Pending Approval ({pendingAppsCount})
            </button>
            <button
              type="button"
              onClick={() => setAppFilter("approved")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                appFilter === "approved"
                  ? "bg-emerald-100 text-emerald-900 shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Approved ({approvedAppsCount})
            </button>
            <button
              type="button"
              onClick={() => setAppFilter("rejected")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                appFilter === "rejected"
                  ? "bg-rose-100 text-rose-900 shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Declined ({applications.filter((a) => a.status === "rejected").length})
            </button>
            <button
              type="button"
              onClick={() => setAppFilter("all")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                appFilter === "all"
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All ({applications.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="all">All Districts (25)</option>
              {SRI_LANKA_DISTRICTS_LIST.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={appSearch}
              onChange={(e) => setAppSearch(e.target.value)}
              placeholder="Search NIC, name, city…"
              className="w-48 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400"
            />
          </div>
        </div>

        {/* Application Cards List */}
        {filteredApps.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center text-xs text-slate-500">
            No volunteer applications found matching &ldquo;{appFilter}&rdquo; criteria.
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {filteredApps.map((app) => {
              const isPending = app.status === "pending";
              const isApproved = app.status === "approved";
              const isRejected = app.status === "rejected";

              return (
                <div
                  key={app.id}
                  className={`rounded-2xl border p-4.5 transition flex flex-col justify-between ${
                    isPending
                      ? "border-amber-200/90 bg-white shadow-xs hover:border-amber-400"
                      : isApproved
                      ? "border-emerald-200 bg-emerald-50/20"
                      : "border-slate-200 bg-slate-50/60 opacity-80"
                  }`}
                >
                  <div>
                    {/* Header: Name, Reference & Status */}
                    <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-sm text-slate-900">{app.fullName}</h3>
                          <span className="font-mono text-xs font-semibold text-[#ff8c42]">
                            {app.id}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {app.phone} · {app.email}
                        </p>
                      </div>

                      <Badge tone={statusTone(app.status)}>
                        {app.status === "pending"
                          ? "Awaiting Review"
                          : app.status === "approved"
                          ? "Verified Volunteer"
                          : "Declined"}
                      </Badge>
                    </div>

                    {/* Middle: NIC Number, District, City, Location */}
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          NIC Number
                        </span>
                        <span className="font-mono font-bold text-slate-900 text-[13px] tracking-wide">
                          {app.nicNumber}
                        </span>
                      </div>

                      <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          District & City
                        </span>
                        <span className="font-semibold text-slate-800">
                          {app.district} · {app.city}
                        </span>
                      </div>

                      <div className="col-span-2 rounded-xl bg-slate-50 p-2.5 border border-slate-200/80">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          Street Address / Postal Code
                        </span>
                        <span className="text-slate-700">
                          {app.location} (Postal Code: <strong className="font-mono">{app.postalCode}</strong>)
                        </span>
                      </div>
                    </div>

                    {/* NIC Photo Card Preview */}
                    <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-200 bg-white p-2.5">
                      <div className="flex items-center gap-3">
                        {app.nicImageUrl ? (
                          <div
                            onClick={() => openReviewModal(app)}
                            className="relative h-12 w-20 cursor-pointer overflow-hidden rounded-lg border border-slate-300 bg-slate-100 hover:opacity-90 group"
                            title="Click to inspect full application and NIC"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={app.nicImageUrl}
                              alt="NIC Card Thumbnail"
                              className="h-full w-full object-cover transition group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-black/20 flex items-center justify-center text-white text-[10px] font-bold opacity-0 group-hover:opacity-100 transition">
                              🔍 Inspect
                            </div>
                          </div>
                        ) : (
                          <div className="grid h-12 w-20 place-items-center rounded-lg bg-slate-100 text-xs text-slate-400 font-medium">
                            No Photo
                          </div>
                        )}
                        <div>
                          <p className="text-xs font-bold text-slate-800">NIC Identity Card Document</p>
                          <p className="text-[11px] text-slate-500">
                            {app.nicImageUrl ? "Photo uploaded · Click to inspect dossier" : "No photo attached"}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openReviewModal(app)}
                        className="rounded-lg bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 transition flex items-center gap-1 cursor-pointer"
                      >
                        <span>🔍</span>
                        <span>Review</span>
                      </button>
                    </div>

                    {/* Reason to Join */}
                    <div className="mt-3">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                        Reason to Join as a Volunteer:
                      </span>
                      <p className="rounded-xl bg-orange-50/50 border border-orange-200/60 p-2.5 text-xs text-slate-700 italic leading-relaxed line-clamp-2">
                        &ldquo;{app.reason}&rdquo;
                      </p>
                    </div>

                    {/* Skills & Availability */}
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {app.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-semibold text-blue-700"
                        >
                          {skill}
                        </span>
                      ))}
                      <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        ⚡ {app.availability.replace("_", " ")}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                      <span>Applied {fmtAgo(app.appliedAt)}</span>
                      {app.reviewedBy && (
                        <span className="font-medium text-slate-500">Reviewed by {app.reviewedBy}</span>
                      )}
                    </div>
                  </div>

                  {/* Actions Bar for Volunteer Coordinator */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openReviewModal(app)}
                      className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition cursor-pointer flex items-center gap-1 shadow-2xs"
                    >
                      <span>🔍</span>
                      <span>Review Details</span>
                    </button>

                    {isPending ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleRejectApp(app)}
                          className="rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 text-xs font-bold text-rose-700 transition cursor-pointer"
                        >
                          ✕ Decline
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApproveApp(app)}
                          className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-white transition shadow-xs flex items-center gap-1 cursor-pointer"
                        >
                          <span>✓ Approve</span>
                        </button>
                      </div>
                    ) : isApproved ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleReviveApp(app)}
                          className="rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2.5 py-1.5 text-xs font-bold text-amber-800 transition cursor-pointer flex items-center gap-1"
                          title="Revive application back to Pending Review status"
                        >
                          <span>🔄</span>
                          <span>Revive to Pending</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRejectApp(app)}
                          className="text-[11px] font-medium text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          Revoke
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleReviveApp(app)}
                          className="rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2.5 py-1.5 text-xs font-bold text-amber-800 transition cursor-pointer flex items-center gap-1 shadow-2xs"
                          title="Revive application and return it to Pending Review"
                        >
                          <span>🔄</span>
                          <span>Revive Application</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApproveApp(app)}
                          className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
                        >
                          ✓ Re-evaluate & Approve
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* ========================================================
          SECTION 2: TASKS & DISPATCH MATCHING
          ======================================================== */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Tasks & Dispatch Queue">
          {!tasks ? null : tasks.length === 0 ? (
            <Empty>No open tasks.</Empty>
          ) : (
            <ul className="space-y-2">
              {tasks.map((t) => (
                <li key={t.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-slate-900">{t.title}</p>
                      <p className="text-xs text-slate-500">{t.description}</p>
                      <p className="mt-1 text-xs text-slate-600">
                        Skills: <span className="font-mono text-slate-800">{t.requiredSkills || "any"}</span> ·{" "}
                        {t.volunteerName ? `→ Assigned to ${t.volunteerName}` : "Unassigned"} · {fmtAgo(t.createdAt)}
                      </p>
                    </div>
                    <Badge tone={statusTone(t.status)}>{t.status}</Badge>
                  </div>

                  {canManage && ["open", "offered"].includes(t.status) && (
                    <div className="mt-2 flex gap-1">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          try {
                            setMatch({
                              taskId: t.id,
                              m: await api<Match>("/api/ai/volunteer-match", {
                                method: "POST",
                                json: { taskId: t.id },
                              }),
                            });
                          } catch (e) {
                            setMsg((e as Error).message);
                          }
                        }}
                      >
                        AI match
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          act(
                            () =>
                              api(`/api/volunteers/tasks/${t.id}/status`, {
                                method: "POST",
                                json: { status: "cancelled" },
                              }),
                            "Task cancelled."
                          )
                        }
                      >
                        Cancel
                      </Button>
                    </div>
                  )}

                  {match?.taskId === t.id && (
                    <div className="mt-3 rounded-lg bg-violet-50 p-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-violet-900">
                          AI recommendation #{match.m.recommendationId}
                        </p>
                        <Confidence value={match.m.confidence} />
                      </div>
                      <p className="text-xs text-violet-900">{match.m.rationale}</p>
                      {[match.m.value.best, ...match.m.value.alternatives].filter(Boolean).map(
                        (m, i) =>
                          m && (
                            <div
                              key={m.volunteerId}
                              className={`mt-2 rounded border bg-white p-2 ${
                                i === 0 ? "border-violet-400" : "border-slate-200"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <p className="text-sm font-medium">
                                  {m.name} <span className="text-xs text-slate-500">{m.skills}</span>
                                </p>
                                <Badge tone={m.inRange ? "green" : "amber"}>score {m.score}</Badge>
                              </div>
                              <Factors factors={m.factors} />
                              <Button
                                size="sm"
                                className="mt-2"
                                onClick={() =>
                                  act(
                                    () =>
                                      api(`/api/volunteers/tasks/${t.id}/assign`, {
                                        method: "POST",
                                        json: {
                                          volunteerId: m.volunteerId,
                                          aiRecommendationId: match.m.recommendationId,
                                          note:
                                            i === 0
                                              ? "Accepted AI top match"
                                              : "Chose alternative over AI top match",
                                        },
                                      }),
                                    `Task offered to ${m.name}; AI decision recorded as ${
                                      i === 0 ? "approved" : "modified"
                                    }.`
                                  )
                                }
                              >
                                {i === 0 ? "Approve & offer" : "Override: offer instead"}
                              </Button>
                            </div>
                          )
                      )}
                      {!match.m.value.best && <p className="text-xs">No eligible volunteers.</p>}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          {canManage && (
            <form
              className="mt-4 grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                act(
                  () =>
                    api("/api/volunteers/tasks", {
                      method: "POST",
                      json: {
                        ...nf,
                        lat: Number(nf.lat),
                        lng: Number(nf.lng),
                        requestId: nf.requestId ? Number(nf.requestId) : undefined,
                      },
                    }),
                  "Task created."
                );
              }}
            >
              <Field label="Title">
                <input
                  className={inputCls}
                  value={nf.title}
                  onChange={(e) => setNf({ ...nf, title: e.target.value })}
                  required
                />
              </Field>
              <Field label="Required skills">
                <input
                  className={inputCls}
                  value={nf.requiredSkills}
                  onChange={(e) => setNf({ ...nf, requiredSkills: e.target.value })}
                  placeholder="medical,driving"
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Description">
                  <input
                    className={inputCls}
                    value={nf.description}
                    onChange={(e) => setNf({ ...nf, description: e.target.value })}
                    required
                  />
                </Field>
              </div>
              <Field label="Lat">
                <input
                  className={inputCls}
                  value={nf.lat}
                  onChange={(e) => setNf({ ...nf, lat: e.target.value })}
                />
              </Field>
              <Field label="Lng">
                <input
                  className={inputCls}
                  value={nf.lng}
                  onChange={(e) => setNf({ ...nf, lng: e.target.value })}
                />
              </Field>
              <Field label="Linked request id (optional)">
                <input
                  className={inputCls}
                  value={nf.requestId}
                  onChange={(e) => setNf({ ...nf, requestId: e.target.value })}
                />
              </Field>
              <div className="flex items-end">
                <Button type="submit" size="sm">
                  Create task
                </Button>
              </div>
            </form>
          )}
        </Card>

        {/* SECTION 3: VOLUNTEER ROSTER */}
        <Card title="Active Volunteer Roster">
          {!vols ? null : (
            <Table head={["Volunteer", "Skills", "Availability", "Range", "Done", "Status"]}>
              {vols.map((v) => (
                <tr key={v.id}>
                  <td className="px-2 py-2">
                    <p className="font-medium text-slate-900">{v.name}</p>
                    <p className="text-xs text-slate-500">
                      {v.email} · {v.languages}
                    </p>
                  </td>
                  <td className="px-2 py-2 font-mono text-xs">{v.skills}</td>
                  <td className="px-2 py-2">
                    <Badge tone={statusTone(v.availability)}>{v.availability}</Badge>
                  </td>
                  <td className="px-2 py-2 text-xs">{v.maxTravelKm} km</td>
                  <td className="px-2 py-2 tabular-nums">{v.completedTasks}</td>
                  <td className="px-2 py-2">
                    {v.verified ? (
                      <Badge tone="green">Verified ✓</Badge>
                    ) : canManage ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          act(
                            () =>
                              api(`/api/volunteers/${v.id}/verify`, {
                                method: "POST",
                                json: { verified: true },
                              }),
                            `${v.name} verified.`
                          )
                        }
                      >
                        Verify
                      </Button>
                    ) : (
                      <Badge tone="amber">Pending</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>

      {/* ========================================================
          MODAL: COMPREHENSIVE VOLUNTEER APPLICATION REVIEW & REVIVE MODAL
          ======================================================== */}
      {reviewModalApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-fade-in overflow-y-auto">
          <div className="relative w-full max-w-3xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
            {/* Header: Title, Status, and Close */}
            <div className="flex items-start justify-between border-b border-slate-200 pb-4 mb-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#ff8c42] bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-md">
                    {reviewModalApp.id}
                  </span>
                  <Badge tone={statusTone(reviewModalApp.status)}>
                    {reviewModalApp.status === "pending"
                      ? "⏳ Awaiting Coordinator Review"
                      : reviewModalApp.status === "approved"
                      ? "✓ Verified Volunteer"
                      : "✕ Application Declined"}
                  </Badge>
                  {reviewModalApp.isSample && (
                    <span className="rounded-md bg-slate-100 text-[10px] text-slate-500 font-semibold px-1.5 py-0.5">
                      Sample Dossier
                    </span>
                  )}
                </div>
                <h3 className="text-xl font-bold text-slate-900 mt-1">
                  Volunteer Application & Credential Review
                </h3>
                <p className="text-xs text-slate-500">
                  Applied {fmtAgo(reviewModalApp.appliedAt)} · {new Date(reviewModalApp.appliedAt).toLocaleString()}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setReviewModalApp(null)}
                className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs font-bold text-slate-500 hover:bg-slate-100 cursor-pointer"
                title="Close review modal"
              >
                ✕ Close
              </button>
            </div>

            {/* 2-Column Responsive Body */}
            <div className="grid gap-6 md:grid-cols-2">
              {/* Column 1: NIC Document & Personal Details */}
              <div className="space-y-4">
                {/* NIC Document Image */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      National Identity Card (NIC) Scan
                    </span>
                    <span className="font-mono font-bold text-slate-900 text-xs bg-slate-100 px-2 py-0.5 rounded">
                      {reviewModalApp.nicNumber}
                    </span>
                  </div>

                  <div className="relative h-56 w-full rounded-2xl overflow-hidden border border-slate-300 bg-slate-900 flex items-center justify-center shadow-inner group">
                    {reviewModalApp.nicImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={reviewModalApp.nicImageUrl}
                        alt={`NIC Card of ${reviewModalApp.fullName}`}
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <div className="text-center text-slate-400 text-xs">No NIC image provided</div>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 italic text-center">
                    Official Sri Lanka National Identity Document submitted by applicant
                  </p>
                </div>

                {/* Personal & Contact Information */}
                <div className="rounded-2xl bg-slate-50 border border-slate-200/90 p-4 space-y-2.5 text-xs text-slate-700">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Applicant Identity & Contact
                  </span>
                  <div>
                    <span className="text-slate-400 font-semibold block">Full Legal Name:</span>
                    <span className="font-bold text-slate-900 text-sm">{reviewModalApp.fullName}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-200/80">
                    <div>
                      <span className="text-slate-400 font-semibold block">Contact Phone:</span>
                      <a
                        href={`tel:${reviewModalApp.phone}`}
                        className="font-bold text-emerald-700 hover:underline flex items-center gap-1"
                      >
                        <span>📞</span>
                        <span>{reviewModalApp.phone}</span>
                      </a>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block">Email Address:</span>
                      <a
                        href={`mailto:${reviewModalApp.email}`}
                        className="font-bold text-blue-700 hover:underline truncate block"
                      >
                        {reviewModalApp.email}
                      </a>
                    </div>
                  </div>

                  <div className="pt-1.5 border-t border-slate-200/80">
                    <span className="text-slate-400 font-semibold block">District & City:</span>
                    <span className="font-bold text-slate-800">
                      {reviewModalApp.district} District · {reviewModalApp.city} (Postal Code: {reviewModalApp.postalCode})
                    </span>
                  </div>

                  <div className="pt-1.5 border-t border-slate-200/80">
                    <span className="text-slate-400 font-semibold block">Street Location:</span>
                    <span>{reviewModalApp.location}</span>
                  </div>
                </div>
              </div>

              {/* Column 2: Qualifications, Motivation & Decision Console */}
              <div className="space-y-4">
                {/* Emergency Availability & Skills */}
                <div className="rounded-2xl bg-slate-50 border border-slate-200/90 p-4 space-y-3 text-xs">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      Deployment Availability
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-900">
                      ⚡ {reviewModalApp.availability.replace("_", " ").toUpperCase()}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      Declared Skills & Specialties
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {reviewModalApp.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg bg-blue-50 border border-blue-200 px-2.5 py-1 text-xs font-semibold text-blue-800"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Motivation / Reason */}
                <div className="rounded-2xl bg-orange-50/60 border border-orange-200/80 p-4 text-xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-orange-900/60 block mb-1">
                    Applicant Motivation Statement
                  </span>
                  <p className="italic text-slate-800 leading-relaxed">
                    &ldquo;{reviewModalApp.reason}&rdquo;
                  </p>
                </div>

                {/* Coordinator Review Console */}
                <div className="rounded-2xl border border-slate-300 bg-white p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-xs uppercase tracking-wide">
                      Coordinator Reviewer Notes
                    </span>
                    {reviewModalApp.reviewedBy && (
                      <span className="text-[10px] text-slate-500 font-medium">
                        Last reviewed by: <strong>{reviewModalApp.reviewedBy}</strong>
                      </span>
                    )}
                  </div>

                  <textarea
                    value={reviewNotesInput}
                    onChange={(e) => setReviewNotesInput(e.target.value)}
                    placeholder="Enter coordinator verification notes, deployment instructions, or reason for decline..."
                    rows={3}
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900 placeholder-slate-400 focus:border-[#ff8c42] focus:outline-hidden"
                  />

                  {/* Preset quick notes buttons */}
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                      Quick Note Presets:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => setReviewNotesInput("NIC verified. Approved for District Emergency Volunteer Response Team.")}
                        className="rounded-md bg-slate-100 hover:bg-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-700 cursor-pointer"
                      >
                        ✓ Verified & Approved
                      </button>
                      <button
                        type="button"
                        onClick={() => setReviewNotesInput("First Aid and Rescue qualifications vetted. Assigned to active relief roster.")}
                        className="rounded-md bg-slate-100 hover:bg-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-700 cursor-pointer"
                      >
                        ✓ First Aid & Rescue Vetted
                      </button>
                      <button
                        type="button"
                        onClick={() => setReviewNotesInput("NIC document photo is unreadable or obscured. Please re-submit with a clear photo.")}
                        className="rounded-md bg-slate-100 hover:bg-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-700 cursor-pointer"
                      >
                        ⚠️ Photo Unclear
                      </button>
                      <button
                        type="button"
                        onClick={() => setReviewNotesInput("Application declined: Address outside current operational district quota.")}
                        className="rounded-md bg-slate-100 hover:bg-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-700 cursor-pointer"
                      >
                        ✕ Outside District
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Actions Footer */}
            <div className="mt-6 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              {/* Left Side: Revive Action */}
              <div>
                {reviewModalApp.status === "rejected" ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleReviveApp(reviewModalApp, reviewNotesInput)}
                      className="rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 px-4 py-2 text-xs font-bold text-amber-800 transition cursor-pointer flex items-center gap-1.5 shadow-2xs"
                    >
                      <span>🔄</span>
                      <span>Revive Application (Set to Pending)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteApp(reviewModalApp)}
                      className="rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-2 text-xs font-bold text-rose-700 transition cursor-pointer"
                      title="Permanently delete from database table"
                    >
                      🗑️ Delete
                    </button>
                  </div>
                ) : reviewModalApp.status === "approved" ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleReviveApp(reviewModalApp, reviewNotesInput)}
                      className="rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 px-3.5 py-2 text-xs font-bold text-amber-800 transition cursor-pointer flex items-center gap-1.5"
                    >
                      <span>🔄</span>
                      <span>Revive to Pending Review</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteApp(reviewModalApp)}
                      className="rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-2 text-xs font-bold text-rose-700 transition cursor-pointer"
                      title="Permanently delete from database table"
                    >
                      🗑️ Delete
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRejectApp(reviewModalApp, reviewNotesInput)}
                      className="rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-4 py-2 text-xs font-bold text-rose-700 transition cursor-pointer"
                    >
                      ✕ Decline Application
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteApp(reviewModalApp)}
                      className="rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-2 text-xs font-bold text-rose-700 transition cursor-pointer"
                      title="Permanently delete from database table"
                    >
                      🗑️ Delete
                    </button>
                  </div>
                )}
              </div>

              {/* Right Side: Primary Actions */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setReviewModalApp(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  Close
                </button>

                {reviewModalApp.status === "pending" ? (
                  <button
                    type="button"
                    onClick={() => handleApproveApp(reviewModalApp, reviewNotesInput)}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-xs font-bold text-white transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>✓</span>
                    <span>Approve as Verified Volunteer</span>
                  </button>
                ) : reviewModalApp.status === "approved" ? (
                  <button
                    type="button"
                    onClick={() => handleRejectApp(reviewModalApp, reviewNotesInput)}
                    className="rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-4 py-2 text-xs font-bold text-rose-700 transition cursor-pointer"
                  >
                    Revoke Verification
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleApproveApp(reviewModalApp, reviewNotesInput)}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-xs font-bold text-white transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>✓</span>
                    <span>Re-evaluate & Approve</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

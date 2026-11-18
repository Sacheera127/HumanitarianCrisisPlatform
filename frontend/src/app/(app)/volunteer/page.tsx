"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { api, fmtAgo, useApi } from "@/lib/api-client";
import {
  Alert,
  Badge,
  Button,
  Card,
  Empty,
  Field,
  Stat,
  inputCls,
  priorityLabel,
  statusTone,
  PageHeader,
} from "@/components/ui";

interface Profile {
  id: number;
  skills: string;
  languages: string;
  availability: string;
  maxTravelKm: number;
  verified: boolean;
  lat: number | null;
  lng: number | null;
  completedTasks: number;
}

interface Task {
  id: number;
  title: string;
  description: string;
  requiredSkills: string;
  status: string;
  createdAt: string;
  requestId?: number | null;
  lat?: number | null;
  lng?: number | null;
}

interface CitizenRequest {
  id: number;
  referenceCode: string;
  title: string;
  description: string;
  category: string;
  status: string;
  priorityScore: number | null;
  peopleAffected: number;
  selfReportedUrgency: number;
  locationText: string;
  lat: number;
  lng: number;
  medicalEmergency: boolean;
  hasVulnerablePersons: boolean;
  escalated?: boolean;
  dueAt: string | null;
  createdAt: string;
  requesterName: string;
  requesterPhone: string | null;
  assignedToName: string | null;
  isClaimedByMe: boolean;
}

interface VolunteerFeedData {
  profile: Profile | null;
  tasks: Task[];
  availableTasks?: Task[];
  citizenRequests?: CitizenRequest[];
}

export default function VolunteerHub() {
  const { data, reload } = useApi<VolunteerFeedData>("/api/volunteers/profile");
  const [f, setF] = useState({
    skills: "",
    languages: "en",
    availability: "available",
    maxTravelKm: "30",
    lat: "",
    lng: "",
  });

  const [msg, setMsg] = useState<{ tone: "green" | "red" | "blue" | "amber"; text: string } | null>(null);
  const [filterCategory, setFilterCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"incoming" | "my_missions" | "profile">("incoming");
  const [actionBusy, setActionBusy] = useState<number | null>(null);
  const [notesByReq, setNotesByReq] = useState<Record<number, string>>({});

  // Sync profile details into state
  useEffect(() => {
    if (data?.profile) {
      setF({
        skills: data.profile.skills || "",
        languages: data.profile.languages || "en",
        availability: data.profile.availability || "available",
        maxTravelKm: String(data.profile.maxTravelKm || 30),
        lat: data.profile.lat?.toString() ?? "",
        lng: data.profile.lng?.toString() ?? "",
      });
    }
  }, [data]);

  // Periodic polling for live citizen inquiries
  useEffect(() => {
    const timer = setInterval(() => {
      reload();
    }, 8000);
    return () => clearInterval(timer);
  }, [reload]);

  const act = async (fn: () => Promise<unknown>, okMsg: string) => {
    setMsg(null);
    try {
      await fn();
      setMsg({ tone: "green", text: okMsg });
      reload();
    } catch (e) {
      setMsg({ tone: "red", text: (e as Error).message });
    }
  };

  // 1. Volunteer Claims & Responds to Citizen Inquiry
  const handleRespondToCitizen = async (reqId: number, refCode: string) => {
    setActionBusy(reqId);
    setMsg(null);
    try {
      const customNote = notesByReq[reqId]?.trim() || "Volunteer accepted emergency citizen request and is mobilizing.";
      await api(`/api/volunteers/respond-request/${reqId}`, {
        method: "POST",
        json: { note: customNote },
      });
      setMsg({
        tone: "green",
        text: `You have accepted inquiry #${refCode}. Moved to My Dispatched Tasks — you are now the active First-Responder!`,
      });
      setNotesByReq((prev) => ({ ...prev, [reqId]: "" }));
      setActiveTab("my_missions");
      reload();
    } catch (e) {
      setMsg({ tone: "red", text: (e as Error).message });
    } finally {
      setActionBusy(null);
    }
  };

  // 2. Volunteer Escalates depending on situation in form (Medical 1990 / Heavy Rescue / Supplies)
  const handleEscalateCitizen = async (
    reqId: number,
    refCode: string,
    type: "medical" | "rescue" | "supplies"
  ) => {
    setActionBusy(reqId);
    setMsg(null);
    try {
      const customNote = notesByReq[reqId]?.trim() || "";
      const res = await api<{ message?: string }>(`/api/volunteers/escalate-request/${reqId}`, {
        method: "POST",
        json: { type, note: customNote },
      });
      setMsg({
        tone: "amber",
        text: res?.message || `Inquiry #${refCode} escalated to District Command & Emergency Units.`,
      });
      setNotesByReq((prev) => ({ ...prev, [reqId]: "" }));
      reload();
    } catch (e) {
      setMsg({ tone: "red", text: (e as Error).message });
    } finally {
      setActionBusy(null);
    }
  };

  // 3. Volunteer Completes Assistance Request
  const handleCompleteCitizen = async (reqId: number, refCode: string) => {
    setActionBusy(reqId);
    setMsg(null);
    try {
      const customNote = notesByReq[reqId]?.trim() || "Assistance successfully delivered and verified by volunteer on the ground.";
      await api(`/api/volunteers/complete-request/${reqId}`, {
        method: "POST",
        json: { note: customNote },
      });
      setMsg({
        tone: "green",
        text: `Assistance mission for #${refCode} marked as completed. Thank you for your service!`,
      });
      setNotesByReq((prev) => ({ ...prev, [reqId]: "" }));
      reload();
    } catch (e) {
      setMsg({ tone: "red", text: (e as Error).message });
    } finally {
      setActionBusy(null);
    }
  };

  // Filter citizen inquiries
  const citizenRequests = data?.citizenRequests ?? [];
  const filteredRequests = useMemo(() => {
    return citizenRequests.filter((r) => {
      if (filterCategory !== "all" && r.category.toLowerCase() !== filterCategory.toLowerCase()) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hit =
          r.referenceCode.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          r.locationText.toLowerCase().includes(q) ||
          r.requesterName.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [citizenRequests, filterCategory, searchQuery]);

  const pendingCount = citizenRequests.filter(
    (r) => (r.status === "submitted" || r.status === "under_review" || !r.assignedToName) && r.status !== "fulfilled"
  ).length;

  const urgentCount = citizenRequests.filter(
    (r) => (r.medicalEmergency || (r.priorityScore && r.priorityScore >= 70)) && r.status !== "fulfilled"
  ).length;

  const myAcceptedRequests = useMemo(() => {
    return [...citizenRequests]
      .filter((r) => r.isClaimedByMe)
      .sort((a, b) => {
        const aDone = a.status === "fulfilled" || a.status === "closed" ? 1 : 0;
        const bDone = b.status === "fulfilled" || b.status === "closed" ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        return (b.priorityScore ?? 0) - (a.priorityScore ?? 0);
      });
  }, [citizenRequests]);

  const coordinatorTasks = useMemo(() => {
    const claimedIds = new Set(myAcceptedRequests.map((r) => r.id));
    return (data?.tasks ?? []).filter((t) => !t.requestId || !claimedIds.has(t.requestId));
  }, [data?.tasks, myAcceptedRequests]);

  const myClaimedCount =
    myAcceptedRequests.filter((r) => r.status !== "fulfilled" && r.status !== "closed").length +
    coordinatorTasks.filter((t) => t.status !== "completed" && t.status !== "cancelled").length;

  return (
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader
          title="Volunteer First-Responder Hub"
          sub="Direct live dispatch desk. Every registered volunteer receives incoming emergency inquiries from citizens first and reacts based on the situation."
        />
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => reload()}
            className="flex items-center gap-1.5"
          >
            <span>↻ Refresh Live Feed</span>
          </Button>
          <Link href="/portal">
            <Button size="sm" variant="ghost">
              Citizen Portal →
            </Button>
          </Link>
        </div>
      </div>

      {/* ── Alert Messages ── */}
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}

      {/* ── Quick KPI Stats ── */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 stagger">
        <Stat
          label="Live Citizen Inquiries"
          value={citizenRequests.length}
          tone="blue"
          icon="🚨"
          sub={`${pendingCount} awaiting responder`}
        />
        <Stat
          label="Critical / Medical"
          value={urgentCount}
          tone="red"
          icon="🩺"
          sub="Requires immediate action"
        />
        <Stat
          label="My Active Missions"
          value={myClaimedCount}
          tone="amber"
          icon="⚡"
          sub="In progress by you"
        />
        <Stat
          label="Missions Completed"
          value={data?.profile?.completedTasks ?? 0}
          tone="green"
          icon="🏆"
          sub={data?.profile?.verified ? "Verified Volunteer" : "Active Responder"}
        />
      </div>

      {/* ── Navigation Tabs & Filters ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("incoming")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition flex items-center gap-2 ${
              activeTab === "incoming"
                ? "bg-[#172033] text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <span>🚨 Live Citizen Emergency Feed</span>
            {pendingCount > 0 && (
              <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-extrabold text-white">
                {pendingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("my_missions")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition flex items-center gap-2 ${
              activeTab === "my_missions"
                ? "bg-[#172033] text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <span>📋 My Dispatched Tasks</span>
            {myClaimedCount > 0 && (
              <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-extrabold text-white">
                {myClaimedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === "profile"
                ? "bg-[#172033] text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <span>⚙️ Profile & Readiness</span>
          </button>
        </div>

        {activeTab === "incoming" && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search district, ref, citizen..."
              className={`${inputCls} w-48 text-xs py-1 h-8`}
            />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className={`${inputCls} w-40 text-xs py-1 h-8`}
            >
              <option value="all">All Situations</option>
              <option value="flood">Flood Evacuation</option>
              <option value="rescue">Immediate Rescue</option>
              <option value="medicine">Medical / Ambulance</option>
              <option value="food">Food Rations</option>
              <option value="water">Drinking Water</option>
              <option value="shelter">Temporary Shelter</option>
              <option value="transport">Safe Transport</option>
              <option value="landslide">Landslide Danger</option>
            </select>
          </div>
        )}
      </div>

      {/* ── TAB 1: LIVE CITIZEN EMERGENCY INQUIRIES FEED ── */}
      {activeTab === "incoming" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#172033] flex items-center gap-2">
              <span>Incoming Citizen Assistance Inquiries</span>
              <span className="text-xs font-normal text-slate-500">
                (Broadcasted from database to all registered volunteers)
              </span>
            </h3>
            <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Auto-Sync (8s)
            </span>
          </div>

          {!data ? (
            <Card>
              <p className="text-sm text-slate-500 py-8 text-center">Loading live citizen inquiries…</p>
            </Card>
          ) : filteredRequests.length === 0 ? (
            <Card>
              <Empty>No active citizen emergency inquiries match your filter. Stand by for live dispatches.</Empty>
            </Card>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {filteredRequests.map((req) => {
                const isClaimedByOther = Boolean(req.assignedToName && !req.isClaimedByMe);
                const isFulfilled = req.status === "fulfilled" || req.status === "closed";
                const isHighUrgency = req.medicalEmergency || req.selfReportedUrgency >= 4;

                return (
                  <div
                    key={req.id}
                    className={`rounded-2xl border p-5 shadow-xs transition-all flex flex-col justify-between ${
                      req.isClaimedByMe && !isFulfilled
                        ? "border-amber-400 bg-amber-50/30"
                        : req.medicalEmergency && !isFulfilled
                        ? "border-rose-300 bg-rose-50/20"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div>
                      {/* Header tags */}
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#005288]">
                            #{req.referenceCode}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                            {req.category}
                          </span>
                          {req.priorityScore != null && (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                req.priorityScore >= 75
                                  ? "bg-rose-600 text-white"
                                  : req.priorityScore >= 55
                                  ? "bg-amber-500 text-white"
                                  : "bg-blue-500 text-white"
                              }`}
                            >
                              P{req.priorityScore} · {priorityLabel(req.priorityScore)}
                            </span>
                          )}
                        </div>
                        <Badge tone={statusTone(req.status)} dot>
                          {req.status.replace("_", " ")}
                        </Badge>
                      </div>

                      {/* Title */}
                      <h4 className="text-base font-extrabold text-[#172033] leading-snug">
                        {req.title}
                      </h4>

                      {/* Description */}
                      <p className="mt-2 text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                        {req.description}
                      </p>

                      {/* Incident Attributes */}
                      <div className="mt-3.5 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2.5 text-xs text-slate-600">
                        <div>
                          <span className="text-[11px] text-slate-400 block font-medium">📍 Location & District</span>
                          <span className="font-semibold text-slate-800">{req.locationText}</span>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-400 block font-medium">👥 People Affected</span>
                          <span className="font-semibold text-slate-800">{req.peopleAffected} Person(s)</span>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-400 block font-medium">👤 Citizen Requester</span>
                          <span className="font-semibold text-slate-800">{req.requesterName}</span>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-400 block font-medium">⏰ Submitted</span>
                          <span className="font-semibold text-slate-800">{fmtAgo(req.createdAt)}</span>
                        </div>
                      </div>

                      {/* Flags banner */}
                      {(req.medicalEmergency || req.hasVulnerablePersons || isHighUrgency || req.escalated) && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {req.medicalEmergency && (
                            <span className="rounded-md bg-rose-100 border border-rose-300 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                              🚨 1990 Medical Ambulance Needed
                            </span>
                          )}
                          {req.hasVulnerablePersons && (
                            <span className="rounded-md bg-amber-100 border border-amber-300 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              ⚠️ Elderly / Infants / Vulnerable Present
                            </span>
                          )}
                          {req.selfReportedUrgency >= 4 && (
                            <span className="rounded-md bg-purple-100 border border-purple-300 px-2 py-0.5 text-[10px] font-bold text-purple-800">
                              ⚡ Urgency Level {req.selfReportedUrgency}/5
                            </span>
                          )}
                          {req.escalated && (
                            <span className="rounded-md bg-indigo-100 border border-indigo-300 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                              ⬆️ Escalated to Command
                            </span>
                          )}
                        </div>
                      )}

                      {/* Volunteer Field Note Input (for reacting to the situation) */}
                      {!isFulfilled && (
                        <div className="mt-3 pt-3 border-t border-slate-100">
                          <input
                            type="text"
                            value={notesByReq[req.id] ?? ""}
                            onChange={(e) =>
                              setNotesByReq((prev) => ({ ...prev, [req.id]: e.target.value }))
                            }
                            placeholder="Optional field reaction note (e.g., Bringing first aid kit / need boat support)..."
                            className={`${inputCls} text-xs py-1.5`}
                          />
                        </div>
                      )}
                    </div>

                    {/* Action Footer */}
                    <div className="mt-3 pt-3 border-t border-slate-100 space-y-2.5">
                      {/* Primary Contact & Dispatch Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {req.requesterPhone ? (
                            <a
                              href={`tel:${req.requesterPhone}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition"
                            >
                              <span>📞 Call</span>
                              <span className="text-[11px] opacity-90">{req.requesterPhone}</span>
                            </a>
                          ) : (
                            <span className="text-[11px] text-slate-400">Contact in description</span>
                          )}

                          {req.lat && req.lng && (
                            <a
                              href={`https://www.google.com/maps?q=${req.lat},${req.lng}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 transition"
                            >
                              <span>📍 GPS Map</span>
                            </a>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {isFulfilled ? (
                            <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                              <span>✓</span> Relief Completed
                            </span>
                          ) : req.isClaimedByMe ? (
                            <Button
                              size="sm"
                              variant="success"
                              loading={actionBusy === req.id}
                              onClick={() => handleCompleteCitizen(req.id, req.referenceCode)}
                            >
                              ✓ Mark Relief Delivered
                            </Button>
                          ) : isClaimedByOther ? (
                            <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                              Responder: {req.assignedToName}
                            </span>
                          ) : (
                            <Button
                              size="sm"
                              variant="brand"
                              loading={actionBusy === req.id}
                              onClick={() => handleRespondToCitizen(req.id, req.referenceCode)}
                            >
                              🚨 Accept & Respond
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Situation-Based Escalation Row */}
                      {!isFulfilled && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100/80">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                            React by situation:
                          </span>
                          <button
                            type="button"
                            disabled={actionBusy === req.id}
                            onClick={() => handleEscalateCitizen(req.id, req.referenceCode, "medical")}
                            className="rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2 py-1 text-[11px] font-bold text-rose-700 transition disabled:opacity-50"
                          >
                            🚑 Need 1990 Ambulance
                          </button>
                          <button
                            type="button"
                            disabled={actionBusy === req.id}
                            onClick={() => handleEscalateCitizen(req.id, req.referenceCode, "rescue")}
                            className="rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 px-2 py-1 text-[11px] font-bold text-blue-700 transition disabled:opacity-50"
                          >
                            🚤 Need Boat / Heavy Rescue
                          </button>
                          <button
                            type="button"
                            disabled={actionBusy === req.id}
                            onClick={() => handleEscalateCitizen(req.id, req.referenceCode, "supplies")}
                            className="rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 px-2 py-1 text-[11px] font-bold text-amber-800 transition disabled:opacity-50"
                          >
                            📦 Request Food / Shelter
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 2: MY DISPATCHED MISSIONS ── */}
      {activeTab === "my_missions" && (
        <div className="space-y-6">
          <Card
            title="My Active Emergency Missions"
            subtitle="Citizen assistance inquiries you have accepted from the Live Feed and coordinator tasks assigned to you."
          >
            {myAcceptedRequests.length === 0 && coordinatorTasks.length === 0 ? (
              <Empty>
                You have no active mission dispatches yet. Switch to the Live Feed and click &ldquo;Accept &amp; Respond&rdquo; on a citizen request.
              </Empty>
            ) : (
              <div className="space-y-6">
                {/* ── Accepted Citizen Emergency Inquiries ── */}
                {myAcceptedRequests.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        Accepted Citizen Requests ({myAcceptedRequests.length})
                      </h4>
                    </div>

                    <div className="grid gap-4 lg:grid-cols-2">
                      {myAcceptedRequests.map((req) => {
                        const isFulfilled = req.status === "fulfilled" || req.status === "closed";
                        return (
                          <div
                            key={req.id}
                            className={`rounded-2xl border p-5 shadow-xs flex flex-col justify-between ${
                              isFulfilled
                                ? "border-emerald-200 bg-emerald-50/20"
                                : "border-amber-300 bg-amber-50/25"
                            }`}
                          >
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-xs font-bold text-[#005288]">
                                    #{req.referenceCode}
                                  </span>
                                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                                    {req.category}
                                  </span>
                                  {req.priorityScore != null && (
                                    <span
                                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                        req.priorityScore >= 75
                                          ? "bg-rose-600 text-white"
                                          : req.priorityScore >= 55
                                          ? "bg-amber-500 text-white"
                                          : "bg-blue-500 text-white"
                                      }`}
                                    >
                                      P{req.priorityScore} · {priorityLabel(req.priorityScore)}
                                    </span>
                                  )}
                                </div>
                                <Badge tone={statusTone(req.status)} dot>
                                  {req.status.replace("_", " ")}
                                </Badge>
                              </div>

                              <h4 className="text-base font-extrabold text-[#172033] leading-snug">
                                {req.title}
                              </h4>
                              <p className="mt-2 text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                                {req.description}
                              </p>

                              <div className="mt-3.5 pt-3 border-t border-slate-200/70 grid grid-cols-2 gap-2.5 text-xs text-slate-600">
                                <div>
                                  <span className="text-[11px] text-slate-400 block font-medium">📍 Location &amp; District</span>
                                  <span className="font-semibold text-slate-800">{req.locationText}</span>
                                </div>
                                <div>
                                  <span className="text-[11px] text-slate-400 block font-medium">👥 People Affected</span>
                                  <span className="font-semibold text-slate-800">{req.peopleAffected} Person(s)</span>
                                </div>
                                <div>
                                  <span className="text-[11px] text-slate-400 block font-medium">👤 Citizen Requester</span>
                                  <span className="font-semibold text-slate-800">{req.requesterName}</span>
                                </div>
                                <div>
                                  <span className="text-[11px] text-slate-400 block font-medium">⏰ Submitted</span>
                                  <span className="font-semibold text-slate-800">{fmtAgo(req.createdAt)}</span>
                                </div>
                              </div>

                              {(req.medicalEmergency || req.hasVulnerablePersons || req.escalated) && (
                                <div className="mt-3 flex flex-wrap gap-1.5">
                                  {req.medicalEmergency && (
                                    <span className="rounded-md bg-rose-100 border border-rose-300 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                                      🚨 1990 Medical Ambulance Needed
                                    </span>
                                  )}
                                  {req.hasVulnerablePersons && (
                                    <span className="rounded-md bg-amber-100 border border-amber-300 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                      ⚠️ Elderly / Infants / Vulnerable Present
                                    </span>
                                  )}
                                  {req.escalated && (
                                    <span className="rounded-md bg-indigo-100 border border-indigo-300 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                                      ⬆️ Escalated to Command
                                    </span>
                                  )}
                                </div>
                              )}

                              {!isFulfilled && (
                                <div className="mt-3 pt-3 border-t border-slate-200/70">
                                  <input
                                    type="text"
                                    value={notesByReq[req.id] ?? ""}
                                    onChange={(e) =>
                                      setNotesByReq((prev) => ({ ...prev, [req.id]: e.target.value }))
                                    }
                                    placeholder="Field update / completion note (e.g., Delivered rations & first aid, family safe)..."
                                    className={`${inputCls} text-xs py-1.5`}
                                  />
                                </div>
                              )}
                            </div>

                            <div className="mt-3 pt-3 border-t border-slate-200/70 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  {req.requesterPhone && (
                                    <a
                                      href={`tel:${req.requesterPhone}`}
                                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition"
                                    >
                                      <span>📞 Call</span>
                                      <span className="text-[11px] opacity-90">{req.requesterPhone}</span>
                                    </a>
                                  )}
                                  {req.lat && req.lng && (
                                    <a
                                      href={`https://www.google.com/maps?q=${req.lat},${req.lng}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 transition"
                                    >
                                      <span>📍 GPS Map</span>
                                    </a>
                                  )}
                                </div>

                                <div>
                                  {isFulfilled ? (
                                    <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                                      <span>✓</span> Relief Completed
                                    </span>
                                  ) : (
                                    <Button
                                      size="sm"
                                      variant="success"
                                      loading={actionBusy === req.id}
                                      onClick={() => handleCompleteCitizen(req.id, req.referenceCode)}
                                    >
                                      ✓ Mark Relief Delivered
                                    </Button>
                                  )}
                                </div>
                              </div>

                              {!isFulfilled && (
                                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/60">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                                    Escalate if needed:
                                  </span>
                                  <button
                                    type="button"
                                    disabled={actionBusy === req.id}
                                    onClick={() => handleEscalateCitizen(req.id, req.referenceCode, "medical")}
                                    className="rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2 py-1 text-[11px] font-bold text-rose-700 transition disabled:opacity-50"
                                  >
                                    🚑 Need 1990 Ambulance
                                  </button>
                                  <button
                                    type="button"
                                    disabled={actionBusy === req.id}
                                    onClick={() => handleEscalateCitizen(req.id, req.referenceCode, "rescue")}
                                    className="rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 px-2 py-1 text-[11px] font-bold text-blue-700 transition disabled:opacity-50"
                                  >
                                    🚤 Need Boat / Heavy Rescue
                                  </button>
                                  <button
                                    type="button"
                                    disabled={actionBusy === req.id}
                                    onClick={() => handleEscalateCitizen(req.id, req.referenceCode, "supplies")}
                                    className="rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 px-2 py-1 text-[11px] font-bold text-amber-800 transition disabled:opacity-50"
                                  >
                                    📦 Request Food / Shelter
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ── Coordinator-Assigned Tasks (VolunteerTasks) ── */}
                {coordinatorTasks.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Coordinator-Dispatched Tasks ({coordinatorTasks.length})
                    </h4>
                    <ul className="space-y-3">
                      {coordinatorTasks.map((t) => (
                        <li
                          key={t.id}
                          className="rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-extrabold text-[#172033]">{t.title}</p>
                              <Badge tone={statusTone(t.status)}>{t.status}</Badge>
                            </div>
                            <p className="text-xs text-slate-600 mt-1 whitespace-pre-line">{t.description}</p>
                            <p className="text-[11px] text-slate-400 mt-1">
                              Skills: {t.requiredSkills || "General Relief"} · Dispatched {fmtAgo(t.createdAt)}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {t.status === "offered" && (
                              <>
                                <Button
                                  size="sm"
                                  variant="success"
                                  onClick={() =>
                                    act(
                                      () =>
                                        api(`/api/volunteers/tasks/${t.id}/status`, {
                                          method: "POST",
                                          json: { status: "accepted" },
                                        }),
                                      "Mission accepted."
                                    )
                                  }
                                >
                                  Accept
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    act(
                                      () =>
                                        api(`/api/volunteers/tasks/${t.id}/status`, {
                                          method: "POST",
                                          json: { status: "open" },
                                        }),
                                      "Mission declined."
                                    )
                                  }
                                >
                                  Decline
                                </Button>
                              </>
                            )}

                            {t.status === "accepted" && (
                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() =>
                                  act(
                                    () =>
                                      api(`/api/volunteers/tasks/${t.id}/status`, {
                                        method: "POST",
                                        json: { status: "in_progress" },
                                      }),
                                    "Started deployment."
                                  )
                                }
                              >
                                🚀 Deploy / Start
                              </Button>
                            )}

                            {["accepted", "in_progress"].includes(t.status) && (
                              <Button
                                size="sm"
                                variant="success"
                                onClick={() =>
                                  act(
                                    () =>
                                      api(`/api/volunteers/tasks/${t.id}/status`, {
                                        method: "POST",
                                        json: { status: "completed" },
                                      }),
                                    "Mission completed! Task logged."
                                  )
                                }
                              >
                                ✓ Mission Completed
                              </Button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ── TAB 3: VOLUNTEER PROFILE & READINESS ── */}
      {activeTab === "profile" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="My Qualifications & Deployment Readiness">
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                act(
                  () =>
                    api("/api/volunteers/profile", {
                      method: "PUT",
                      json: {
                        ...f,
                        maxTravelKm: Number(f.maxTravelKm),
                        lat: f.lat ? Number(f.lat) : undefined,
                        lng: f.lng ? Number(f.lng) : undefined,
                      },
                    }),
                  "Volunteer profile and deployment readiness saved."
                );
              }}
            >
              <Field
                label="Skills & Expertise"
                hint="e.g. First Aid & Paramedic, Search & Rescue, Boat Navigation, 4x4 Driving"
              >
                <input
                  className={inputCls}
                  value={f.skills}
                  onChange={(e) => setF({ ...f, skills: e.target.value })}
                  placeholder="First Aid, Boat Navigation, Heavy Vehicle Driving"
                />
              </Field>

              <Field label="Spoken Languages">
                <input
                  className={inputCls}
                  value={f.languages}
                  onChange={(e) => setF({ ...f, languages: e.target.value })}
                  placeholder="Sinhala, Tamil, English"
                />
              </Field>

              <Field label="Deployment Availability Status">
                <select
                  className={inputCls}
                  value={f.availability}
                  onChange={(e) => setF({ ...f, availability: e.target.value })}
                >
                  <option value="available">🟢 Available for Red Alert Dispatch</option>
                  <option value="busy">🟡 Currently Responding / Busy</option>
                  <option value="unavailable">⚪ Off Duty / Unavailable</option>
                </select>
              </Field>

              <div className="grid grid-cols-3 gap-2">
                <Field label="Max Travel (km)">
                  <input
                    className={inputCls}
                    type="number"
                    value={f.maxTravelKm}
                    onChange={(e) => setF({ ...f, maxTravelKm: e.target.value })}
                  />
                </Field>
                <Field label="Base Lat">
                  <input
                    className={inputCls}
                    value={f.lat}
                    onChange={(e) => setF({ ...f, lat: e.target.value })}
                  />
                </Field>
                <Field label="Base Lng">
                  <input
                    className={inputCls}
                    value={f.lng}
                    onChange={(e) => setF({ ...f, lng: e.target.value })}
                  />
                </Field>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    navigator.geolocation?.getCurrentPosition((p) =>
                      setF({
                        ...f,
                        lat: p.coords.latitude.toFixed(5),
                        lng: p.coords.longitude.toFixed(5),
                      })
                    )
                  }
                >
                  📍 Update with Current GPS
                </Button>
                <Button type="submit">Save Readiness Profile</Button>
              </div>
            </form>
          </Card>

          <Card title="Volunteer First-Responder Protocol">
            <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
              <p>
                <strong>First-Responder Mandate:</strong> Registered volunteers are the first responders to receive citizen Assistance Inquiry Forms submitted from the public portal and Citizen Dashboard.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                <li><strong>Verify & Contact:</strong> Call the citizen immediately to assess the live situation and confirm GPS coordinates.</li>
                <li><strong>Direct Response:</strong> Click <em>Accept & Respond</em> if you can assist directly (first aid, evacuation, supplies).</li>
                <li><strong>Situation Escalation:</strong> Use the <em>1990 Ambulance</em>, <em>Heavy Rescue / Boat</em>, or <em>Food / Shelter</em> escalation triggers if specialized units or logistics are needed.</li>
                <li><strong>Close Loop:</strong> Click <em>Mark Relief Delivered</em> once citizens are safe or aid has been delivered.</li>
              </ul>
              <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                <strong>Responder Credential Status:</strong>{" "}
                {data?.profile?.verified
                  ? "Official Government Emergency Volunteer Credential Active."
                  : "Registered Volunteer Responder Active."}
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

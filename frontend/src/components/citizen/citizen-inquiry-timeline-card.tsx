"use client";

import { useState } from "react";
import type { IncidentRecord } from "./citizen-incidents-table";
import {
  IconCheckCircle2,
  IconClock,
  IconMapPin,
  IconPhone,
  IconUsers,
  IconAlertTriangle,
  IconShieldCheck,
  IconChevronDown,
} from "./icons";

interface CitizenInquiryTimelineCardProps {
  inquiry: IncidentRecord;
  onOpenDetails?: () => void;
  onEscalate?: (inquiryId: string | number) => void;
}

export default function CitizenInquiryTimelineCard({
  inquiry,
  onOpenDetails,
  onEscalate,
}: CitizenInquiryTimelineCardProps) {
  const [escalated, setEscalated] = useState(false);

  // Status badge config
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "in_progress":
      case "dispatched":
        return {
          label: "In Progress",
          bg: "bg-blue-50 text-blue-700 border-blue-200",
          dot: "bg-blue-600",
        };
      case "fulfilled":
      case "resolved":
      case "closed":
        return {
          label: "Resolved",
          bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
          dot: "bg-emerald-600",
        };
      case "under_review":
        return {
          label: "Under Review",
          bg: "bg-amber-50 text-amber-800 border-amber-200",
          dot: "bg-amber-600",
        };
      case "delayed":
        return {
          label: "Delayed",
          bg: "bg-rose-50 text-[#DC2626] border-rose-200",
          dot: "bg-[#DC2626]",
        };
      default:
        return {
          label: "Submitted",
          bg: "bg-slate-100 text-slate-700 border-slate-200",
          dot: "bg-slate-500",
        };
    }
  };

  const statusBadge = getStatusBadge(inquiry.status);

  // Determine stage progression (0 to 3)
  const getActiveStageIndex = (status: string) => {
    switch (status) {
      case "submitted":
        return 0;
      case "under_review":
      case "verified":
        return 1;
      case "assigned":
      case "in_progress":
      case "dispatched":
        return 2;
      case "fulfilled":
      case "resolved":
      case "closed":
        return 3;
      default:
        return 0;
    }
  };

  const currentIdx = getActiveStageIndex(inquiry.status);

  // Formatted date string
  const createdDate = new Date(inquiry.createdAt);
  const formattedCreated = createdDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const assignedDate = new Date(createdDate.getTime() + 1800000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const inProgressDate = new Date(createdDate.getTime() + 3600000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const timelineSteps = [
    {
      title: "Submitted",
      timestamp: formattedCreated,
      desc: "Emergency inquiry logged in National Disaster Management database.",
    },
    {
      title: "Assigned & Verified",
      timestamp: currentIdx >= 1 ? assignedDate : "—",
      desc: "Assigned to DMC District Command & Suwa Seriya 1990 ambulance unit.",
    },
    {
      title: "In Progress",
      timestamp: currentIdx >= 2 ? inProgressDate : "—",
      desc:
        currentIdx >= 2
          ? "Rescue boat & paramedic crew dispatched and en route to coordinates."
          : "Work not started yet.",
    },
    {
      title: "Resolved",
      timestamp: currentIdx >= 3 ? "Completed" : "—",
      desc:
        currentIdx >= 3
          ? "Citizens evacuated safely and emergency supplies distributed."
          : "Pending completion of emergency field operations.",
    },
  ];

  const handleEscalateClick = () => {
    setEscalated(true);
    if (onEscalate) onEscalate(inquiry.id);
  };

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs space-y-4 hover:border-slate-300 transition">
      {/* ── Top Header Section (Matching Image 2) ── */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-[#172033] tracking-tight">
              {inquiry.title}
            </h3>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {currentIdx === 0
                ? "Logged recently • Waiting for coordinator triage"
                : currentIdx === 1
                ? "Under active review • High priority safety queue"
                : currentIdx === 2
                ? "Active response team dispatched • In transit"
                : "Operation fulfilled & confirmed safe"}
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-700">
              DMC Sri Lanka • {inquiry.locationText}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${statusBadge.bg}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusBadge.dot}`}></span>
              {statusBadge.label}
            </span>
          </div>
        </div>

        {/* Ref Code Chip */}
        <div className="mt-2.5 flex items-center gap-2">
          <span className="inline-flex items-center rounded-md border border-slate-200 bg-[#F5F7FA] px-2.5 py-0.5 font-mono text-xs font-bold text-slate-700">
            #{inquiry.referenceCode}
          </span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
            {inquiry.category}
          </span>
        </div>
      </div>

      {/* ── Latest Update Card (Matching Image 2) ── */}
      <div className="rounded-xl border border-slate-200/90 bg-[#F5F7FA] p-4 text-xs space-y-1">
        <div className="flex items-center justify-between">
          <span className="font-bold text-[#172033]">Latest update</span>
          <span className="text-[10px] text-slate-400 font-mono">DMC Field Ops</span>
        </div>
        <p className="text-[#64748B] leading-relaxed">
          {inquiry.description ||
            (currentIdx >= 2
              ? "Rescue team is actively en route with high-clearance vehicle and medical supplies."
              : "Inquiry is in queue for dispatch. You can escalate this emergency if water is rising or medical assistance is required immediately.")}
        </p>
      </div>

      {/* ── Vertical Connected Timeline (Matching Image 2) ── */}
      <div className="relative pt-2 pl-1">
        {/* Background Vertical Line */}
        <div className="absolute left-[15px] top-4 bottom-7 w-0.5 bg-slate-200" />

        <div className="space-y-6">
          {timelineSteps.map((step, idx) => {
            const isCompleted = idx < currentIdx;
            const isCurrent = idx === currentIdx;
            const isPending = idx > currentIdx;

            return (
              <div key={step.title} className="relative flex items-start gap-4">
                {/* Node Indicator */}
                <div className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white">
                  {isCompleted ? (
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#059669] text-white shadow-2xs">
                      <svg className="h-3.5 w-3.5 stroke-white" viewBox="0 0 24 24" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </div>
                  ) : isCurrent ? (
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2563EB] ring-4 ring-blue-100">
                      <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                    </div>
                  ) : (
                    <div className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-slate-300 bg-white">
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 pt-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-bold ${
                        isCurrent
                          ? "text-[#2563EB]"
                          : isCompleted
                          ? "text-[#172033]"
                          : "text-slate-400"
                      }`}
                    >
                      {step.title}
                    </span>
                    <span className="text-[11px] font-mono font-medium text-slate-400 shrink-0">
                      {step.timestamp}
                    </span>
                  </div>
                  <p
                    className={`mt-0.5 text-xs leading-relaxed ${
                      isCurrent || isCompleted ? "text-[#64748B]" : "text-slate-400"
                    }`}
                  >
                    {step.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Actions Footer (Matching Image 2) ── */}
      <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <IconPhone className="h-3.5 w-3.5 text-slate-400" />
          <span>Assigned Responders: <strong>DMC & 1990 Suwa Seriya</strong></span>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {onOpenDetails && (
            <button
              type="button"
              onClick={onOpenDetails}
              className="flex-1 sm:flex-none rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition text-center"
            >
              Full Details
            </button>
          )}

          <button
            type="button"
            onClick={handleEscalateClick}
            disabled={escalated}
            className={`flex-1 sm:flex-none rounded-xl px-4 py-2 text-xs font-bold transition text-center shadow-xs ${
              escalated
                ? "bg-emerald-600 text-white cursor-default"
                : "bg-[#14243B] text-white hover:bg-slate-800"
            }`}
          >
            {escalated ? "Escalation Sent ✓" : "Escalate Issue"}
          </button>
        </div>
      </div>
    </div>
  );
}

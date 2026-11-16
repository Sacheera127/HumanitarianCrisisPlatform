"use client";

import { useState } from "react";
import type { IncidentRecord } from "./citizen-incidents-table";
import {
  IconX,
  IconCheckCircle2,
  IconClock,
  IconMapPin,
  IconPhone,
  IconUsers,
  IconStar,
} from "./icons";

interface InquiryDetailModalProps {
  inquiry: IncidentRecord | null;
  onClose: () => void;
  onSubmitFeedback?: (inquiryId: string | number, rating: number, comment: string) => void;
}

const LIFECYCLE_STAGES = [
  { key: "submitted", label: "Submitted", desc: "Logged in emergency dispatch database" },
  { key: "under_review", label: "Under Review", desc: "Triage & safety priority verification" },
  { key: "verified", label: "Verified", desc: "Approved by District Disaster Coordinator" },
  { key: "in_progress", label: "In Progress", desc: "Rescue team or relief vehicle dispatched" },
  { key: "fulfilled", label: "Fulfilled", desc: "Relief supplies delivered or family evacuated" },
  { key: "closed", label: "Closed", desc: "Operation finalized & signed off" },
];

export default function CitizenInquiryDetailModal({
  inquiry,
  onClose,
  onSubmitFeedback,
}: InquiryDetailModalProps) {
  if (!inquiry) return null;

  const [rating, setRating] = useState<number>(inquiry.feedbackRating || 5);
  const [comment, setComment] = useState<string>(inquiry.feedbackComment || "");
  const [feedbackSent, setFeedbackSent] = useState<boolean>(Boolean(inquiry.feedbackRating));

  // Determine current active stage index
  const getStageIndex = (status: string) => {
    switch (status) {
      case "submitted":
        return 0;
      case "under_review":
        return 1;
      case "verified":
        return 2;
      case "assigned":
      case "in_progress":
      case "dispatched":
        return 3;
      case "fulfilled":
      case "resolved":
        return 4;
      case "closed":
        return 5;
      default:
        return 0;
    }
  };

  const currentStageIndex = getStageIndex(inquiry.status);

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSubmitFeedback) {
      onSubmitFeedback(inquiry.id, rating, comment);
    }
    setFeedbackSent(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#F97316]">
                {inquiry.referenceCode}
              </span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                {inquiry.category}
              </span>
            </div>
            <h2 className="mt-1 text-lg font-bold text-[#172033]">
              {inquiry.title}
            </h2>
            <div className="mt-1 flex items-center gap-3 text-xs text-[#64748B]">
              <span className="flex items-center gap-1">
                <IconMapPin className="h-3.5 w-3.5 text-slate-400" />
                <span>{inquiry.locationText}</span>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <IconClock className="h-3.5 w-3.5 text-slate-400" />
                <span>Reported {new Date(inquiry.createdAt).toLocaleDateString()}</span>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <IconX className="h-5 w-5" />
          </button>
        </div>

        {/* Latest Update Box (Image 2 Style) */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5 text-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#172033]">Latest update</span>
            <span className="text-[10px] text-slate-400 font-mono">DMC Field Ops</span>
          </div>
          <p className="text-[#64748B] leading-relaxed">
            {inquiry.description ||
              (currentStageIndex >= 3
                ? "Rescue team is actively dispatched with high-clearance vehicle and medical supplies."
                : "Inquiry is in queue for dispatch. You can escalate this emergency if water is rising.")}
          </p>
        </div>

        {/* Vertical Connected Progress Timeline (Image 2 Style) */}
        <div className="py-5 border-b border-slate-100">
          <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-4">
            Inquiry Progression Timeline
          </p>

          <div className="relative pl-1">
            {/* Background connecting line */}
            <div className="absolute left-[13px] top-3 bottom-5 w-0.5 bg-slate-200" />

            <div className="space-y-5">
              {[
                { title: "Submitted", desc: "Emergency inquiry logged in National Disaster database.", time: new Date(inquiry.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) },
                { title: "Under Review", desc: "Triage & safety priority verification by district officer.", time: currentStageIndex >= 1 ? "Verified" : "—" },
                { title: "Assigned & Dispatched", desc: "Assigned to DMC Western Command & Suwa Seriya 1990 unit.", time: currentStageIndex >= 3 ? "Dispatched" : "—" },
                { title: "In Progress", desc: "Emergency crew en route to coordinates.", time: currentStageIndex >= 3 ? "In Transit" : "—" },
                { title: "Resolved / Fulfilled", desc: "Evacuation completed safely or supplies handed over.", time: currentStageIndex >= 4 ? "Completed" : "—" },
              ].map((step, idx) => {
                const isCompleted = idx < currentStageIndex;
                const isCurrent = idx === currentStageIndex;

                return (
                  <div key={step.title} className="relative flex items-start gap-3.5">
                    <div className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white">
                      {isCompleted ? (
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#059669] text-white">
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

                    <div className="flex-1 min-w-0 pt-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-bold ${isCurrent ? "text-[#2563EB]" : isCompleted ? "text-[#172033]" : "text-slate-400"}`}>
                          {step.title}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400 font-medium">
                          {step.time}
                        </span>
                      </div>
                      <p className={`mt-0.5 text-xs ${isCurrent || isCompleted ? "text-[#64748B]" : "text-slate-400"}`}>
                        {step.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Dispatch & Responder Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-b border-slate-100 text-xs">
          <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5 space-y-2">
            <span className="font-bold text-[#172033] block">
              Assigned Emergency Response Team
            </span>
            <div className="space-y-1 text-slate-700">
              <p className="font-semibold text-[#172033]">
                DMC Western Command Rescue Unit & Suwa Seriya 1990
              </p>
              <p className="text-[11px] text-[#64748B]">
                Vehicle: High-Clearance 4x4 Ambulance & Inflatable Rescue Boat
              </p>
              <div className="flex items-center gap-1.5 pt-1 text-emerald-700 font-bold">
                <IconPhone className="h-3.5 w-3.5" />
                <span>Direct Hotline: 1990 / 117</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5 space-y-2">
            <span className="font-bold text-[#172033] block">
              Citizen Situation Report
            </span>
            <div className="space-y-1 text-slate-700">
              <p className="leading-relaxed">
                {inquiry.description || "Urgent assistance requested for low-lying residential flooding."}
              </p>
              <div className="flex items-center gap-1 pt-1 text-slate-500 font-medium">
                <IconUsers className="h-3.5 w-3.5" />
                <span>People Reported in Need: <strong>{inquiry.peopleAffected || 1}</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* Citizen Feedback Rating (Available for fulfilled inquiries or anytime) */}
        <div className="pt-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2">
            Citizen Satisfaction & Field Feedback
          </p>

          {feedbackSent ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 flex items-center justify-between">
              <div>
                <span className="font-bold block">Feedback Recorded ✓</span>
                <p className="mt-0.5 text-emerald-800">
                  Rating: {rating} / 5 Stars {comment && `• "${comment}"`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackSent(false)}
                className="text-[11px] font-bold text-emerald-700 underline"
              >
                Edit
              </button>
            </div>
          ) : (
            <form onSubmit={handleFeedbackSubmit} className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-600 font-semibold">Service Rating:</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1 text-amber-400 hover:scale-110 transition"
                    >
                      <IconStar
                        className={`h-5 w-5 ${
                          star <= rating ? "text-amber-400 fill-amber-400" : "text-slate-300"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add comments on responder arrival time, medical supplies, or boat assistance..."
                className="h-16 w-full rounded-xl border border-slate-200 bg-[#F5F7FA] p-2.5 text-xs text-[#172033] focus:border-[#F97316] focus:bg-white focus:outline-none"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="rounded-xl bg-[#14243B] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 transition"
                >
                  Submit Official Feedback
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Close Button Footer */}
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#172033] hover:bg-slate-100 transition"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
}

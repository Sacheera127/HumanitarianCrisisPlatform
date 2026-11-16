"use client";

import { useState } from "react";
import {
  IconMapPin,
  IconClock,
  IconChevronRight,
  IconCheckCircle2,
  IconAlertTriangle,
} from "./icons";

export interface IncidentRecord {
  id: string | number;
  referenceCode: string;
  title: string;
  locationText: string;
  category: string;
  createdAt: string;
  severity: "critical" | "high" | "medium" | "low";
  status: string;
  peopleAffected?: number;
  description?: string;
  feedbackRating?: number | null;
  feedbackComment?: string | null;
}

interface CitizenIncidentsTableProps {
  incidents: IncidentRecord[];
  onSelectIncident: (incident: IncidentRecord) => void;
  onViewAll?: () => void;
}

export default function CitizenIncidentsTable({
  incidents,
  onSelectIncident,
  onViewAll,
}: CitizenIncidentsTableProps) {
  const [filter, setFilter] = useState<string>("all");

  const filtered = incidents.filter((i) => {
    if (filter === "all") return true;
    if (filter === "active") return !["fulfilled", "closed", "resolved"].includes(i.status);
    if (filter === "critical") return i.severity === "critical" || i.severity === "high";
    if (filter === "resolved") return ["fulfilled", "closed", "resolved"].includes(i.status);
    return true;
  });

  const getSeverityStyle = (s: IncidentRecord["severity"]) => {
    switch (s) {
      case "critical":
        return "bg-rose-50 text-[#DC2626] border-rose-200";
      case "high":
        return "bg-amber-50 text-[#F59E0B] border-amber-200";
      case "medium":
        return "bg-blue-50 text-[#2563EB] border-blue-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "in_progress":
      case "dispatched":
        return {
          bg: "bg-blue-50 text-blue-700 border-blue-200",
          label: "In Progress",
          dot: "bg-blue-500",
        };
      case "fulfilled":
      case "resolved":
      case "closed":
        return {
          bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
          label: "Resolved",
          dot: "bg-emerald-500",
        };
      case "verified":
        return {
          bg: "bg-purple-50 text-purple-700 border-purple-200",
          label: "Verified",
          dot: "bg-purple-500",
        };
      case "under_review":
        return {
          bg: "bg-amber-50 text-amber-700 border-amber-200",
          label: "Under Review",
          dot: "bg-amber-500",
        };
      default:
        return {
          bg: "bg-slate-100 text-slate-700 border-slate-200",
          label: "Submitted",
          dot: "bg-slate-400",
        };
    }
  };

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs space-y-4">
      {/* Table Header & Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-[#F97316]"></span>
            <h2 className="text-base font-bold tracking-tight text-[#172033]">
              Recent Field Incidents & Inquiries
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Real-time emergency dispatch queue and verification status
          </p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: "all", label: "All" },
            { id: "active", label: "In Action" },
            { id: "critical", label: "Critical" },
            { id: "resolved", label: "Resolved" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition shrink-0 ${
                filter === tab.id
                  ? "bg-[#14243B] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="text-xs font-bold text-[#F97316] hover:underline shrink-0 ml-2"
            >
              View Full Log →
            </button>
          )}
        </div>
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              <th className="py-2.5 pr-4">Reference</th>
              <th className="py-2.5 px-4">Incident Title</th>
              <th className="py-2.5 px-4">Location</th>
              <th className="py-2.5 px-4">Category</th>
              <th className="py-2.5 px-4">Severity</th>
              <th className="py-2.5 px-4">Status</th>
              <th className="py-2.5 pl-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-[#64748B]">
                  No incidents matching the current filter.
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const statusBadge = getStatusBadge(item.status);
                return (
                  <tr
                    key={item.referenceCode}
                    className="hover:bg-[#F5F7FA] transition group"
                  >
                    <td className="py-3 pr-4 font-mono font-bold text-slate-700">
                      {item.referenceCode}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#172033] max-w-xs truncate">
                      {item.title}
                    </td>
                    <td className="py-3 px-4 text-[#64748B] max-w-[180px] truncate">
                      <span className="flex items-center gap-1">
                        <IconMapPin className="h-3 w-3 text-slate-400 shrink-0" />
                        <span>{item.locationText}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 uppercase text-[10px] font-bold tracking-wider text-slate-600">
                      {item.category}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${getSeverityStyle(
                          item.severity
                        )}`}
                      >
                        {item.severity}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusBadge.bg}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${statusBadge.dot}`} />
                        {statusBadge.label}
                      </span>
                    </td>
                    <td className="py-3 pl-4 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectIncident(item)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#172033] hover:border-[#F97316] hover:text-[#F97316] transition shadow-2xs"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List View */}
      <div className="md:hidden space-y-3">
        {filtered.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#64748B]">
            No incidents found.
          </div>
        ) : (
          filtered.map((item) => {
            const statusBadge = getStatusBadge(item.status);
            return (
              <div
                key={item.referenceCode}
                onClick={() => onSelectIncident(item)}
                className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5 space-y-2 cursor-pointer hover:border-slate-300 transition"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-[#172033]">
                    {item.referenceCode}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.2 text-[10px] font-bold ${statusBadge.bg}`}
                  >
                    <span className={`h-1 w-1 rounded-full ${statusBadge.dot}`} />
                    {statusBadge.label}
                  </span>
                </div>

                <h4 className="text-sm font-bold text-[#172033] leading-snug">
                  {item.title}
                </h4>

                <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                  <span className="flex items-center gap-1">
                    <IconMapPin className="h-3 w-3 text-slate-400" />
                    <span>{item.locationText}</span>
                  </span>
                  <span className="uppercase text-[10px] font-bold text-slate-500">
                    {item.category}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-200/80 text-[11px]">
                  <span className="font-semibold text-slate-600">
                    Severity:{" "}
                    <span className="uppercase font-bold text-[#DC2626]">
                      {item.severity}
                    </span>
                  </span>
                  <span className="font-bold text-[#F97316] flex items-center gap-0.5">
                    View Details
                    <IconChevronRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

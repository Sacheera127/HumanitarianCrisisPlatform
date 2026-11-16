"use client";

import { useState } from "react";
import {
  IconAlertTriangle,
  IconRadio,
  IconClock,
  IconMapPin,
  IconChevronRight,
  IconCheckCircle2,
} from "./icons";

export interface EmergencyAlertItem {
  id: string;
  title: string;
  district: string;
  timestamp: string;
  severity: "critical" | "warning" | "info" | "resolved";
  summary: string;
  instruction?: string;
}

const DEFAULT_ALERTS: EmergencyAlertItem[] = [
  {
    id: "alert-1",
    title: "Kalu Ganga High Flood Inundation Warning",
    district: "Ratnapura & Kalutara",
    timestamp: "25m ago",
    severity: "critical",
    summary:
      "Water levels at Putupaula and Ellagawa hydrometric stations have crossed major flood thresholds. Low-lying residents must move to designated higher ground.",
    instruction: "Follow evacuation directions from District Secretariat and Sri Lanka Army boats.",
  },
  {
    id: "alert-2",
    title: "Landslide Early Warning Level 2 (Amber)",
    district: "Kegalle, Kandy, Badulla",
    timestamp: "1h 10m ago",
    severity: "warning",
    summary:
      "24-hour rainfall exceeded 150mm in central hill slopes. Pre-landslide signs such as ground cracks and slanting trees observed.",
    instruction: "Avoid steep embankments and remain vigilant during overnight downpours.",
  },
  {
    id: "alert-3",
    title: "Suwa Seriya 1990 Special Flood Fleet Deployed",
    district: "Western & Sabaragamuwa",
    timestamp: "2h 45m ago",
    severity: "info",
    summary:
      "High-clearance 4x4 rescue ambulances stationed at key divisional hospitals to service emergency medical dispatches.",
    instruction: "Call 1990 toll-free or submit an inquiry through the Citizen Dashboard for medical triage.",
  },
  {
    id: "alert-4",
    title: "Kelani River Biyagama Flood Gates Normalized",
    district: "Gampaha",
    timestamp: "4h ago",
    severity: "resolved",
    summary:
      "Water drainage completed successfully along the Biyagama-Kelaniya corridor. Main access roads cleared for relief transport.",
    instruction: "Normal traffic flow restored. Caution advised near water drainage canals.",
  },
];

export default function CitizenEmergencyAlerts({
  alerts = DEFAULT_ALERTS,
}: {
  alerts?: EmergencyAlertItem[];
}) {
  const [filterSeverity, setFilterSeverity] = useState<string>("all");
  const [expandedId, setExpandedId] = useState<string | null>("alert-1");

  const filteredAlerts = alerts.filter((a) => {
    if (filterSeverity === "all") return true;
    return a.severity === filterSeverity;
  });

  const getSeverityBadge = (severity: EmergencyAlertItem["severity"]) => {
    switch (severity) {
      case "critical":
        return {
          bg: "bg-rose-50 text-[#DC2626] border-rose-200",
          dot: "bg-[#DC2626]",
          label: "Critical",
        };
      case "warning":
        return {
          bg: "bg-amber-50 text-[#F59E0B] border-amber-200",
          dot: "bg-[#F59E0B]",
          label: "Warning",
        };
      case "info":
        return {
          bg: "bg-blue-50 text-[#2563EB] border-blue-200",
          dot: "bg-[#2563EB]",
          label: "Information",
        };
      case "resolved":
        return {
          bg: "bg-emerald-50 text-[#059669] border-emerald-200",
          dot: "bg-[#059669]",
          label: "Resolved",
        };
    }
  };

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs">
      {/* Header & Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-[#DC2626] animate-pulse"></span>
            <h2 className="text-base font-bold tracking-tight text-[#172033]">
              Active National Emergency Alerts
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Disaster Management Centre (DMC) Islandwide Warning Network
          </p>
        </div>

        {/* Severity Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: "all", label: "All Alerts" },
            { id: "critical", label: "Critical" },
            { id: "warning", label: "Warning" },
            { id: "info", label: "Information" },
            { id: "resolved", label: "Resolved" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterSeverity(tab.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition shrink-0 ${
                filterSeverity === tab.id
                  ? "bg-[#14243B] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Alerts List */}
      <div className="mt-4 divide-y divide-slate-100">
        {filteredAlerts.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#64748B]">
            No alerts matching the selected priority filter.
          </div>
        ) : (
          filteredAlerts.map((alert) => {
            const badge = getSeverityBadge(alert.severity);
            const isExpanded = expandedId === alert.id;

            return (
              <div
                key={alert.id}
                className="py-3.5 transition first:pt-0 last:pb-0"
              >
                <div
                  onClick={() => setExpandedId(isExpanded ? null : alert.id)}
                  className="flex items-start justify-between gap-4 cursor-pointer group"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badge.bg}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`}></span>
                        {badge.label}
                      </span>

                      <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                        <IconMapPin className="h-3 w-3 text-slate-400" />
                        {alert.district}
                      </span>

                      <span className="flex items-center gap-1 text-[11px] text-[#64748B]">
                        <IconClock className="h-3 w-3 text-slate-400" />
                        {alert.timestamp}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-[#172033] group-hover:text-[#F97316] transition-colors">
                      {alert.title}
                    </h3>

                    <p className="text-xs text-[#64748B] leading-relaxed">
                      {alert.summary}
                    </p>

                    {isExpanded && alert.instruction && (
                      <div className="mt-2 rounded-xl border border-slate-200 bg-[#F5F7FA] p-3 text-xs">
                        <span className="font-bold text-[#172033] block mb-0.5">
                          Official Directive:
                        </span>
                        <p className="text-[#64748B] leading-normal">{alert.instruction}</p>
                      </div>
                    )}
                  </div>

                  <div className="pt-1 shrink-0">
                    <IconChevronRight
                      className={`h-4 w-4 text-slate-400 transition-transform ${
                        isExpanded ? "rotate-90 text-[#F97316]" : ""
                      }`}
                    />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

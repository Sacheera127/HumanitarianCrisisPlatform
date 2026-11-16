"use client";

import {
  IconAlertTriangle,
  IconUsers,
  IconHome,
  IconCheckCircle2,
} from "./icons";

interface CitizenStatsGridProps {
  activeIncidentsCount: number;
  peopleInNeedCount: number;
  availableSheltersCount: number;
  resolvedTodayCount: number;
}

export default function CitizenStatsGrid({
  activeIncidentsCount,
  peopleInNeedCount,
  availableSheltersCount,
  resolvedTodayCount,
}: CitizenStatsGridProps) {
  const stats = [
    {
      id: "active-incidents",
      title: "Active Incidents",
      value: activeIncidentsCount,
      trend: "+2 new reports in 1hr",
      trendType: "warning",
      statusText: "Requires Emergency Response",
      accentBorder: "border-l-4 border-l-[#F59E0B]",
      iconBg: "bg-amber-50 text-amber-600",
      icon: <IconAlertTriangle className="h-5 w-5" />,
    },
    {
      id: "people-in-need",
      title: "People in Need",
      value: peopleInNeedCount,
      trend: "Islandwide relief queue",
      trendType: "critical",
      statusText: "Priority Medical & Rations",
      accentBorder: "border-l-4 border-l-[#DC2626]",
      iconBg: "bg-rose-50 text-rose-600",
      icon: <IconUsers className="h-5 w-5" />,
    },
    {
      id: "available-shelters",
      title: "Available Shelters",
      value: availableSheltersCount,
      trend: "4 open with medical bays",
      trendType: "info",
      statusText: "Dry Bedding & Kitchens",
      accentBorder: "border-l-4 border-l-[#2563EB]",
      iconBg: "bg-blue-50 text-blue-600",
      icon: <IconHome className="h-5 w-5" />,
    },
    {
      id: "resolved-today",
      title: "Resolved Today",
      value: resolvedTodayCount,
      trend: "94.2% fulfillment rate",
      trendType: "success",
      statusText: "Dispatched & Delivered",
      accentBorder: "border-l-4 border-l-[#059669]",
      iconBg: "bg-emerald-50 text-emerald-600",
      icon: <IconCheckCircle2 className="h-5 w-5" />,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.id}
          className={`flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition-all hover:shadow-sm ${stat.accentBorder}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                {stat.title}
              </p>
              <h3 className="mt-2 text-3xl font-extrabold tracking-tight text-[#172033] tabular-nums">
                {stat.value.toLocaleString()}
              </h3>
            </div>
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${stat.iconBg}`}>
              {stat.icon}
            </div>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">{stat.trend}</span>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider ${
                  stat.trendType === "critical"
                    ? "text-[#DC2626]"
                    : stat.trendType === "warning"
                    ? "text-[#F59E0B]"
                    : stat.trendType === "info"
                    ? "text-[#2563EB]"
                    : "text-[#059669]"
                }`}
              >
                ● Active
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-[#64748B]">{stat.statusText}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

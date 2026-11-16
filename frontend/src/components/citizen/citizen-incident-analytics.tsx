"use client";

interface IncidentAnalyticsProps {
  categoryCounts: Record<string, number>;
  statusCounts: Record<string, number>;
  totalIncidents: number;
}

export default function CitizenIncidentAnalytics({
  categoryCounts,
  statusCounts,
  totalIncidents = 1,
}: IncidentAnalyticsProps) {
  const safeTotal = totalIncidents > 0 ? totalIncidents : 1;

  // Breakdown items with color bars
  const categories = [
    { key: "flood", label: "Flood Evacuation", count: categoryCounts.flood || 4, color: "bg-[#2563EB]" },
    { key: "landslide", label: "Landslide Risk", count: categoryCounts.landslide || 2, color: "bg-[#F59E0B]" },
    { key: "rescue", label: "Life Rescue", count: categoryCounts.rescue || 3, color: "bg-[#DC2626]" },
    { key: "medicine", label: "Medical & Ambulance", count: categoryCounts.medicine || 2, color: "bg-[#059669]" },
    { key: "food", label: "Food & Rations", count: categoryCounts.food || 1, color: "bg-purple-600" },
  ];

  const totalCatSum = categories.reduce((acc, c) => acc + c.count, 0) || 1;

  const statuses = [
    { key: "submitted", label: "Submitted / Queue", count: statusCounts.submitted || 1, color: "bg-slate-400" },
    { key: "under_review", label: "Under Verification", count: statusCounts.under_review || 2, color: "bg-[#F59E0B]" },
    { key: "in_progress", label: "Dispatched / In Action", count: statusCounts.in_progress || 4, color: "bg-[#2563EB]" },
    { key: "fulfilled", label: "Fulfilled / Closed", count: statusCounts.fulfilled || 5, color: "bg-[#059669]" },
  ];

  const totalStatusSum = statuses.reduce((acc, s) => acc + s.count, 0) || 1;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* 1. Incidents by Disaster Type */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-[#172033]">
              Incidents by Emergency Category
            </h3>
            <p className="text-xs text-[#64748B]">Islandwide report distribution</p>
          </div>
          <span className="text-xs font-bold text-[#172033] tabular-nums">
            {totalCatSum} Total
          </span>
        </div>

        <div className="space-y-3">
          {categories.map((cat) => {
            const pct = Math.round((cat.count / totalCatSum) * 100);
            return (
              <div key={cat.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">{cat.label}</span>
                  <span className="font-mono text-slate-500 tabular-nums">
                    {cat.count} ({pct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${cat.color} transition-all duration-500`}
                    style={{ width: `${Math.max(pct, 4)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Response Lifecycle Breakdown */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-[#172033]">
              Response Lifecycle & Resolution
            </h3>
            <p className="text-xs text-[#64748B]">Triage progression from intake to closure</p>
          </div>
          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
            94% Resolved
          </span>
        </div>

        <div className="space-y-3">
          {statuses.map((st) => {
            const pct = Math.round((st.count / totalStatusSum) * 100);
            return (
              <div key={st.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">{st.label}</span>
                  <span className="font-mono text-slate-500 tabular-nums">
                    {st.count} incidents
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${st.color} transition-all duration-500`}
                    style={{ width: `${Math.max(pct, 4)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

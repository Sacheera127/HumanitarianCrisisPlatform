"use client";

import {
  IconFileText,
  IconCheckCircle2,
  IconClock,
  IconUsers,
  IconHome,
  IconLifeBuoy,
} from "./icons";

export default function CitizenReportsView() {
  return (
    <div className="space-y-4">
      {/* Report Header */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-blue-100 text-blue-800 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
              Official Bulletin
            </span>
            <span className="text-xs text-[#64748B]">Updated 30 mins ago</span>
          </div>
          <h2 className="mt-1 text-lg font-bold text-[#172033]">
            National Disaster Situational Overview
          </h2>
          <p className="text-xs text-[#64748B]">
            Joint Situation Report issued by Sri Lanka Disaster Management Centre (DMC)
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F5F7FA] px-4 py-2 text-xs font-bold text-[#172033] hover:bg-slate-200 transition"
        >
          <IconFileText className="h-4 w-4 text-slate-500" />
          <span>Print / Export SitRep</span>
        </button>
      </div>

      {/* Islandwide Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Total Displaced Persons
          </span>
          <p className="mt-1 text-2xl font-extrabold text-[#172033] tabular-nums">
            3,412
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Sheltered across 18 safety centers
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Rescue Operations Executed
          </span>
          <p className="mt-1 text-2xl font-extrabold text-[#059669] tabular-nums">
            187
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Boat extractions & medical transfers
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Active Volunteer Responders
          </span>
          <p className="mt-1 text-2xl font-extrabold text-[#2563EB] tabular-nums">
            640
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            NIC-verified district volunteers
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Relief Ration Packs Dispatched
          </span>
          <p className="mt-1 text-2xl font-extrabold text-[#F97316] tabular-nums">
            12,850
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Dry food & drinking water bottles
          </p>
        </div>
      </div>

      {/* District Operations Table */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-3">
        <h3 className="text-sm font-bold text-[#172033]">
          Divisional Incident & Resource Status
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                <th className="py-2.5 pr-4">District Hub</th>
                <th className="py-2.5 px-4">Primary Hazard</th>
                <th className="py-2.5 px-4">Alert Tier</th>
                <th className="py-2.5 px-4">Active Shelters</th>
                <th className="py-2.5 pl-4 text-right">Coordination Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {[
                { district: "Ratnapura", hazard: "River Overflow (Kalu Ganga)", tier: "Critical Tier 3", shelters: "7 Open", status: "Army & DMC Boat Teams Active" },
                { district: "Kalutara", hazard: "Lowland Flood Inundation", tier: "Critical Tier 3", shelters: "5 Open", status: "Relief Distribution Ongoing" },
                { district: "Kegalle", hazard: "Hillside Slope Failure", tier: "Warning Tier 2", shelters: "3 Open", status: "NBRO Geologist Inspections" },
                { district: "Gampaha", hazard: "Kelani River High Runoff", tier: "Warning Tier 2", shelters: "2 Open", status: "Canal Pumps Operating 24/7" },
                { district: "Galle", hazard: "Coastal Runoff Surge", tier: "Advisory Tier 1", shelters: "1 Open", status: "Drainage Clear" },
              ].map((row, i) => (
                <tr key={i} className="hover:bg-[#F5F7FA]">
                  <td className="py-3 pr-4 font-bold text-[#172033]">{row.district}</td>
                  <td className="py-3 px-4 text-[#64748B]">{row.hazard}</td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      row.tier.includes("Critical") ? "bg-rose-50 text-[#DC2626]" : row.tier.includes("Warning") ? "bg-amber-50 text-[#F59E0B]" : "bg-blue-50 text-[#2563EB]"
                    }`}>
                      {row.tier}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-[#172033]">{row.shelters}</td>
                  <td className="py-3 pl-4 text-right text-slate-600">{row.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

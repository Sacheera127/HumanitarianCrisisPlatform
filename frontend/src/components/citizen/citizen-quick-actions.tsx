"use client";

import {
  IconLifeBuoy,
  IconAlertTriangle,
  IconHome,
  IconRadio,
  IconArrowRight,
  IconPhone,
} from "./icons";

interface CitizenQuickActionsProps {
  onRequestAssistance: () => void;
  onReportIncident: () => void;
  onFindShelter: () => void;
  onViewAlerts: () => void;
}

export default function CitizenQuickActions({
  onRequestAssistance,
  onReportIncident,
  onFindShelter,
  onViewAlerts,
}: CitizenQuickActionsProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[#172033]">
          Emergency Quick Actions
        </h2>
        <span className="text-[11px] font-semibold text-[#64748B]">
          Direct Citizen Dispatch
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* 1. Request Emergency Assistance (Primary Action) */}
        <button
          type="button"
          onClick={onRequestAssistance}
          className="group flex flex-col justify-between rounded-2xl border border-orange-300 bg-gradient-to-br from-orange-500 to-[#F97316] p-4 text-left text-white shadow-xs hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-white backdrop-blur-xs">
              <IconLifeBuoy className="h-5 w-5" />
            </div>
            <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              Emergency
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-sm font-bold tracking-tight text-white">
              Request Assistance
            </h3>
            <p className="mt-0.5 text-xs text-orange-100">
              Submit rescue, food, medical, or evacuation inquiry.
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs font-semibold text-white/90 group-hover:text-white">
            <span>Open Inquiry Form</span>
            <IconArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </div>
        </button>

        {/* 2. Report Incident */}
        <button
          type="button"
          onClick={onReportIncident}
          className="group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 text-left shadow-xs hover:border-slate-300 hover:shadow-sm transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <IconAlertTriangle className="h-5 w-5" />
            </div>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              Field Report
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-sm font-bold tracking-tight text-[#172033]">
              Report Incident
            </h3>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Notify DMC of rising flood, road block, or landslide.
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs font-semibold text-[#172033] group-hover:text-[#F97316]">
            <span>Report Hazard</span>
            <IconArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </div>
        </button>

        {/* 3. Find Nearby Shelter */}
        <button
          type="button"
          onClick={onFindShelter}
          className="group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 text-left shadow-xs hover:border-slate-300 hover:shadow-sm transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <IconHome className="h-5 w-5" />
            </div>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              Safe Zones
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-sm font-bold tracking-tight text-[#172033]">
              Find Nearby Shelter
            </h3>
            <p className="mt-0.5 text-xs text-[#64748B]">
              View closest relief shelters, capacity, and route.
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs font-semibold text-[#172033] group-hover:text-[#2563EB]">
            <span>Shelter Directory</span>
            <IconArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </div>
        </button>

        {/* 4. Emergency Alerts & Hotlines */}
        <button
          type="button"
          onClick={onViewAlerts}
          className="group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 text-left shadow-xs hover:border-slate-300 hover:shadow-sm transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-[#DC2626]">
              <IconRadio className="h-5 w-5" />
            </div>
            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-[#DC2626]">
              National Feed
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-sm font-bold tracking-tight text-[#172033]">
              Emergency Alerts & Radar
            </h3>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Live weather radar, DMC bulletins & 119 / 1990 contacts.
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs font-semibold text-[#172033] group-hover:text-[#DC2626]">
            <span>View Alerts</span>
            <IconArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </div>
        </button>
      </div>
    </div>
  );
}

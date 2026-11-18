"use client";

import {
  IconPhone,
  IconShieldCheck,
  IconLifeBuoy,
  IconAlertTriangle,
  IconUsers,
  IconArrowRight,
} from "./icons";

interface CitizenResourcesViewProps {
  onApplyVolunteer?: () => void;
  isVolunteerApproved?: boolean;
}

export default function CitizenResourcesView({
  onApplyVolunteer,
  isVolunteerApproved,
}: CitizenResourcesViewProps) {
  const hotlines = [
    { title: "Police Emergency Desk", number: "119", desc: "Life danger, civil safety & search coordination", color: "text-[#DC2626]" },
    { title: "Suwa Seriya Ambulance", number: "1990", desc: "Toll-free 24/7 emergency medical pre-hospital dispatch", color: "text-[#059669]" },
    { title: "Disaster Management Centre", number: "117", desc: "National flood, cyclone & landslide early warnings", color: "text-[#005288]" },
    { title: "Sri Lanka Navy Maritime Rescue", number: "011 244 5368", desc: "Boat evacuations in inundated river basins", color: "text-[#2563EB]" },
  ];

  return (
    <div className="space-y-5">
      {/* 1. Hotlines Grid */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#172033]">
            24/7 National Emergency Hotlines
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Direct emergency services toll-free lines across Sri Lanka
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {hotlines.map((h) => (
            <div
              key={h.number}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F5F7FA] p-4"
            >
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {h.title}
                </span>
                <p className={`mt-1 font-mono text-2xl font-extrabold ${h.color}`}>
                  {h.number}
                </p>
                <p className="mt-1 text-xs text-[#64748B] leading-relaxed">
                  {h.desc}
                </p>
              </div>
              <a
                href={`tel:${h.number.replace(/\s+/g, "")}`}
                className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-[#172033] hover:border-[#005288] hover:text-[#005288] transition shadow-2xs"
              >
                <IconPhone className="h-3.5 w-3.5" />
                <span>Call Emergency</span>
              </a>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Volunteer Emergency Corps Enrollment */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <IconShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-emerald-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-900">
                  Citizen Volunteer Corps
                </span>
                <span className="text-xs font-semibold text-emerald-800">
                  {isVolunteerApproved ? "Status: Promoted Official Volunteer" : "National Service"}
                </span>
              </div>
              <h3 className="mt-1 text-base font-bold text-emerald-950">
                Join the Sri Lanka Disaster Volunteer Response Network
              </h3>
              <p className="mt-1 text-xs text-emerald-900 max-w-2xl leading-relaxed">
                Certified citizen volunteers assist with district first aid, community ration logistics, elderly evacuations, and flood relief operations. All submissions are verified with NIC by District Coordinators.
              </p>
            </div>
          </div>

          <div className="shrink-0">
            {isVolunteerApproved ? (
              <a
                href="/volunteer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 transition"
              >
                <span>Go to Volunteer Hub</span>
                <IconArrowRight className="h-3.5 w-3.5" />
              </a>
            ) : onApplyVolunteer ? (
              <button
                type="button"
                onClick={onApplyVolunteer}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 transition cursor-pointer"
              >
                <span>Apply as Volunteer</span>
                <IconArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* 3. Safety Guidelines & Protocols */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-blue-700 font-bold text-sm">
            <IconLifeBuoy className="h-5 w-5" />
            <span>Monsoon Flood Evacuation Protocol</span>
          </div>
          <ul className="space-y-2 text-xs text-slate-700 list-disc list-inside leading-relaxed">
            <li>Turn off main electricity switches and gas cylinders before water enters living spaces.</li>
            <li>Pack essential documents (NIC, deeds, medication) in waterproof sealed pouches.</li>
            <li>Never attempt to walk or drive through moving water above 6 inches in depth.</li>
            <li>Move livestock to designated higher pasture ground in your Grama Niladhari division.</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-amber-700 font-bold text-sm">
            <IconAlertTriangle className="h-5 w-5" />
            <span>Landslide & Hill Slope Warning Signs</span>
          </div>
          <ul className="space-y-2 text-xs text-slate-700 list-disc list-inside leading-relaxed">
            <li>Noticeable cracks widening on masonry walls, floors, or hill slopes.</li>
            <li>Sudden appearance of muddy water springs or sudden drying of active wells.</li>
            <li>Telephone poles, coconut palms, or retaining walls leaning downhill.</li>
            <li>Rumbling ground noises preceding rockfalls — evacuate immediately upslope or sideways.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

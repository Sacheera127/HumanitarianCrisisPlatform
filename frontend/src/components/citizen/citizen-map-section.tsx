"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import type { ShelterMarker, VolunteerMarker } from "../weather-crisis-map";
import {
  IconCompass,
  IconHome,
  IconRadio,
  IconAlertTriangle,
  IconShieldCheck,
  IconRefresh,
} from "./icons";

// Dynamically import map with ssr: false
const WeatherCrisisMap = dynamic(() => import("@/components/weather-crisis-map"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] w-full flex-col items-center justify-center rounded-xl bg-slate-100 border border-slate-200">
      <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#F97316] border-t-transparent" />
      <p className="mt-3 text-xs font-semibold text-slate-500">
        Loading GIS Disaster Overview & Weather Radar...
      </p>
    </div>
  ),
});

interface CitizenMapSectionProps {
  userLocation: { lat: number; lng: number };
  shelters: ShelterMarker[];
  volunteers: VolunteerMarker[];
  onSelectShelter?: (shelter: ShelterMarker) => void;
  onSelectVolunteer?: (volunteer: VolunteerMarker) => void;
  onExpandMap?: () => void;
}

export default function CitizenMapSection({
  userLocation,
  shelters,
  volunteers,
  onSelectShelter,
  onSelectVolunteer,
  onExpandMap,
}: CitizenMapSectionProps) {
  const [selectedLegend, setSelectedLegend] = useState<string>("all");

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs space-y-4">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-[#F97316]"></span>
            <h2 className="text-base font-bold tracking-tight text-[#172033]">
              Disaster Overview GIS Map
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Real-time radar precipitation, high-risk inundation zones, and verified safe shelters
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onExpandMap && (
            <button
              type="button"
              onClick={onExpandMap}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-1.5 text-xs font-semibold text-[#172033] hover:bg-slate-200 transition"
            >
              <IconRadio className="h-3.5 w-3.5 text-[#F97316]" />
              <span>Full Weather Radar</span>
            </button>
          )}
        </div>
      </div>

      {/* Map Canvas */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0]">
        <WeatherCrisisMap
          userLocation={userLocation}
          shelters={shelters}
          volunteers={volunteers}
          onSelectShelter={onSelectShelter}
          onSelectVolunteer={onSelectVolunteer}
          height={440}
        />
      </div>

      {/* GIS Legend & Indicator Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F5F7FA] p-3 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-slate-700">
          <span className="font-bold text-[#172033]">Map Legend:</span>

          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]"></span>
            <span className="font-medium text-[#172033]">Critical Flood / Life Threat</span>
          </span>

          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]"></span>
            <span className="font-medium text-[#172033]">Landslide / High Urgency</span>
          </span>

          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#059669]"></span>
            <span className="font-medium text-[#172033]">Safe Shelter / Medical Post</span>
          </span>

          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]"></span>
            <span className="font-medium text-[#172033]">Active Responders</span>
          </span>
        </div>

        <div className="text-[11px] font-mono text-[#64748B]">
          Projection: WGS 84 • Sri Lanka Grid
        </div>
      </div>
    </div>
  );
}

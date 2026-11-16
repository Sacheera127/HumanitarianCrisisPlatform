"use client";

import { useState } from "react";
import type { ShelterMarker } from "../weather-crisis-map";
import {
  IconHome,
  IconMapPin,
  IconPhone,
  IconSearch,
  IconCheckCircle2,
  IconUsers,
} from "./icons";

interface CitizenSheltersViewProps {
  shelters: ShelterMarker[];
  userCoords: { lat: number; lng: number };
  onSelectShelter?: (shelter: ShelterMarker) => void;
}

export default function CitizenSheltersView({
  shelters,
  userCoords,
  onSelectShelter,
}: CitizenSheltersViewProps) {
  const [search, setSearch] = useState("");
  const [filterMedicalOnly, setFilterMedicalOnly] = useState(false);

  const filtered = shelters.filter((s) => {
    if (filterMedicalOnly && !s.hasMedical) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        (s.address && s.address.toLowerCase().includes(q)) ||
        (s.facilities && s.facilities.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Search and Filters Header */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#172033]">
              Approved Emergency Relief Shelters
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Government-verified safe assembly centers with food, bedding, and medical triage
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px]">
              <IconSearch className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search shelter name or town..."
                className="h-9 w-full rounded-xl border border-slate-200 bg-[#F5F7FA] pl-9 pr-3 text-xs text-[#172033] focus:border-[#F97316] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setFilterMedicalOnly(!filterMedicalOnly)}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                filterMedicalOnly
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              Medical Post Only
            </button>
          </div>
        </div>
      </div>

      {/* Shelters Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-[#64748B]">
            No approved shelters matching your criteria.
          </div>
        ) : (
          filtered.map((shelter) => {
            const occupancyPct = Math.round((shelter.occupancy / (shelter.capacity || 1)) * 100);
            const isFull = occupancyPct >= 95;

            return (
              <div
                key={shelter.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs hover:border-slate-300 transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                        <IconHome className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-[#172033] leading-snug">
                          {shelter.name}
                        </h3>
                        <p className="text-[11px] text-[#64748B] flex items-center gap-1 mt-0.5">
                          <IconMapPin className="h-3 w-3 text-slate-400" />
                          <span>{shelter.address || "Sri Lanka Designated Zone"}</span>
                        </p>
                      </div>
                    </div>

                    {shelter.distanceKm != null && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold font-mono text-slate-700 shrink-0">
                        {shelter.distanceKm} km
                      </span>
                    )}
                  </div>

                  {/* Occupancy Progress */}
                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-600">Shelter Capacity</span>
                      <span className="tabular-nums font-mono text-[#172033]">
                        {shelter.occupancy} / {shelter.capacity} beds ({occupancyPct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isFull
                            ? "bg-[#DC2626]"
                            : occupancyPct > 70
                            ? "bg-[#F59E0B]"
                            : "bg-[#059669]"
                        }`}
                        style={{ width: `${Math.min(occupancyPct, 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Facilities tags */}
                  {shelter.facilities && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {shelter.facilities.split(",").map((f, i) => (
                        <span
                          key={i}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700 capitalize"
                        >
                          {f.trim()}
                        </span>
                      ))}
                      {shelter.hasMedical && (
                        <span className="rounded-md bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold">
                          Medical Clinic ✓
                        </span>
                      )}
                      {shelter.wheelchairAccessible && (
                        <span className="rounded-md bg-blue-100 text-blue-800 px-2 py-0.5 text-[10px] font-bold">
                          Accessible
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                      isFull ? "text-[#DC2626]" : "text-[#059669]"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isFull ? "bg-[#DC2626]" : "bg-[#059669]"
                      }`}
                    />
                    {isFull ? "At Full Capacity" : "Open & Accepting Evacuees"}
                  </span>

                  <button
                    type="button"
                    onClick={() => onSelectShelter && onSelectShelter(shelter)}
                    className="rounded-xl border border-slate-200 bg-[#F5F7FA] px-3 py-1.5 text-xs font-bold text-[#172033] hover:border-[#F97316] hover:text-[#F97316] transition"
                  >
                    Pin on GIS Map
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  IconCloudRain,
  IconMapPin,
  IconClock,
  IconShieldCheck,
  IconArrowRight,
  IconCompass,
} from "./icons";

interface CitizenWelcomeBarProps {
  citizenUser: {
    fullName: string;
    email: string;
  } | null;
  coords: { lat: number; lng: number };
  locName: string;
  onDistrictSelect: (lat: number, lng: number, name: string) => void;
  onDetectGps: () => void;
  isVolunteerApproved: boolean;
}

const DISTRICT_PRESETS = [
  { name: "Ratnapura (Coordination Hub)", lat: 6.6828, lng: 80.3992 },
  { name: "Colombo (National HQ)", lat: 6.9271, lng: 79.8612 },
  { name: "Kalutara (Lowland Basin)", lat: 6.5854, lng: 79.9607 },
  { name: "Kegalle (Landslide Zone)", lat: 7.2513, lng: 80.3464 },
  { name: "Kandy (Central Highlands)", lat: 7.2906, lng: 80.6337 },
  { name: "Galle (Southern Coast)", lat: 6.0535, lng: 80.221 },
  { name: "Matara (Nilwala Basin)", lat: 5.9549, lng: 80.555 },
  { name: "Gampaha (Kelani Basin)", lat: 7.084, lng: 79.993 },
  { name: "Badulla (Eastern Slopes)", lat: 6.9934, lng: 81.055 },
  { name: "Anuradhapura (Dry Zone)", lat: 8.3114, lng: 80.4037 },
];

export default function CitizenWelcomeBar({
  citizenUser,
  coords,
  locName,
  onDistrictSelect,
  onDetectGps,
  isVolunteerApproved,
}: CitizenWelcomeBarProps) {
  const [currentTime, setCurrentTime] = useState<string>("");
  const [currentDate, setCurrentDate] = useState<string>("");

  useEffect(() => {
    function updateDateTime() {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("en-US", {
          hour12: true,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
      setCurrentDate(
        now.toLocaleDateString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      );
    }

    updateDateTime();
    const timer = setInterval(updateDateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-4">
      {/* Volunteer Promotion Alert (if approved) */}
      {isVolunteerApproved && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50/90 p-4 text-emerald-950 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                <IconShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-emerald-200/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-900">
                    Official Volunteer Verified
                  </span>
                  <span className="text-xs font-semibold text-emerald-800">Promoted Account</span>
                </div>
                <p className="mt-0.5 text-xs text-emerald-900 leading-snug">
                  Your volunteer credential has been approved. You have full access to field assignments, responder dispatches, and relief logs.
                </p>
              </div>
            </div>
            <Link
              href="/volunteer"
              className="inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 text-xs font-bold text-white shadow-xs transition shrink-0"
            >
              <span>Open Volunteer Hub</span>
              <IconArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Main Welcome Container */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Left: Greeting & Date */}
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#F97316]"></span>
              <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Sri Lanka National Disaster Management System
              </span>
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#172033]">
              Welcome back, {citizenUser?.fullName ? citizenUser.fullName.split(" ")[0] : "Citizen"}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
              <span className="flex items-center gap-1.5 font-medium">
                <IconClock className="h-3.5 w-3.5 text-slate-400" />
                <span className="tabular-nums">{currentDate || "Loading date..."}</span>
                <span className="text-slate-300">•</span>
                <span className="font-semibold text-[#172033] tabular-nums">{currentTime || "..."}</span>
              </span>
              <span className="text-slate-300">•</span>
              <span className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                <span>Real-Time Alert Feed Active</span>
              </span>
            </div>
          </div>

          {/* Right: Detected Weather Summary & Location Switcher */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Weather Widget */}
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                <IconCloudRain className="h-5 w-5" />
              </div>
              <div className="text-left">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-[#172033] tabular-nums">29°C</span>
                  <span className="text-[11px] font-semibold text-[#64748B]">Monsoon Rain</span>
                </div>
                <div className="text-[10px] text-slate-500">
                  Humidity 82% • Wind 16 km/h
                </div>
              </div>
            </div>

            {/* GPS & District Switcher */}
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F5F7FA] p-1.5">
              <div className="flex items-center gap-1.5 pl-2 text-xs font-semibold text-slate-700">
                <IconMapPin className="h-4 w-4 text-[#F97316] shrink-0" />
                <span className="font-mono text-[11px] text-[#172033] tabular-nums hidden sm:inline">
                  {coords.lat.toFixed(2)}°N, {coords.lng.toFixed(2)}°E
                </span>
              </div>

              <select
                value={`${coords.lat},${coords.lng}`}
                onChange={(e) => {
                  const [la, ln] = e.target.value.split(",").map(Number);
                  const selected = DISTRICT_PRESETS.find((d) => Math.abs(d.lat - la) < 0.01 && Math.abs(d.lng - ln) < 0.01);
                  if (selected) {
                    onDistrictSelect(selected.lat, selected.lng, selected.name);
                  }
                }}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-[#172033] focus:border-[#F97316] focus:outline-none"
              >
                {DISTRICT_PRESETS.map((d) => (
                  <option key={d.name} value={`${d.lat},${d.lng}`}>
                    {d.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={onDetectGps}
                title="Detect Real Device GPS"
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-[#F97316] hover:border-[#F97316] transition"
              >
                <IconCompass className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

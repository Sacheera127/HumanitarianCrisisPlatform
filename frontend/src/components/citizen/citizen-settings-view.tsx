"use client";

import { useState } from "react";
import {
  IconSettings,
  IconShieldCheck,
  IconPhone,
  IconMapPin,
  IconCheckCircle2,
} from "./icons";

interface CitizenSettingsViewProps {
  citizenUser: {
    fullName: string;
    email: string;
    picture?: string;
    role?: string;
  } | null;
  currentDistrict: string;
  onDistrictChange: (district: string) => void;
  isVolunteerApproved: boolean;
}

export default function CitizenSettingsView({
  citizenUser,
  currentDistrict,
  onDistrictChange,
  isVolunteerApproved,
}: CitizenSettingsViewProps) {
  const [phone, setPhone] = useState("+94 77 123 4567");
  const [notifySms, setNotifySms] = useState(true);
  const [notifyBrowser, setNotifyBrowser] = useState(true);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs">
        <h2 className="text-base font-bold text-[#172033]">Citizen Profile & Preferences</h2>
        <p className="mt-0.5 text-xs text-[#64748B]">
          Manage emergency contact points and priority notification settings
        </p>

        {/* Profile Card */}
        <div className="mt-5 flex items-center gap-4 rounded-xl border border-slate-200 bg-[#F5F7FA] p-4">
          {citizenUser?.picture ? (
            <img
              src={citizenUser.picture}
              alt="Profile"
              className="h-12 w-12 rounded-full object-cover ring-2 ring-[#F97316]"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#14243B] text-lg font-bold text-white">
              {citizenUser?.fullName ? citizenUser.fullName.charAt(0) : "C"}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-[#172033]">
                {citizenUser?.fullName || "Citizen User"}
              </h3>
              <span className="rounded-md bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold">
                {isVolunteerApproved ? "Promoted Official Volunteer ✓" : "Citizen Verified ✓"}
              </span>
            </div>
            <p className="text-xs text-[#64748B]">{citizenUser?.email || "Google Account Connected"}</p>
          </div>
        </div>

        {/* Settings Form */}
        <form onSubmit={handleSave} className="mt-5 space-y-4 text-xs">
          <div>
            <label className="block font-bold text-[#172033] mb-1">
              Primary Emergency Contact Number
            </label>
            <div className="relative max-w-sm">
              <IconPhone className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs text-[#172033] focus:border-[#F97316] focus:outline-none"
              />
            </div>
            <span className="mt-1 block text-[11px] text-[#64748B]">
              Responders will dial this number when dispatching relief boats or ambulances.
            </span>
          </div>

          <div>
            <label className="block font-bold text-[#172033] mb-1">
              Default Disaster District Monitoring
            </label>
            <div className="relative max-w-sm">
              <IconMapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <select
                value={currentDistrict}
                onChange={(e) => onDistrictChange(e.target.value)}
                className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs text-[#172033] focus:border-[#F97316] focus:outline-none"
              >
                <option value="Ratnapura (Coordination Hub)">Ratnapura (Coordination Hub)</option>
                <option value="Colombo (National HQ)">Colombo (National HQ)</option>
                <option value="Kalutara (Lowland Basin)">Kalutara (Lowland Basin)</option>
                <option value="Kegalle (Landslide Zone)">Kegalle (Landslide Zone)</option>
                <option value="Kandy (Central Highlands)">Kandy (Central Highlands)</option>
                <option value="Galle (Southern Coast)">Galle (Southern Coast)</option>
                <option value="Matara (Nilwala Basin)">Matara (Nilwala Basin)</option>
                <option value="Gampaha (Kelani Basin)">Gampaha (Kelani Basin)</option>
              </select>
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={notifySms}
                onChange={(e) => setNotifySms(e.target.checked)}
                className="h-4 w-4 rounded text-[#F97316] focus:ring-[#F97316]"
              />
              <div>
                <span className="font-bold text-[#172033] block">SMS Flash Alerts</span>
                <span className="text-[11px] text-[#64748B]">Receive level 3 evacuation warnings via SMS</span>
              </div>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyBrowser}
                onChange={(e) => setNotifyBrowser(e.target.checked)}
                className="h-4 w-4 rounded text-[#F97316] focus:ring-[#F97316]"
              />
              <div>
                <span className="font-bold text-[#172033] block">Real-Time In-Browser Radar Push</span>
                <span className="text-[11px] text-[#64748B]">Immediate sound notifications when rainfall exceeds 100mm</span>
              </div>
            </label>
          </div>

          <div className="pt-3 flex items-center gap-3">
            <button
              type="submit"
              className="rounded-xl bg-[#14243B] hover:bg-slate-800 px-5 py-2 text-xs font-bold text-white transition shadow-xs"
            >
              Save Preferences
            </button>
            {saved && (
              <span className="flex items-center gap-1 text-xs font-bold text-emerald-700">
                <IconCheckCircle2 className="h-4 w-4" />
                <span>Preferences Saved!</span>
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

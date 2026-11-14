"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";

export interface EmergencyContact {
  number: string;
  name: string;
  sinhalaName: string;
  category: "Medical" | "Police" | "Disaster" | "Fire" | "Humanitarian";
  categoryLabel: string;
  description: string;
  badge: string;
  badgeStyle: string;
  accentColor: string;
  logo: React.ReactNode;
}

const EMERGENCY_NUMBERS: EmergencyContact[] = [
  {
    number: "1990",
    name: "Suwa Seriya Pre-Hospital Ambulance",
    sinhalaName: "සුවසැරිය ගිලන්රථ හා හදිසි ප්‍රතිකාර සේවය",
    category: "Medical",
    categoryLabel: "Medical Emergencies & Trauma Care",
    description:
      "Free nationwide ambulance service staffed with certified EMTs, high-tech defibrillators, oxygen therapy, and real-time hospital triage telemetry.",
    badge: "Free 24/7 Islandwide",
    badgeStyle: "bg-emerald-50 text-emerald-700 border-emerald-200",
    accentColor: "#047857",
    logo: (
      <svg viewBox="0 0 52 52" className="h-full w-full" fill="none" aria-label="1990 Suwa Seriya Emblem">
        <rect width="52" height="52" rx="14" fill="#ecfdf5" stroke="#a7f3d0" strokeWidth="1.2" />
        <circle cx="26" cy="26" r="19" fill="#047857" />
        <rect x="23.5" y="12" width="5" height="28" rx="2" fill="#ffffff" />
        <rect x="12" y="23.5" width="28" height="5" rx="2" fill="#ffffff" />
        <rect x="14.5" y="15" width="5" height="22" rx="2" transform="rotate(45 26 26)" fill="#ffffff" />
        <rect x="14.5" y="15" width="5" height="22" rx="2" transform="rotate(-45 26 26)" fill="#ffffff" />
        <circle cx="26" cy="26" r="6" fill="#047857" />
        <path d="M26 18v16M23.5 20c1.5-1.5 3.5-1.5 5 0s0 3.5-2.5 4.5 1.5 3.5 2.5 4.5" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    number: "119",
    name: "Sri Lanka Police Emergency Call Centre",
    sinhalaName: "ශ්‍රී ලංකා පොලිස් හදිසි මෙහෙයුම් මධ්‍යස්ථානය",
    category: "Police",
    categoryLabel: "Police Dispatch & Tactical Flood Rescue",
    description:
      "Immediate emergency police dispatch, search and rescue coordination with Tri-Forces, roadblock management, and public safety cordons in disaster zones.",
    badge: "Toll-Free 24/7",
    badgeStyle: "bg-blue-50 text-blue-700 border-blue-200",
    accentColor: "#1e3a8a",
    logo: (
      <svg viewBox="0 0 52 52" className="h-full w-full" fill="none" aria-label="Sri Lanka Police Emblem">
        <rect width="52" height="52" rx="14" fill="#eff6ff" stroke="#bfdbfe" strokeWidth="1.2" />
        <path d="M26 9L41 14.5V26C41 35.5 34.5 42 26 45C17.5 42 11 35.5 11 26V14.5L26 9Z" fill="#1e3a8a" stroke="#d97706" strokeWidth="1.8" />
        <polygon points="26,15.5 27.5,19.5 31.5,19.5 28.2,22 29.5,26 26,23.5 22.5,26 23.8,22 20.5,19.5 24.5,19.5" fill="#fbbf24" />
        <path d="M20 28.5h12M26 26v9M18 33h4M30 33h4" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M20 28.5l-2 4.5M32 28.5l2 4.5" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    number: "117",
    name: "Disaster Management Centre (DMC)",
    sinhalaName: "ජාතික ආපදා කළමනාකරණ මධ්‍යස්ථානය",
    category: "Disaster",
    categoryLabel: "National Early Warning & Radar",
    description:
      "Central command center for nationwide flood gauge alarms, tsunami evacuation sirens, cyclone trajectory bulletins, and regional relief logistics coordination.",
    badge: "Official DMC Hotline",
    badgeStyle: "bg-rose-50 text-rose-700 border-rose-200",
    accentColor: "#881337",
    logo: (
      <svg viewBox="0 0 52 52" className="h-full w-full" fill="none" aria-label="Disaster Management Centre Emblem">
        <rect width="52" height="52" rx="14" fill="#fff1f2" stroke="#fecdd3" strokeWidth="1.2" />
        <path d="M26 9L41 15V26.5C41 35.5 34.5 42 26 45C17.5 42 11 35.5 11 26.5V15L26 9Z" fill="#881337" stroke="#fbbf24" strokeWidth="1.8" />
        <circle cx="26" cy="27" r="11" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="3 2" fill="none" />
        <circle cx="26" cy="27" r="7" stroke="#ffffff" strokeWidth="1.5" fill="none" />
        <circle cx="26" cy="27" r="3" fill="#f43f5e" />
        <path d="M26 18.5v8.5l5.5 4" stroke="#fbbf24" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    number: "110",
    name: "Fire & Rescue Service Department",
    sinhalaName: "ගිනි නිවන හා හදිසි මුදාගැනීමේ සේවය",
    category: "Fire",
    categoryLabel: "Fire Extinction & Rescue",
    description:
      "Municipal fire brigades, swift-water flood rescue boat deployment, collapsed structure extrication, and industrial chemical hazard mitigation teams.",
    badge: "24/7 Urban Rescue",
    badgeStyle: "bg-amber-50 text-amber-800 border-amber-200",
    accentColor: "#dc2626",
    logo: (
      <svg viewBox="0 0 52 52" className="h-full w-full" fill="none" aria-label="Fire & Rescue Emblem">
        <rect width="52" height="52" rx="14" fill="#fef2f2" stroke="#fecaca" strokeWidth="1.2" />
        <path d="M22 10h8l2.5 6.5 6.5-2 3 5.5-4.5 5 5 3.5-2 7-6.5-1.5-1.5 6.5h-8l-1.5-6.5-6.5 1.5-2-7 5-3.5-4.5-5 3-5.5 6.5 2L22 10Z" fill="#dc2626" stroke="#b91c1c" strokeWidth="1.2" />
        <circle cx="26" cy="26" r="10" fill="#ffffff" />
        <path d="M26 18.5c2.5 2.5 3.5 5 1.5 7.5 2.5-1.5 3.5-3.5 2.5-6 3.5 3.5 3.5 8.5 0 11-3.5 2.5-7 0-7-3.5 0-3.5 2.5-6 3-9Z" fill="#ea580c" />
        <circle cx="26" cy="28.5" r="2.5" fill="#fbbf24" />
      </svg>
    ),
  },
  {
    number: "1989",
    name: "Sri Lanka Red Cross Society (SLRCS)",
    sinhalaName: "ශ්‍රී ලංකා රතු කුරුස සමාජය",
    category: "Humanitarian",
    categoryLabel: "Humanitarian Relief & First Aid",
    description:
      "International humanitarian first response, emergency medical clinics, potable drinking water tanker distribution, and family reunification in displaced shelters.",
    badge: "Humanitarian Relief",
    badgeStyle: "bg-red-50 text-red-700 border-red-200",
    accentColor: "#b91c1c",
    logo: (
      <svg viewBox="0 0 52 52" className="h-full w-full" fill="none" aria-label="Sri Lanka Red Cross Society Emblem">
        <rect width="52" height="52" rx="14" fill="#fef2f2" stroke="#fecaca" strokeWidth="1.2" />
        <circle cx="26" cy="26" r="18" fill="#ffffff" stroke="#dc2626" strokeWidth="2.5" />
        <rect x="22.5" y="14" width="7" height="24" rx="1.5" fill="#dc2626" />
        <rect x="14" y="22.5" width="24" height="7" rx="1.5" fill="#dc2626" />
      </svg>
    ),
  },
  {
    number: "011 258 8946",
    name: "NBRO Landslide Early Warning Unit",
    sinhalaName: "ජාතික ගොඩනැගිලි පර්යේෂණ සංවිධානය (NBRO)",
    category: "Disaster",
    categoryLabel: "Geotechnical Science & Slope Hazards",
    description:
      "Specialized geotechnical desk issuing color-coded landslide advisories (Level 1 Yellow Watch to Level 3 Red Evacuation), slope crack telemetry, and rockfall risk audits.",
    badge: "Geotechnical Science",
    badgeStyle: "bg-teal-50 text-teal-700 border-teal-200",
    accentColor: "#0f766e",
    logo: (
      <svg viewBox="0 0 52 52" className="h-full w-full" fill="none" aria-label="NBRO Landslide Safety Emblem">
        <rect width="52" height="52" rx="14" fill="#f0fdfa" stroke="#99f6e4" strokeWidth="1.2" />
        <circle cx="26" cy="26" r="19" fill="#0f766e" />
        <path d="M13 36L23 20L31 30L36 23L41 36H13Z" fill="#2dd4bf" />
        <circle cx="23" cy="19" r="3" fill="#fde047" />
        <path d="M23 15.5V13M20 17l-2.5-2.5M26 17l2.5-2.5" stroke="#fde047" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M15 33h22" stroke="#042f2e" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
];

interface SecondaryHelpline {
  name: string;
  sinhalaName: string;
  number: string;
  category: string;
  purpose: string;
  accentColor: string;
  badgeStyle: string;
  icon: React.ReactNode;
}

const SECONDARY_HELPLINES: SecondaryHelpline[] = [
  {
    name: "Sri Lanka Coast Guard Maritime Rescue",
    sinhalaName: "ශ්‍රී ලංකා වෙරළාරක්ෂක බළකාය (මුහුදු ගලවාගැනීම්)",
    number: "011 244 5368",
    category: "Marine & Off-Shore Distress",
    purpose: "Offshore fishermen distress, naval SAR sorties, marine oil spills & capsized vessel towage.",
    accentColor: "#0284c7",
    badgeStyle: "bg-sky-50 text-sky-700 border-sky-200",
    icon: (
      <svg viewBox="0 0 40 40" className="h-full w-full" fill="none" aria-label="Coast Guard Icon">
        <rect width="40" height="40" rx="10" fill="#f0f9ff" />
        <circle cx="20" cy="20" r="13" stroke="#0284c7" strokeWidth="2.5" />
        <circle cx="20" cy="20" r="6" fill="#0284c7" />
        <path d="M20 7v4M20 29v4M7 20h4M29 20h4" stroke="#0284c7" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: "Department of Meteorology (Severe Weather)",
    sinhalaName: "කාලගුණ විද්‍යා දෙපාර්තමේන්තුව (අධික වැසි හා සුළිසුළං)",
    number: "011 269 4104",
    category: "Cyclone & Severe Weather Desk",
    purpose: "24/7 Doppler radar bulletins, severe thunderstorm warnings, and deep atmospheric depression tracks.",
    accentColor: "#2563eb",
    badgeStyle: "bg-blue-50 text-blue-700 border-blue-200",
    icon: (
      <svg viewBox="0 0 40 40" className="h-full w-full" fill="none" aria-label="Meteorology Icon">
        <rect width="40" height="40" rx="10" fill="#eff6ff" />
        <path d="M14 24a7 7 0 1 1 12.5-4.5 4.5 4.5 0 0 1 2.5 8H14Z" fill="#3b82f6" />
        <path d="M16 26l-2 5M21 26l-2 5M26 26l-2 5" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: "Irrigation Department Flood Telemetry",
    sinhalaName: "වාරිමාර්ග දෙපාර්තමේන්තු ගංවතුර පාලන ඒකකය",
    number: "011 258 4984",
    category: "River Basin Monitoring Desk",
    purpose: "Real-time automated river stage gauges, reservoir sluice gate spilling alerts & catchment telemetry.",
    accentColor: "#0891b2",
    badgeStyle: "bg-cyan-50 text-cyan-700 border-cyan-200",
    icon: (
      <svg viewBox="0 0 40 40" className="h-full w-full" fill="none" aria-label="Irrigation Icon">
        <rect width="40" height="40" rx="10" fill="#ecfeff" />
        <path d="M9 19c3-2 6-2 9 0s6 2 9 0 6-2 9 0" stroke="#0891b2" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M9 25c3-2 6-2 9 0s6 2 9 0 6-2 9 0" stroke="#06b6d4" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="20" cy="12" r="3.5" fill="#0891b2" />
      </svg>
    ),
  },
  {
    name: "Ceylon Electricity Board (CEB) Emergency",
    sinhalaName: "ලංකා විදුලිබල මණ්ඩලය (විදුලි ආපදා සහ විසන්ධිවීම්)",
    number: "1987",
    category: "High-Voltage Hazards & Grid Safety",
    purpose: "Fallen power lines, high-voltage transformer fires, and emergency sector power cutoffs in flooded zones.",
    accentColor: "#d97706",
    badgeStyle: "bg-amber-50 text-amber-800 border-amber-200",
    icon: (
      <svg viewBox="0 0 40 40" className="h-full w-full" fill="none" aria-label="CEB Icon">
        <rect width="40" height="40" rx="10" fill="#fffbeb" />
        <path d="M22 7L12 20h8l-2 12 11-14h-8l3-11Z" fill="#d97706" />
      </svg>
    ),
  },
  {
    name: "National Water Supply & Drainage Board",
    sinhalaName: "ජාතික ජලසම්පාදන හා ජලාපවහන මණ්ඩලය",
    number: "1939",
    category: "Safe Drinking Water Supply",
    purpose: "Emergency drinking water bowser distribution to evacuation centers and flood mainline repairs.",
    accentColor: "#4f46e5",
    badgeStyle: "bg-indigo-50 text-indigo-700 border-indigo-200",
    icon: (
      <svg viewBox="0 0 40 40" className="h-full w-full" fill="none" aria-label="Water Board Icon">
        <rect width="40" height="40" rx="10" fill="#eef2ff" />
        <path d="M20 8c-4 5.5-8 10.5-8 15a8 8 0 0 0 16 0c0-4.5-4-9.5-8-15Z" fill="#4f46e5" />
        <circle cx="17.5" cy="23.5" r="1.5" fill="#ffffff" opacity="0.8" />
      </svg>
    ),
  },
  {
    name: "Ministry of Health Disaster Management Cell",
    sinhalaName: "සෞඛ්‍ය අමාත්‍යාංශ හදිසි ආපදා මෙහෙයුම් අංශය",
    number: "011 267 8598",
    category: "Hospital Surge & Epidemic Control",
    purpose: "Hospital emergency surge capacity, anti-venom supply distribution & waterborne disease surveillance.",
    accentColor: "#e11d48",
    badgeStyle: "bg-rose-50 text-rose-700 border-rose-200",
    icon: (
      <svg viewBox="0 0 40 40" className="h-full w-full" fill="none" aria-label="Health Icon">
        <rect width="40" height="40" rx="10" fill="#fff1f2" />
        <rect x="17" y="10" width="6" height="20" rx="2" fill="#e11d48" />
        <rect x="10" y="17" width="20" height="6" rx="2" fill="#e11d48" />
      </svg>
    ),
  },
];

export default function ContactDirectory() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [copiedNumber, setCopiedNumber] = useState<string | null>(null);

  const handleCopy = (num: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(num.replace(/\s+/g, ""));
      setCopiedNumber(num);
      setTimeout(() => setCopiedNumber(null), 2500);
    }
  };

  const filteredPrimary = useMemo(() => {
    return EMERGENCY_NUMBERS.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        q === "" ||
        item.name.toLowerCase().includes(q) ||
        item.sinhalaName.toLowerCase().includes(q) ||
        item.number.includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  const filteredSecondary = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return SECONDARY_HELPLINES;
    return SECONDARY_HELPLINES.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.sinhalaName.toLowerCase().includes(q) ||
        item.number.includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.purpose.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  return (
    <>
      {/* ── HERO HEADER WITH PERFECT TWO-SIDED ALIGNMENT ── */}
      <section className="pt-8 pb-3">
        <div className="mx-auto max-w-7xl px-6 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            {/* Left: Clean Title and Sinhala Subtitle */}
            <div className="max-w-2xl">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
                Sri Lanka Emergency Hotlines &amp; First Responders
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-500 font-medium leading-relaxed">
                Contact directly in life-saving and emergency situations. Available free 24 hours.
              </p>
            </div>

            {/* Right: The 3 Badges Shifted to the Right */}
            <div className="flex flex-wrap items-center gap-2 lg:justify-end shrink-0">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200/90 shadow-2xs text-xs font-semibold text-slate-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Toll-Free Across All Networks</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200/90 shadow-2xs text-xs font-semibold text-slate-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                <span>24/7 Islandwide Active</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200/90 shadow-2xs text-xs font-semibold text-slate-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                <span>Tri-Lingual Dispatchers</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── UNIFIED CONTENT WRAPPER ── */}
      <div className="mx-auto max-w-7xl px-6 sm:px-8 py-5 flex flex-col gap-6">

        {/* ── FAST EMERGENCY SEARCH & CATEGORY FILTER TOOLBAR ── */}
        <section>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              {/* Search Box */}
              <div className="relative flex-1">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
                  🔍
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Quick search hotlines (e.g. 119, Ambulance, Police, Fire, Flood, Coast Guard)..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#ff8c42] focus:bg-white focus:outline-hidden transition"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
                    title="Clear search"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Status Indicator */}
              <span className="text-xs text-slate-400 font-semibold shrink-0 sm:pr-1">
                Showing <strong className="text-slate-700">{filteredPrimary.length}</strong> core agencies
              </span>
            </div>

            {/* Category Chips */}
            <div className="pt-2.5 border-t border-slate-100 flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                Filter:
              </span>
              {[
                { id: "All", label: "All Helplines" },
                { id: "Medical", label: "🚑 Medical (1990)" },
                { id: "Police", label: "🚨 Police (119)" },
                { id: "Disaster", label: "🌊 Disaster & Warning (117)" },
                { id: "Fire", label: "🚒 Fire & Rescue (110)" },
                { id: "Humanitarian", label: "🏥 Red Cross (1989)" },
              ].map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${active
                      ? "text-white shadow-2xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    style={{ backgroundColor: active ? "#ff8c42" : undefined }}
                  >
                    {cat.label}
                  </button>
                );
              })}

              {(searchQuery || selectedCategory !== "All") && (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("All");
                  }}
                  className="ml-auto text-xs text-[#ff8c42] hover:underline font-bold cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ── PRIMARY EMERGENCY DIRECTORY (6 CARDS WITH PROFESSIONAL EMBLEMS) ── */}
        <section>
          {filteredPrimary.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-4xl">🔎</span>
              <h3 className="text-base font-bold text-slate-800 mt-2">No Matching Helplines Found</h3>
              <p className="text-xs text-slate-500 mt-1">Try adjusting your keyword or reset filters.</p>
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("All");
                }}
                className="mt-3.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer"
                style={{ backgroundColor: "#ff8c42" }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredPrimary.map((item) => (
                <div
                  key={item.number}
                  className="group relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-300 flex flex-col justify-between overflow-hidden"
                >
                  <div>
                    {/* Top Bar: Official Vector Logo & Status Badge */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="h-13 w-13 shrink-0 rounded-2xl overflow-hidden shadow-2xs group-hover:scale-105 transition-transform duration-300">
                        {item.logo}
                      </div>

                      <span className={`rounded-lg px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider border ${item.badgeStyle}`}>
                        {item.badge}
                      </span>
                    </div>

                    {/* Body: Organization Names & Mission Statement */}
                    <div className="mt-4">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {item.categoryLabel}
                      </span>
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-rose-600 transition-colors leading-snug mt-0.5">
                        {item.name}
                      </h3>
                      <p className="text-xs font-semibold text-slate-500 mt-0.5 line-clamp-1">
                        {item.sinhalaName}
                      </p>
                      <p className="mt-2.5 text-xs text-slate-600 leading-relaxed font-normal">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  {/* Bottom: Big Dial Number, Call Action & Copy Tooltip */}
                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Emergency Dial
                      </span>
                      <span className="text-2xl font-black text-slate-900 tracking-tight tabular-nums">
                        {item.number}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleCopy(item.number)}
                        className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-600 transition cursor-pointer"
                        title="Copy phone number to clipboard"
                      >
                        {copiedNumber === item.number ? "Copied! ✓" : "📋 Copy"}
                      </button>

                      <a
                        href={`tel:${item.number.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:opacity-95 cursor-pointer"
                        style={{ backgroundColor: item.accentColor }}
                        title={`Call ${item.name} directly`}
                      >
                        <span>📞</span>
                        <span>Call</span>
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ── SECONDARY SPECIALIZED CRISIS NUMBERS (MODIFIED 2-COLUMN WITH FULL TITLES & VECTOR ICONS) ── */}
        <section>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="h-2 w-2 rounded-full bg-[#ff8c42]"></span>
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                    Specialized Technical &amp; Utility Disaster Desks
                  </h3>
                </div>
                <p className="text-xs text-slate-500">
                  විශේෂිත සමුද්‍රීය, කාලගුණ, වාරිමාර්ග, විදුලි බල සහ සෞඛ්‍ය හදිසි ආපදා අංශ.
                </p>
              </div>
              <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-lg shrink-0">
                {filteredSecondary.length} Dedicated Desks
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {filteredSecondary.map((line) => (
                <div
                  key={line.number}
                  className="group p-4 sm:p-5 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-white hover:border-slate-300 hover:shadow-xs transition-all flex flex-col justify-between gap-3.5"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="h-11 w-11 shrink-0 rounded-xl overflow-hidden shadow-2xs border border-slate-200/70 p-1.5 bg-white group-hover:scale-105 transition-transform">
                      {line.icon}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md border ${line.badgeStyle}`}>
                          {line.category}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-slate-900 leading-snug">
                        {line.name}
                      </h4>

                      <p className="text-xs font-semibold text-slate-500 mt-0.5">
                        {line.sinhalaName}
                      </p>

                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed font-normal">
                        {line.purpose}
                      </p>
                    </div>
                  </div>

                  {/* Bottom Action Bar */}
                  <div className="pt-3 border-t border-slate-200/70 flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Hotline:</span>
                      <span className="text-sm sm:text-base font-black text-slate-900 tabular-nums">
                        {line.number}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleCopy(line.number)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-600 transition cursor-pointer"
                        title="Copy phone number"
                      >
                        {copiedNumber === line.number ? "Copied! ✓" : "📋 Copy"}
                      </button>

                      <a
                        href={`tel:${line.number.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold text-white shadow-2xs hover:opacity-95 transition cursor-pointer"
                        style={{ backgroundColor: line.accentColor }}
                        title={`Call ${line.name}`}
                      >
                        <span>📞 Call</span>
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── NON-VERBAL SOS / CANNOT GET THROUGH ON PHONE BANNER ── */}
        <section>
          <div className="rounded-2xl border border-rose-200 bg-gradient-to-r from-rose-50 via-white to-amber-50 p-6 sm:p-7 flex flex-col md:flex-row items-center justify-between gap-5 shadow-xs">
            <div>
              <span className="rounded-full bg-rose-600 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                Network Congestion Alternate
              </span>
              <h3 className="mt-1.5 text-lg sm:text-xl font-extrabold text-slate-900">
                Phone Lines Busy or No Cellular Voice Signal?
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 max-w-2xl">
                දුරකථන ජාල තදබදයක් ඇත්නම්, ඔබ සිටින GPS පිහිටීම සහ ඡායාරූප සහිතව ඩිජිටල් හදිසි සහන ඉල්ලීමක් (Digital SOS Dispatch) ක්ෂණිකව පද්ධතියට ඇතුළත් කරන්න.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Link
                href="/inquiries"
                className="rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:opacity-95 cursor-pointer"
                style={{ backgroundColor: "#ff8c42" }}
              >
                🚨 Submit Digital SOS ↗
              </Link>
              <a
                href="tel:117"
                className="rounded-xl px-4 py-2.5 text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition"
              >
                📞 DMC Line: 117
              </a>
            </div>
          </div>
        </section>

        {/* ── CITIZEN GUIDELINES IN FLOOD & DISASTER ZONES ── */}
        <section>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-6 sm:p-7 shadow-2xs">
            <div className="flex items-start gap-3.5">
              <span className="text-2xl shrink-0">⚠️</span>
              <div>
                <h4 className="text-sm sm:text-base font-bold text-amber-950">
                  Emergency Calling Protocol in Disaster Zones (හදිසි ඇමතුමකදී වැදගත් උපදෙස්)
                </h4>
                <ul className="mt-3 grid gap-2 sm:grid-cols-3 text-xs text-amber-900 leading-relaxed font-medium">
                  <li className="bg-white/80 p-3 rounded-xl border border-amber-200/80">
                    <strong className="block text-amber-950 font-bold mb-1">📍 Exact Location First:</strong>
                    State your District, Divisional Secretariat, nearest landmark, and Grama Niladhari division immediately.
                  </li>
                  <li className="bg-white/80 p-3 rounded-xl border border-amber-200/80">
                    <strong className="block text-amber-950 font-bold mb-1">🩺 Critical Triage Details:</strong>
                    Inform 1990 if there are injured citizens, pregnant mothers, infants, or elderly persons trapped.
                  </li>
                  <li className="bg-white/80 p-3 rounded-xl border border-amber-200/80">
                    <strong className="block text-amber-950 font-bold mb-1">🔋 Conserve Mobile Power:</strong>
                    Keep emergency calls brief. Keep your phone dry in a waterproof plastic pouch and preserve battery.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

      </div>
    </>
  );
}

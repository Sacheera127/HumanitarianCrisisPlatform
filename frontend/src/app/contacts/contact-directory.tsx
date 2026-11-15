"use client";

import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";

export interface EmergencyContact {
  number: string;
  name: string;
  category: "Medical" | "Police" | "Disaster" | "Fire" | "Humanitarian";
  categoryLabel: string;
  description: string;
  badge: string;
  badgeStyle: string;
  accentColor: string;
  logo: string | React.ReactNode;
}

const EMERGENCY_NUMBERS: EmergencyContact[] = [
  {
    number: "1990",
    name: "Suwa Seriya Pre-Hospital Ambulance",
    category: "Medical",
    categoryLabel: "Medical Emergencies & Trauma Care",
    description:
      "Free nationwide ambulance service staffed with certified EMTs, high-tech defibrillators, oxygen therapy, and real-time hospital triage telemetry.",
    badge: "Free 24/7 Islandwide",
    badgeStyle: "bg-emerald-50 text-emerald-700 border-emerald-200",
    accentColor: "#047857",
    logo: "/images/partners/suwa-seriya-badge.jpg",
  },
  {
    number: "119",
    name: "Sri Lanka Police Emergency Call Centre",
    category: "Police",
    categoryLabel: "Police Dispatch & Tactical Flood Rescue",
    description:
      "Immediate emergency police dispatch, search and rescue coordination with Tri-Forces, roadblock management, and public safety cordons in disaster zones.",
    badge: "Toll-Free 24/7",
    badgeStyle: "bg-blue-50 text-blue-700 border-blue-200",
    accentColor: "#1e3a8a",
    logo: "/images/partners/police-119.png",
  },
  {
    number: "117",
    name: "Disaster Management Centre (DMC)",
    category: "Disaster",
    categoryLabel: "National Early Warning & Radar",
    description:
      "Central command center for nationwide flood gauge alarms, tsunami evacuation sirens, cyclone trajectory bulletins, and regional relief logistics coordination.",
    badge: "Official DMC Hotline",
    badgeStyle: "bg-rose-50 text-rose-700 border-rose-200",
    accentColor: "#881337",
    logo: "/images/sl-dms-logo.jpg",
  },
  {
    number: "110",
    name: "Fire & Rescue Service Department",
    category: "Fire",
    categoryLabel: "Fire Extinction & Rescue",
    description:
      "Municipal fire brigades, swift-water flood rescue boat deployment, collapsed structure extrication, and industrial chemical hazard mitigation teams.",
    badge: "24/7 Urban Rescue",
    badgeStyle: "bg-amber-50 text-amber-800 border-amber-200",
    accentColor: "#dc2626",
    logo: "/images/sl-fire-110.jpg",
  },
  {
    number: "1989",
    name: "Sri Lanka Red Cross Society (SLRCS)",
    category: "Humanitarian",
    categoryLabel: "Humanitarian Relief & First Aid",
    description:
      "International humanitarian first response, emergency medical clinics, potable drinking water tanker distribution, and family reunification in displaced shelters.",
    badge: "Humanitarian Relief",
    badgeStyle: "bg-red-50 text-red-700 border-red-200",
    accentColor: "#b91c1c",
    logo: "/images/partners/red-cross.png",
  },
  {
    number: "011 258 8946",
    name: "NBRO Landslide Early Warning Unit",
    category: "Disaster",
    categoryLabel: "Geotechnical Science & Slope Hazards",
    description:
      "Specialized geotechnical desk issuing color-coded landslide advisories (Level 1 Yellow Watch to Level 3 Red Evacuation), slope crack telemetry, and rockfall risk audits.",
    badge: "Geotechnical Science",
    badgeStyle: "bg-teal-50 text-teal-700 border-teal-200",
    accentColor: "#0f766e",
    logo: "/images/partners/nbro.png",
  },
];

interface SecondaryHelpline {
  name: string;
  number: string;
  category: string;
  purpose: string;
  accentColor: string;
  badgeStyle: string;
  icon: string | React.ReactNode;
}

const SECONDARY_HELPLINES: SecondaryHelpline[] = [
  {
    name: "Sri Lanka Coast Guard Maritime Rescue",
    number: "011 244 5368",
    category: "Marine & Off-Shore Distress",
    purpose: "Offshore fishermen distress, naval SAR sorties, marine oil spills & capsized vessel towage.",
    accentColor: "#0284c7",
    badgeStyle: "bg-sky-50 text-sky-700 border-sky-200",
    icon: "/images/partners/navy-crest.png",
  },
  {
    name: "Department of Meteorology (Severe Weather)",
    number: "011 269 4104",
    category: "Cyclone & Severe Weather Desk",
    purpose: "24/7 Doppler radar bulletins, severe thunderstorm warnings, and deep atmospheric depression tracks.",
    accentColor: "#2563eb",
    badgeStyle: "bg-blue-50 text-blue-700 border-blue-200",
    icon: "/images/partners/met-dept.png",
  },
  {
    name: "Irrigation Department Flood Telemetry",
    number: "011 258 4984",
    category: "River Basin Monitoring Desk",
    purpose: "Real-time automated river stage gauges, reservoir sluice gate spilling alerts & catchment telemetry.",
    accentColor: "#0891b2",
    badgeStyle: "bg-cyan-50 text-cyan-700 border-cyan-200",
    icon: "/images/partners/irrigation.png",
  },
  {
    name: "Ceylon Electricity Board (CEB) Emergency",
    number: "1987",
    category: "High-Voltage Hazards & Grid Safety",
    purpose: "Fallen power lines, high-voltage transformer fires, and emergency sector power cutoffs in flooded zones.",
    accentColor: "#d97706",
    badgeStyle: "bg-amber-50 text-amber-800 border-amber-200",
    icon: "/images/partners/ceb.png",
  },
  {
    name: "National Water Supply & Drainage Board",
    number: "1939",
    category: "Safe Drinking Water Supply",
    purpose: "Emergency drinking water bowser distribution to evacuation centers and flood mainline repairs.",
    accentColor: "#4f46e5",
    badgeStyle: "bg-indigo-50 text-indigo-700 border-indigo-200",
    icon: "/images/partners/water-board.png",
  },
  {
    name: "Ministry of Health Disaster Management Cell",
    number: "011 267 8598",
    category: "Hospital Surge & Epidemic Control",
    purpose: "Hospital emergency surge capacity, anti-venom supply distribution & waterborne disease surveillance.",
    accentColor: "#e11d48",
    badgeStyle: "bg-rose-50 text-rose-700 border-rose-200",
    icon: "/images/partners/health-ministry.svg",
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
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs flex flex-col gap-3.5">
            {/* Top Row: Executive Search Input + Live Counter Badge */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              {/* Search Box */}
              <div className="relative flex-1">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                  </svg>
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search emergency agencies, hotlines (e.g. 119, 1990, 117), or services..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pl-10 pr-9 text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#ff8c42] focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#ff8c42]/20 transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                    title="Clear search"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>

              {/* Status Indicator Pill */}
              <div className="flex items-center justify-between sm:justify-start gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-slate-600 shrink-0 select-none">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span>
                    Showing <strong className="text-slate-900 font-bold">{filteredPrimary.length}</strong> of 6 Hotlines
                  </span>
                </div>
                {filteredPrimary.length < 6 && (
                  <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200/60 sm:hidden">
                    Filtered
                  </span>
                )}
              </div>
            </div>

            {/* Bottom Row: Category Chips with Clean Vector Icons */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1 select-none">
                  Filter:
                </span>
                {[
                  {
                    id: "All",
                    label: "All Helplines",
                    badge: "6",
                    icon: (
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
                      </svg>
                    ),
                  },
                  {
                    id: "Medical",
                    label: "Medical Care",
                    badge: "1990",
                    icon: (
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                      </svg>
                    ),
                  },
                  {
                    id: "Police",
                    label: "Police & Public Order",
                    badge: "119",
                    icon: (
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                      </svg>
                    ),
                  },
                  {
                    id: "Disaster",
                    label: "Disaster & Warning",
                    badge: "117",
                    icon: (
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                      </svg>
                    ),
                  },
                  {
                    id: "Fire",
                    label: "Fire & Rescue",
                    badge: "110",
                    icon: (
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.048 8.287 8.287 0 009 9.6a8.983 8.983 0 013.361-6.867 8.21 8.21 0 003 2.48z" />
                      </svg>
                    ),
                  },
                  {
                    id: "Humanitarian",
                    label: "Red Cross & Aid",
                    badge: "1989",
                    icon: (
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                      </svg>
                    ),
                  },
                ].map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? "bg-[#ff8c42] text-white shadow-2xs shadow-orange-500/20"
                          : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
                      }`}
                    >
                      <span className={active ? "text-white" : "text-slate-400"}>{cat.icon}</span>
                      <span>{cat.label}</span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md font-semibold ${
                          active
                            ? "bg-black/15 text-white"
                            : "bg-white text-slate-500 border border-slate-200/60"
                        }`}
                      >
                        {cat.badge}
                      </span>
                    </button>
                  );
                })}
              </div>

              {(searchQuery || selectedCategory !== "All") && (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("All");
                  }}
                  className="inline-flex items-center gap-1 text-xs text-[#ff8c42] hover:text-[#e07530] font-bold cursor-pointer transition sm:ml-auto"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                  </svg>
                  Reset Filters
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ── PRIMARY EMERGENCY DIRECTORY (6 CARDS WITH PROFESSIONAL EMBLEMS) ── */}
        <section>
          {filteredPrimary.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col items-center">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#ff8c42] mb-3">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
              </div>
              <h3 className="text-base font-bold text-slate-800">No Matching Helplines Found</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">Try adjusting your keyword or search for standard numbers like 119, 1990, 117, or 110.</p>
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("All");
                }}
                className="mt-4 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer hover:opacity-95 transition"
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
                    {/* Top Bar: Official Partner Logo & Status Badge */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="relative h-14 w-14 shrink-0 rounded-2xl overflow-hidden shadow-2xs border border-slate-200/80 p-2 bg-white flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                        {typeof item.logo === "string" ? (
                          <Image
                            src={item.logo}
                            alt={item.name}
                            width={52}
                            height={52}
                            className="h-full w-full object-contain"
                            unoptimized
                          />
                        ) : (
                          item.logo
                        )}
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
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition cursor-pointer"
                        title="Copy phone number to clipboard"
                      >
                        {copiedNumber === item.number ? (
                          <>
                            <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                            </svg>
                            <span className="text-emerald-700 font-extrabold">Copied</span>
                          </>
                        ) : (
                          <>
                            <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
                            </svg>
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      <a
                        href={`tel:${item.number.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:opacity-95 cursor-pointer"
                        style={{ backgroundColor: item.accentColor }}
                        title={`Call ${item.name} directly`}
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
                        </svg>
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
                  Specialized maritime, meteorological, irrigation, electrical grid, and health disaster desks.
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
                    <div className="relative h-11 w-11 shrink-0 rounded-xl overflow-hidden shadow-2xs border border-slate-200/70 p-1 bg-white flex items-center justify-center group-hover:scale-105 transition-transform">
                      {typeof line.icon === "string" ? (
                        <Image
                          src={line.icon}
                          alt={line.name}
                          width={40}
                          height={40}
                          className="h-full w-full object-contain"
                          unoptimized
                        />
                      ) : (
                        line.icon
                      )}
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
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-600 transition cursor-pointer"
                        title="Copy phone number"
                      >
                        {copiedNumber === line.number ? (
                          <>
                            <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                            </svg>
                            <span className="text-emerald-700 font-extrabold">Copied</span>
                          </>
                        ) : (
                          <>
                            <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
                            </svg>
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      <a
                        href={`tel:${line.number.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold text-white shadow-2xs hover:opacity-95 transition cursor-pointer"
                        style={{ backgroundColor: line.accentColor }}
                        title={`Call ${line.name}`}
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
                        </svg>
                        <span>Call</span>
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
                If phone lines are congested or unreachable, submit an instant digital SOS dispatch with your live GPS location and situation photos directly into the system.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Link
                href="/inquiries"
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:opacity-95 cursor-pointer"
                style={{ backgroundColor: "#ff8c42" }}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                </svg>
                <span>Submit Digital SOS</span>
                <span>↗</span>
              </Link>
              <a
                href="tel:117"
                className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition"
              >
                <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
                </svg>
                <span>DMC Line: 117</span>
              </a>
            </div>
          </div>
        </section>

        {/* ── CITIZEN GUIDELINES IN FLOOD & DISASTER ZONES ── */}
        <section>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-6 sm:p-7 shadow-2xs">
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-amber-100/90 text-amber-700 flex items-center justify-center shrink-0 border border-amber-200">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
              </div>
              <div>
                <h4 className="text-sm sm:text-base font-bold text-amber-950">
                  Emergency Calling Protocol in Disaster Zones
                </h4>
                <ul className="mt-3 grid gap-2 sm:grid-cols-3 text-xs text-amber-900 leading-relaxed font-medium">
                  <li className="bg-white/80 p-3 rounded-xl border border-amber-200/80">
                    <strong className="block text-amber-950 font-bold mb-1">Exact Location First:</strong>
                    State your District, Divisional Secretariat, nearest landmark, and Grama Niladhari division immediately.
                  </li>
                  <li className="bg-white/80 p-3 rounded-xl border border-amber-200/80">
                    <strong className="block text-amber-950 font-bold mb-1">Critical Triage Details:</strong>
                    Inform 1990 if there are injured citizens, pregnant mothers, infants, or elderly persons trapped.
                  </li>
                  <li className="bg-white/80 p-3 rounded-xl border border-amber-200/80">
                    <strong className="block text-amber-950 font-bold mb-1">Conserve Mobile Power:</strong>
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

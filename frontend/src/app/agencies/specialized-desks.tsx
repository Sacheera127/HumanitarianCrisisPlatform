"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";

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

export default function SpecializedDesks() {
  const [copiedNumber, setCopiedNumber] = useState<string | null>(null);

  const handleCopy = (num: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(num.replace(/\s+/g, ""));
      setCopiedNumber(num);
      setTimeout(() => setCopiedNumber(null), 2500);
    }
  };

  return (
    <div className="mt-14 space-y-6">
      {/* ── Specialized Technical & Utility Disaster Desks ── */}
      <section>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <span className="h-2 w-2 rounded-full bg-[#005288]"></span>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Specialized Technical &amp; Utility Disaster Desks
                </h3>
              </div>
              <p className="text-xs text-slate-500">
                Specialized maritime, meteorological, irrigation, electrical grid, and health disaster desks.
              </p>
            </div>
            <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-lg shrink-0">
              {SECONDARY_HELPLINES.length} Dedicated Desks
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {SECONDARY_HELPLINES.map((line) => (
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
                      type="button"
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

      {/* ── Non-Verbal SOS / Phone Lines Busy Banner ── */}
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
              style={{ backgroundColor: "#005288" }}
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

      {/* ── Emergency Calling Protocol in Disaster Zones ── */}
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
  );
}


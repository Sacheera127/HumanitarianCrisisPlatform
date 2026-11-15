"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";

interface PartnerAgency {
  id: string;
  name: string;
  sinhalaName: string;
  href: string;
  logo: React.ReactNode;
}

const PARTNER_AGENCIES: PartnerAgency[] = [
  {
    id: "suwa-seriya",
    name: "1990 Suwa Seriya Ambulance",
    sinhalaName: "සුවසැරිය ගිලන්රථ සේවය",
    href: "/agencies",
    logo: (
      <div className="flex items-center gap-3">
        <div className="relative h-10 w-12 sm:h-11 sm:w-13 shrink-0 flex items-center justify-center">
          <Image
            src="/images/partners/suwa-seriya.png"
            alt="1990 Suwa Seriya"
            width={52}
            height={38}
            className="h-9 sm:h-10 w-auto max-h-10 object-contain rounded-md shadow-2xs"
            unoptimized
          />
        </div>
        <div className="flex flex-col text-left whitespace-nowrap">
          <span className="text-xs sm:text-[13px] font-black text-emerald-700 tracking-wide leading-tight">1990</span>
          <span className="text-[10px] sm:text-[11px] font-extrabold text-slate-900 tracking-wider uppercase leading-tight mt-0.5">SUWA SERIYA</span>
        </div>
      </div>
    ),
  },
  {
    id: "police-119",
    name: "Sri Lanka Police (119)",
    sinhalaName: "ශ්‍රී ලංකා පොලීසිය",
    href: "/agencies",
    logo: (
      <div className="flex items-center gap-3">
        <div className="relative h-10 w-10 sm:h-11 sm:w-11 shrink-0 flex items-center justify-center">
          <Image
            src="/images/partners/police-119.png"
            alt="Sri Lanka Police 119"
            width={44}
            height={44}
            className="h-9 sm:h-10 w-auto max-h-10 max-w-10 object-contain"
            unoptimized
          />
        </div>
        <div className="flex flex-col text-left whitespace-nowrap">
          <span className="text-[11px] sm:text-xs font-black text-blue-950 tracking-wider uppercase leading-tight">SRI LANKA</span>
          <span className="text-xs sm:text-[13px] font-black text-blue-800 tracking-wide leading-tight mt-0.5">POLICE · 119</span>
        </div>
      </div>
    ),
  },
  {
    id: "nbro",
    name: "NBRO Landslide Safety",
    sinhalaName: "ජාතික ගොඩනැගිලි පර්යේෂණ සංවිධානය",
    href: "/agencies",
    logo: (
      <div className="flex items-center gap-3">
        <div className="relative h-10 w-10 sm:h-11 sm:w-11 shrink-0 flex items-center justify-center">
          <Image
            src="/images/partners/nbro.png"
            alt="NBRO Landslide Safety"
            width={44}
            height={44}
            className="h-9 sm:h-10 w-auto max-h-10 max-w-10 object-contain"
            unoptimized
          />
        </div>
        <div className="flex flex-col text-left whitespace-nowrap">
          <span className="text-xs sm:text-[13px] font-black text-teal-800 tracking-wider uppercase leading-tight">NBRO</span>
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-600 leading-tight mt-0.5">Landslide Safety</span>
        </div>
      </div>
    ),
  },
  {
    id: "met-dept",
    name: "Department of Meteorology",
    sinhalaName: "කාලගුණ විද්‍යා දෙපාර්තමේන්තුව",
    href: "/agencies",
    logo: (
      <div className="flex items-center gap-3">
        <div className="relative h-10 w-10 sm:h-11 sm:w-11 shrink-0 flex items-center justify-center">
          <Image
            src="/images/partners/met-dept.png"
            alt="Department of Meteorology"
            width={44}
            height={44}
            className="h-9 sm:h-10 w-auto max-h-10 max-w-10 object-contain"
            unoptimized
          />
        </div>
        <div className="flex flex-col text-left whitespace-nowrap">
          <span className="text-[11px] sm:text-xs font-black text-sky-700 tracking-wider uppercase leading-tight">METEOROLOGY</span>
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-600 leading-tight mt-0.5">Dept. Sri Lanka</span>
        </div>
      </div>
    ),
  },
  {
    id: "tri-forces",
    name: "Tri-Forces Disaster Relief",
    sinhalaName: "ත්‍රිවිධ හමුදා ආපදා සහන ඒකකය",
    href: "/agencies",
    logo: (
      <div className="flex items-center gap-3">
        <div className="relative h-10 w-12 sm:h-11 sm:w-13 shrink-0 flex items-center justify-center">
          <Image
            src="/images/partners/tri-forces.png"
            alt="Tri-Forces Disaster Relief"
            width={52}
            height={38}
            className="h-9 sm:h-10 w-auto max-h-10 object-contain rounded-md shadow-2xs"
            unoptimized
          />
        </div>
        <div className="flex flex-col text-left whitespace-nowrap">
          <span className="text-xs sm:text-[13px] font-black text-rose-950 tracking-wider uppercase leading-tight">TRI-FORCES</span>
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-600 leading-tight mt-0.5">Disaster Relief</span>
        </div>
      </div>
    ),
  },
  {
    id: "sarvodaya",
    name: "Sarvodaya Shramadana Movement",
    sinhalaName: "සර්වෝදය ආපදා සහන ජාලය",
    href: "/agencies",
    logo: (
      <div className="flex items-center gap-3">
        <div className="relative h-10 w-10 sm:h-11 sm:w-11 shrink-0 flex items-center justify-center">
          <Image
            src="/images/partners/sarvodaya-crest.png"
            alt="Sarvodaya Disaster Unit"
            width={44}
            height={44}
            className="h-9 sm:h-10 w-auto max-h-10 max-w-10 object-contain"
            unoptimized
          />
        </div>
        <div className="flex flex-col text-left whitespace-nowrap">
          <span className="text-xs sm:text-[13px] font-black text-amber-700 tracking-wider uppercase leading-tight">SARVODAYA</span>
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-600 leading-tight mt-0.5">Disaster Unit</span>
        </div>
      </div>
    ),
  },
  {
    id: "coast-guard",
    name: "Sri Lanka Coast Guard",
    sinhalaName: "ශ්‍රී ලංකා වෙරළාරක්ෂක බලකාය",
    href: "/agencies",
    logo: (
      <div className="flex items-center gap-3">
        <div className="relative h-10 w-10 sm:h-11 sm:w-11 shrink-0 flex items-center justify-center">
          <Image
            src="/images/partners/navy-crest.png"
            alt="Sri Lanka Coast Guard Navy"
            width={44}
            height={44}
            className="h-9 sm:h-10 w-auto max-h-10 max-w-10 object-contain"
            unoptimized
          />
        </div>
        <div className="flex flex-col text-left whitespace-nowrap">
          <span className="text-xs sm:text-[13px] font-black text-blue-900 tracking-wider uppercase leading-tight">COAST GUARD</span>
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-600 leading-tight mt-0.5">Sri Lanka Marine</span>
        </div>
      </div>
    ),
  },
  {
    id: "red-cross",
    name: "Sri Lanka Red Cross Society",
    sinhalaName: "ශ්‍රී ලංකා රතු කුරුස සමාජය",
    href: "/agencies",
    logo: (
      <div className="flex items-center gap-3">
        <div className="relative h-10 w-10 sm:h-11 sm:w-11 shrink-0 flex items-center justify-center">
          <Image
            src="/images/partners/red-cross.png"
            alt="Sri Lanka Red Cross Society"
            width={44}
            height={44}
            className="h-9 sm:h-10 w-auto max-h-10 max-w-10 object-contain"
            unoptimized
          />
        </div>
        <div className="flex flex-col text-left whitespace-nowrap">
          <span className="text-[11px] sm:text-xs font-black text-slate-900 tracking-wider uppercase leading-tight">SRI LANKA</span>
          <span className="text-xs sm:text-[13px] font-black text-red-600 tracking-wider uppercase leading-tight mt-0.5">RED CROSS</span>
        </div>
      </div>
    ),
  },
  {
    id: "wfp-un",
    name: "UN & WFP Sri Lanka",
    sinhalaName: "එක්සත් ජාතීන්ගේ ආපදා සහන ඒකකය",
    href: "/agencies",
    logo: (
      <div className="flex items-center gap-3">
        <div className="relative h-10 w-10 sm:h-11 sm:w-11 shrink-0 flex items-center justify-center">
          <Image
            src="/images/partners/wfp-emblem.png"
            alt="UN WFP Sri Lanka"
            width={44}
            height={44}
            className="h-9 sm:h-10 w-auto max-h-10 max-w-10 object-contain"
            unoptimized
          />
        </div>
        <div className="flex flex-col text-left whitespace-nowrap">
          <span className="text-xs sm:text-[13px] font-black text-blue-700 tracking-wider uppercase leading-tight">UN · WFP</span>
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-600 leading-tight mt-0.5">World Food Programme</span>
        </div>
      </div>
    ),
  },
  {
    id: "dmc",
    name: "Disaster Management Centre (DMC)",
    sinhalaName: "ආපදා කළමනාකරණ මධ්‍යස්ථානය",
    href: "/agencies",
    logo: (
      <div className="flex items-center gap-3">
        <div className="relative h-10 w-12 sm:h-11 sm:w-13 shrink-0 flex items-center justify-center">
          <Image
            src="/images/partners/dmc-117-clean.png"
            alt="Disaster Management Centre 117"
            width={52}
            height={38}
            className="h-9 sm:h-10 w-auto max-h-10 object-contain"
            unoptimized
          />
        </div>
        <div className="flex flex-col text-left whitespace-nowrap">
          <span className="text-xs sm:text-[13px] font-black text-rose-900 tracking-wider uppercase leading-tight">DMC · 117</span>
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-600 leading-tight mt-0.5">Disaster Management</span>
        </div>
      </div>
    ),
  },
];

export default function PartnerLogoSlider() {
  return (
    <section className="relative w-full overflow-hidden border-y border-slate-200/80 bg-white py-5 sm:py-6 shadow-xs">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 mb-3 sm:mb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse"></span>
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">
              National Disaster Response & Relief Partners · ශ්‍රී ලංකා ආපදා සහන සහයෝගිතා ජාලය
            </span>
          </div>
          <Link
            href="/agencies"
            className="text-[11px] sm:text-xs font-bold text-rose-600 hover:text-rose-700 hover:underline"
          >
            All Agencies →
          </Link>
        </div>
      </div>

      {/* Outer wrapper with left and right gradient mask for seamless Elementor-style continuous edge fading */}
      <div className="relative w-full overflow-hidden logo-slider-mask">
        {/* Continuous Infinite Scrolling Track - ONLY LOGOS */}
        <div className="logo-slider-track flex items-center gap-4 py-1">
          {/* Render twice for continuous seamless infinite loop */}
          {[...PARTNER_AGENCIES, ...PARTNER_AGENCIES].map((agency, idx) => (
            <Link
              key={`${agency.id}-${idx}`}
              href={agency.href}
              className="flex items-center justify-center h-16 sm:h-18 px-5 rounded-2xl border border-slate-200/90 bg-white shadow-xs hover:shadow-md hover:border-rose-400 hover:scale-105 transition-all duration-200 flex-shrink-0 group cursor-pointer"
              title={`${agency.name} (${agency.sinhalaName})`}
            >
              {agency.logo}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

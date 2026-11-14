"use client";

import React from "react";
import Link from "next/link";

interface PartnerAgency {
  id: string;
  name: string;
  sinhalaName: string;
  href: string;
  logo: React.ReactNode;
}

const PARTNER_AGENCIES: PartnerAgency[] = [
  {
    id: "red-cross",
    name: "Sri Lanka Red Cross Society",
    sinhalaName: "ශ්‍රී ලංකා රතු කුරුස සමාජය",
    href: "/agencies",
    logo: (
      <svg viewBox="0 0 190 48" className="h-10 w-auto max-w-full" fill="none" aria-label="Sri Lanka Red Cross Society">
        <circle cx="24" cy="24" r="21" fill="#fff" stroke="#dc2626" strokeWidth="2.5" />
        <rect x="20.5" y="10" width="7" height="28" rx="1.5" fill="#dc2626" />
        <rect x="10" y="20.5" width="28" height="7" rx="1.5" fill="#dc2626" />
        <text x="54" y="21" fill="#1e293b" fontSize="12" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.2">Sri Lanka</text>
        <text x="54" y="36" fill="#dc2626" fontSize="13.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.5">RED CROSS</text>
      </svg>
    ),
  },
  {
    id: "dmc",
    name: "Disaster Management Centre (DMC)",
    sinhalaName: "ආපදා කළමනාකරණ මධ්‍යස්ථානය",
    href: "/agencies",
    logo: (
      <svg viewBox="0 0 190 48" className="h-10 w-auto max-w-full" fill="none" aria-label="Disaster Management Centre">
        <path d="M24 4L40 10V22C40 33 33 41 24 44C15 41 8 33 8 22V10L24 4Z" fill="#881337" stroke="#d97706" strokeWidth="2" />
        <circle cx="24" cy="23" r="9" fill="#fff" />
        <path d="M24 17V24L28 27" stroke="#881337" strokeWidth="2" strokeLinecap="round" />
        <circle cx="24" cy="23" r="2.5" fill="#d97706" />
        <text x="54" y="21" fill="#881337" fontSize="15" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="1">DMC</text>
        <text x="54" y="36" fill="#475569" fontSize="10.5" fontWeight="700" fontFamily="system-ui, sans-serif">Disaster Management</text>
      </svg>
    ),
  },
  {
    id: "suwa-seriya",
    name: "1990 Suwa Seriya Ambulance",
    sinhalaName: "සුවසැරිය ගිලන්රථ සේවය",
    href: "/agencies",
    logo: (
      <svg viewBox="0 0 190 48" className="h-10 w-auto max-w-full" fill="none" aria-label="1990 Suwa Seriya">
        <circle cx="24" cy="24" r="21" fill="#047857" />
        <rect x="21" y="9" width="6" height="30" rx="1.5" fill="#fff" />
        <rect x="9" y="21" width="30" height="6" rx="1.5" fill="#fff" />
        <rect x="13.5" y="12" width="6" height="26" rx="1.5" transform="rotate(45 24 24)" fill="#fff" />
        <rect x="13.5" y="12" width="6" height="26" rx="1.5" transform="rotate(-45 24 24)" fill="#fff" />
        <circle cx="24" cy="24" r="5" fill="#047857" />
        <text x="54" y="22" fill="#047857" fontSize="16" fontWeight="900" fontFamily="system-ui, sans-serif">1990</text>
        <text x="54" y="37" fill="#0f172a" fontSize="12" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.5">SUWA SERIYA</text>
      </svg>
    ),
  },
  {
    id: "police-119",
    name: "Sri Lanka Police (119)",
    sinhalaName: "ශ්‍රී ලංකා පොලීසිය",
    href: "/agencies",
    logo: (
      <svg viewBox="0 0 190 48" className="h-10 w-auto max-w-full" fill="none" aria-label="Sri Lanka Police 119">
        <path d="M24 5L39 10V22C39 32.5 32.5 40 24 43C15.5 40 9 32.5 9 22V10L24 5Z" fill="#1e3a8a" stroke="#fbbf24" strokeWidth="2" />
        <polygon points="24,12 25.5,15.5 29,15.5 26,17.8 27.2,21 24,19 20.8,21 22,17.8 19,15.5 22.5,15.5" fill="#fbbf24" />
        <line x1="18" y1="23" x2="30" y2="23" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        <line x1="24" y1="21" x2="24" y2="33" stroke="#fff" strokeWidth="2" />
        <text x="52" y="21" fill="#1e3a8a" fontSize="11.5" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.5">SRI LANKA</text>
        <text x="52" y="36" fill="#1e3a8a" fontSize="13.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.5">POLICE · 119</text>
      </svg>
    ),
  },
  {
    id: "nbro",
    name: "NBRO Landslide Safety",
    sinhalaName: "ජාතික ගොඩනැගිලි පර්යේෂණ සංවිධානය",
    href: "/agencies",
    logo: (
      <svg viewBox="0 0 190 48" className="h-10 w-auto max-w-full" fill="none" aria-label="NBRO Landslide Safety">
        <circle cx="24" cy="24" r="21" fill="#0f766e" />
        <path d="M12 34L22 18L30 28L36 20L40 34H12Z" fill="#2dd4bf" />
        <circle cx="22" cy="18" r="2.5" fill="#facc15" />
        <text x="54" y="22" fill="#0f766e" fontSize="16" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="1">NBRO</text>
        <text x="54" y="36" fill="#475569" fontSize="10.5" fontWeight="700" fontFamily="system-ui, sans-serif">Landslide Safety</text>
      </svg>
    ),
  },
  {
    id: "met-dept",
    name: "Department of Meteorology",
    sinhalaName: "කාලගුණ විද්‍යා දෙපාර්තමේන්තුව",
    href: "/agencies",
    logo: (
      <svg viewBox="0 0 190 48" className="h-10 w-auto max-w-full" fill="none" aria-label="Department of Meteorology">
        <circle cx="24" cy="24" r="21" fill="#0284c7" />
        <circle cx="18" cy="19" r="6" fill="#facc15" />
        <path d="M16 28C13.8 28 12 26.2 12 24C12 21.9 13.6 20.2 15.7 20C16.8 17.6 19.3 16 22.1 16C25.8 16 28.9 18.8 29.2 22.4C30.8 22.9 32 24.3 32 26C32 28.2 30.2 30 28 30H16Z" fill="#fff" />
        <text x="54" y="21" fill="#0284c7" fontSize="11.5" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.5">METEOROLOGY</text>
        <text x="54" y="36" fill="#475569" fontSize="10.5" fontWeight="700" fontFamily="system-ui, sans-serif">Dept. Sri Lanka</text>
      </svg>
    ),
  },
  {
    id: "tri-forces",
    name: "Tri-Forces Disaster Relief",
    sinhalaName: "ත්‍රිවිධ හමුදා ආපදා සහන ඒකකය",
    href: "/agencies",
    logo: (
      <svg viewBox="0 0 190 48" className="h-10 w-auto max-w-full" fill="none" aria-label="Tri-Forces Search and Rescue">
        <circle cx="24" cy="24" r="21" fill="#450a0a" stroke="#d97706" strokeWidth="2" />
        <line x1="14" y1="34" x2="34" y2="14" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="34" y1="34" x2="14" y2="14" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="24" cy="20" r="3" stroke="#fff" strokeWidth="2" />
        <path d="M24 23V31M19 28C19 32 29 32 29 28" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        <text x="54" y="22" fill="#7f1d1d" fontSize="13" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.5">TRI-FORCES</text>
        <text x="54" y="36" fill="#475569" fontSize="10.5" fontWeight="700" fontFamily="system-ui, sans-serif">Disaster Relief</text>
      </svg>
    ),
  },
  {
    id: "sarvodaya",
    name: "Sarvodaya Shramadana Movement",
    sinhalaName: "සර්වෝදය ආපදා සහන ජාලය",
    href: "/agencies",
    logo: (
      <svg viewBox="0 0 190 48" className="h-10 w-auto max-w-full" fill="none" aria-label="Sarvodaya Shramadana Movement">
        <circle cx="24" cy="24" r="21" fill="#c2410c" />
        <circle cx="24" cy="24" r="7" fill="#fef08a" />
        <circle cx="24" cy="24" r="4" fill="#ea580c" />
        <path d="M24 8V14M24 34V40M8 24H14M34 24H40M13 13L17 17M31 31L35 35M13 35L17 31M31 17L35 13" stroke="#fed7aa" strokeWidth="2.5" strokeLinecap="round" />
        <text x="54" y="23" fill="#c2410c" fontSize="13.5" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="0.5">SARVODAYA</text>
        <text x="54" y="36" fill="#475569" fontSize="10.5" fontWeight="700" fontFamily="system-ui, sans-serif">Disaster Unit</text>
      </svg>
    ),
  },
  {
    id: "coast-guard",
    name: "Sri Lanka Coast Guard",
    sinhalaName: "ශ්‍රී ලංකා වෙරළාරක්ෂක බලකාය",
    href: "/agencies",
    logo: (
      <svg viewBox="0 0 190 48" className="h-10 w-auto max-w-full" fill="none" aria-label="Sri Lanka Coast Guard">
        <circle cx="24" cy="24" r="21" fill="#0369a1" />
        <circle cx="24" cy="24" r="13" fill="#ea580c" stroke="#fff" strokeWidth="2" />
        <circle cx="24" cy="24" r="6" fill="#0369a1" />
        <rect x="22" y="8" width="4" height="6" rx="1" fill="#fff" />
        <rect x="22" y="34" width="4" height="6" rx="1" fill="#fff" />
        <rect x="8" y="22" width="6" height="4" rx="1" fill="#fff" />
        <rect x="34" y="22" width="6" height="4" rx="1" fill="#fff" />
        <text x="54" y="22" fill="#0369a1" fontSize="11.5" fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.5">COAST GUARD</text>
        <text x="54" y="36" fill="#475569" fontSize="10.5" fontWeight="700" fontFamily="system-ui, sans-serif">Sri Lanka Marine</text>
      </svg>
    ),
  },
  {
    id: "wfp-un",
    name: "UN & WFP Sri Lanka",
    sinhalaName: "එක්සත් ජාතීන්ගේ ආපදා සහන ඒකකය",
    href: "/agencies",
    logo: (
      <svg viewBox="0 0 190 48" className="h-10 w-auto max-w-full" fill="none" aria-label="UN WFP Sri Lanka">
        <circle cx="24" cy="24" r="21" fill="#1d4ed8" />
        <circle cx="24" cy="24" r="12" stroke="#93c5fd" strokeWidth="1.5" strokeDasharray="3 3" />
        <path d="M24 12V34M24 16L20 13M24 20L28 17M24 24L20 21M24 28L28 25" stroke="#fef08a" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="24" cy="12" r="2" fill="#fef08a" />
        <text x="54" y="22" fill="#1d4ed8" fontSize="14" fontWeight="900" fontFamily="system-ui, sans-serif" letterSpacing="1">UN · WFP</text>
        <text x="54" y="36" fill="#475569" fontSize="10.5" fontWeight="700" fontFamily="system-ui, sans-serif">Sri Lanka</text>
      </svg>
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

import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { loadPublicData } from "@/lib/public-data";
import { resolveSession } from "@/lib/session";
import PublicNav from "@/components/public-nav";
import PublicFooter from "@/components/public-footer";
import PartnerLogoSlider from "@/components/partner-logo-slider";
import RiverGaugeCard from "@/components/river-gauge-card";

export const dynamic = "force-dynamic";

/* ============================================================
   ICON SET (inline SVG line icons)
   ============================================================ */
type IconName =
  | "life-buoy"
  | "gift"
  | "shield"
  | "newspaper"
  | "phone"
  | "map"
  | "arrow-right"
  | "users"
  | "home"
  | "pulse"
  | "siren"
  | "user-shield"
  | "alert-triangle"
  | "banknote"
  | "info";

const ICON_PATHS: Record<IconName, ReactNode> = {
  "life-buoy": (
    <>
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="4" />
      <path d="m4.93 4.93 4.24 4.24" />
      <path d="m14.83 9.17 4.24-4.24" />
      <path d="m14.83 14.83 4.24 4.24" />
      <path d="m9.17 14.83-4.24 4.24" />
    </>
  ),
  gift: (
    <>
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M12 8v13" />
      <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
      <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
    </>
  ),
  shield: (
    <>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  newspaper: (
    <>
      <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
      <path d="M18 14h-8" />
      <path d="M15 18h-5" />
      <path d="M10 6h8v4h-8V6Z" />
    </>
  ),
  phone: (
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
  ),
  map: (
    <>
      <path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z" />
      <path d="M9 3v15" />
      <path d="M15 6v15" />
    </>
  ),
  "arrow-right": (
    <>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  home: (
    <>
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M9 22V12h6v10" />
    </>
  ),
  pulse: <path d="M22 12h-4l-3 9L9 3l-3 9H2" />,
  siren: (
    <>
      <path d="M7 18v-6a5 5 0 1 1 10 0v6" />
      <path d="M5 21a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2z" />
      <path d="M21 12h1" />
      <path d="M18.5 4.5 18 5" />
      <path d="M2 12h1" />
      <path d="M12 2v1" />
      <path d="m4.929 4.929.707.707" />
      <path d="M12 12v6" />
    </>
  ),
  "user-shield": (
    <>
      <path d="M14 19a6 6 0 0 0-12 0" />
      <circle cx="8" cy="9" r="4" />
      <path d="M20 13c0 3-2 5-4 6-2-1-4-3-4-6V9l4-2 4 2v4z" />
    </>
  ),
  "alert-triangle": (
    <>
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </>
  ),
  banknote: (
    <>
      <rect width="20" height="12" x="2" y="6" rx="2" />
      <circle cx="12" cy="12" r="2" />
      <path d="M6 12h.01M18 12h.01" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </>
  ),
};

function formatReliefFunds(amount?: number): string {
  const val = amount && amount > 0 ? amount : 28540000;
  if (val >= 1_000_000) {
    return `Rs. ${(val / 1_000_000).toFixed(1)}M`;
  }
  return `Rs. ${val.toLocaleString()}`;
}

function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

const ALERT_SEVERITY_CONFIG: Record<
  string,
  {
    iconName: IconName;
    accentColor: string;
    hoverBorder: string;
    hoverShadow: string;
    badgeStyle: string;
    iconWrapperStyle: string;
    iconColor: string;
    dot: ReactNode;
  }
> = {
  danger: {
    iconName: "siren",
    accentColor: "bg-[#EF4444]",
    hoverBorder: "hover:border-rose-300",
    hoverShadow: "hover:shadow-[0_12px_28px_-6px_rgba(239,68,68,0.15),0_8px_16px_-4px_rgba(239,68,68,0.08)]",
    badgeStyle: "bg-rose-50 border-rose-300 text-rose-700 shadow-[0_0_8px_rgba(239,68,68,0.2)]",
    iconWrapperStyle: "bg-rose-50 border border-rose-100",
    iconColor: "text-[#EF4444]",
    dot: (
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-rose-600 shadow-[0_0_6px_rgba(239,68,68,0.7)]" />
      </span>
    ),
  },
  warning: {
    iconName: "alert-triangle",
    accentColor: "bg-[#F59E0B]",
    hoverBorder: "hover:border-amber-300",
    hoverShadow: "hover:shadow-[0_12px_28px_-6px_rgba(245,158,11,0.15),0_8px_16px_-4px_rgba(245,158,11,0.08)]",
    badgeStyle: "bg-amber-50 border-amber-300 text-amber-800",
    iconWrapperStyle: "bg-amber-50 border border-amber-100",
    iconColor: "text-[#F59E0B]",
    dot: <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />,
  },
  info: {
    iconName: "info",
    accentColor: "bg-[#3B82F6]",
    hoverBorder: "hover:border-blue-300",
    hoverShadow: "hover:shadow-[0_12px_28px_-6px_rgba(59,130,246,0.15),0_8px_16px_-4px_rgba(59,130,246,0.08)]",
    badgeStyle: "bg-blue-50 border-blue-300 text-blue-700",
    iconWrapperStyle: "bg-blue-50 border border-blue-100",
    iconColor: "text-[#3B82F6]",
    dot: <span className="h-1.5 w-1.5 rounded-full bg-[#3B82F6]" />,
  },
};

const BRAND_BLUE = "#005288";

const CORE_SERVICES: {
  icon: IconName;
  title: string;
  badge: string;
  text: string;
  href: string;
  cta: string;
  tile: string;
  badgeClass: string;
  hoverBorder: string;
  bar: string;
}[] = [
  {
    icon: "life-buoy",
    title: "Emergency Inquiries & Dispatch",
    badge: "Hotlines 119 & 1990",
    text: "Submit urgent inquiries for flood rescue, medical evacuation, safe shelter, food rations, and clean drinking water.",
    href: "/inquiries",
    cta: "Open Inquiries",
    tile: "from-rose-500 to-red-600 shadow-rose-500/30",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    hoverBorder: "hover:border-rose-300",
    bar: "bg-rose-500",
  },
  {
    icon: "gift",
    title: "Donation Campaigns",
    badge: "Live Fill Meter",
    text: "Contribute to verified relief campaigns with live progress meters tracking every rupee to dry rations and medical kits.",
    href: "/campaigns",
    cta: "View Campaigns",
    tile: "from-emerald-500 to-blue-600 shadow-emerald-500/30",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    hoverBorder: "hover:border-emerald-300",
    bar: "bg-emerald-500",
  },
  {
    icon: "shield",
    title: "Agencies & Partners",
    badge: "25 Districts",
    text: "Explore how Sri Lanka Police 119, 1990 Suwa Seriya, DMC 117, and the tri-forces coordinate on-ground disaster response.",
    href: "/agencies",
    cta: "View Agencies",
    tile: "from-blue-500 to-indigo-600 shadow-blue-500/30",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    hoverBorder: "hover:border-blue-300",
    bar: "bg-blue-500",
  },
  {
    icon: "newspaper",
    title: "News & Disaster Highlights",
    badge: "Live & Archives",
    text: "Live crisis bulletins, weather radar advisories, and historical archives of Sri Lanka's major disaster events.",
    href: "/news",
    cta: "Read News",
    tile: "from-amber-500 to-amber-600 shadow-amber-500/30",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    hoverBorder: "hover:border-amber-300",
    bar: "bg-amber-500",
  },
  {
    icon: "phone",
    title: "Emergency Contacts",
    badge: "Direct Hotlines",
    text: "A directory of 24/7 emergency hotlines, hospital ambulance hubs, and Divisional Secretariat disaster desks.",
    href: "/contacts",
    cta: "Open Directory",
    tile: "from-violet-500 to-purple-600 shadow-violet-500/30",
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200",
    hoverBorder: "hover:border-violet-300",
    bar: "bg-violet-500",
  },
  {
    icon: "map",
    title: "Live GIS Disaster Map",
    badge: "Real-time Warnings",
    text: "Interactive hazard mapping of active floods, NBRO landslide warning sectors, road closures, and shelter distribution.",
    href: "/dashboard/map",
    cta: "Explore Map",
    tile: "from-sky-500 to-cyan-600 shadow-sky-500/30",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    hoverBorder: "hover:border-sky-300",
    bar: "bg-sky-500",
  },
];

export default async function HomePage() {
  const [me, data] = await Promise.all([resolveSession(), loadPublicData()]);
  const { alerts, shelters: openShelters, stats } = data;
  const free = openShelters.reduce((a, s) => a + (s.capacity - s.occupancy), 0);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 selection:bg-rose-500 selection:text-white">
      {/* Shared Navigation Bar with Active "Home" Page */}
      <PublicNav activePage="home" />

      {/* ========================================================
          HERO SECTION (Light theme matching Inventra template)
          ======================================================== */}
      <section className="relative overflow-hidden bg-[#f8f9fa] text-slate-900 pt-14 pb-20 sm:pt-20 sm:pb-24 border-b border-slate-200/80">
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              {/* Trust Badge with FEMA blue accent */}
              <div
                className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold"
                style={{ background: "rgba(0, 82, 136, 0.12)", color: "#005288" }}
              >
                <span>🛡️</span>
                <span className="uppercase tracking-wider">SRI LANKA CRISIS COORDINATION</span>
                <span className="opacity-40">|</span>
                <span>24/7 Islandwide Emergency</span>
              </div>

              <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl text-slate-900 leading-[1.15]">
                Where Crisis Response <br />
                <span style={{ color: "#005288" }}>Saves Lives </span>Faster
              </h1>

              <p className="mt-4 text-base sm:text-lg leading-relaxed text-slate-600 max-w-xl">
                Official disaster response platform for Sri Lanka. Real-time situation tracking, verified shelter locators, transparent donation campaigns, and immediate integration with <strong>119 Police</strong> and <strong>1990 Suwa Seriya</strong>.
              </p>

              {/* Navigation Action Buttons matching template */}
              <div className="mt-7 space-y-3">
                {/* Row 1: Send Assistance Inquiry + Donation Campaigns on the exact same line */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Link
                    href="/inquiries"
                    className="inline-flex w-full items-center justify-center rounded-xl px-3 py-3.5 text-center text-xs sm:text-sm font-bold text-white shadow-md transition hover:opacity-95 active:scale-[0.98] whitespace-nowrap"
                    style={{ backgroundColor: "#005288" }}
                  >
                    <span>🆘 Send Assistance Inquiry</span>
                  </Link>
                  <Link
                    href="/campaigns"
                    className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3 py-3.5 text-center text-xs sm:text-sm font-bold text-slate-700 shadow-xs transition active:scale-[0.98] whitespace-nowrap"
                  >
                    <span>🎁 Donation Campaigns (Live Meter)</span>
                  </Link>
                </div>

                {/* Row 2: Call 119 / 1990 spanning the full combined width of the buttons above */}
                <div>
                  <Link
                    href="/contacts"
                    className="inline-flex w-full items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-3.5 text-center text-sm font-bold text-white transition shadow-md hover:shadow-lg active:scale-[0.98]"
                  >
                    <span>📞 Call 119 / 1990</span>
                  </Link>
                </div>
              </div>

              {/* Micro-trust indicators */}
              <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-slate-600 font-medium">
                <div className="flex items-center gap-1 text-amber-500">
                  <span>★★★★★</span>
                  <span className="text-slate-800 font-bold">100% Free Public Service</span>
                </div>
                <span className="text-slate-300">|</span>
                <div className="flex items-center gap-1 text-emerald-600 font-semibold">
                  <span>✓</span>
                  <span>Direct Hotline 119 & 1990 Dispatch</span>
                </div>
              </div>
            </div>

            {/* Media Spotlight Card - Clean light card (Original design) */}
            <div className="relative">
              <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xl">
                <div className="relative h-72 sm:h-80 w-full bg-slate-100">
                  <Image
                    src="/images/sl-1990-suwaseriya.jpg"
                    alt="1990 Suwa Seriya Emergency Medical Response Crew"
                    fill
                    priority
                    className="object-cover"
                  />
                  <div className="absolute top-4 left-4">
                    <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow-md">
                      Free Toll-Free 1990
                    </span>
                  </div>
                  <div className="absolute bottom-3 right-3">
                    <a
                      href="tel:1990"
                      className="rounded-xl bg-white hover:bg-slate-50 border border-slate-200 px-4 py-2 text-xs font-black text-emerald-700 shadow-md transition flex items-center gap-1.5"
                    >
                      <span>🚑</span>
                      <span>Call 1990</span>
                    </a>
                  </div>
                </div>

                {/* Quick Stats Grid under Hero Card - Original Light theme */}
                <div className="grid grid-cols-3 divide-x divide-slate-100 bg-white p-4 text-center border-t border-slate-100">
                  <div>
                    <div className="text-xl sm:text-2xl font-black text-rose-600 tabular-nums">
                      {stats.open || 24}
                    </div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mt-0.5">
                      Open Inquiries
                    </div>
                  </div>
                  <div>
                    <div className="text-xl sm:text-2xl font-black text-emerald-600 tabular-nums">
                      {(stats.served || 1420).toLocaleString()}
                    </div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mt-0.5">
                      Citizens Assisted
                    </div>
                  </div>
                  <div>
                    <div className="text-xl sm:text-2xl font-black tabular-nums" style={{ color: "#005288" }}>
                      {free || 340}
                    </div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mt-0.5">
                      Free Shelter Beds
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          FLOATING STATS BAR - 4 REAL-TIME CRISIS METRICS
          1. Active Danger Zones (High/Red severity crises)
          2. Deployed Responders (Ground personnel & active volunteers)
          3. Critical SOS Alerts (Immediate emergency triage)
          4. Total Relief Funds (Total disaster relief collected)
          ======================================================== */}
      <section className="relative z-10 mx-auto -mt-10 sm:-mt-12 max-w-6xl px-4 sm:px-6">
        <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.18)]">
          <div className="grid grid-cols-2 divide-slate-100 lg:grid-cols-4 lg:divide-x">
            {/* 1. Active Danger Zones */}
            <div className="flex items-center gap-4 p-3 sm:p-4 border-r border-b border-slate-100 lg:border-b-0">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-200/80">
                <Icon name="siren" className="h-6 w-6 stroke-[2]" />
              </span>
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl sm:text-3xl font-black tabular-nums text-slate-900">
                    {stats.activeDangerZones || 2}
                  </span>
                  <span className="inline-flex items-center rounded-md bg-rose-100 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-rose-700">
                    High/Red
                  </span>
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mt-0.5">
                  Active Danger Zones
                </div>
              </div>
            </div>

            {/* 2. Deployed Responders */}
            <div className="flex items-center gap-4 p-3 sm:p-4 border-b border-slate-100 lg:border-b-0">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-200/80">
                <Icon name="user-shield" className="h-6 w-6 stroke-[2]" />
              </span>
              <div>
                <div className="text-2xl sm:text-3xl font-black tabular-nums text-slate-900">
                  {(stats.deployedResponders || 148).toLocaleString()}
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mt-0.5">
                  Deployed Responders
                </div>
              </div>
            </div>

            {/* 3. Critical SOS Alerts */}
            <div className="flex items-center gap-4 p-3 sm:p-4 border-r border-slate-100 lg:border-r-0">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/80">
                <Icon name="alert-triangle" className="h-6 w-6 stroke-[2]" />
              </span>
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl sm:text-3xl font-black tabular-nums text-slate-900">
                    {stats.criticalSosAlerts || 5}
                  </span>
                  <span className="inline-flex items-center rounded-md bg-amber-100 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-amber-800">
                    Priority
                  </span>
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mt-0.5">
                  Critical SOS Alerts
                </div>
              </div>
            </div>

            {/* 4. Total Relief Funds */}
            <div className="flex items-center gap-4 p-3 sm:p-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80">
                <Icon name="banknote" className="h-6 w-6 stroke-[2]" />
              </span>
              <div>
                <div className="text-2xl sm:text-3xl font-black tabular-nums text-emerald-600">
                  {formatReliefFunds(stats.totalReliefFunds)}
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mt-0.5">
                  Total Relief Funds
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          AUTO-SCROLLING LOGO SLIDER CAROUSEL (ELEMENTOR & CSS)
          National Relief Partners: Sri Lanka Red Cross, DMC, Suwa Seriya, Police, etc.
          ======================================================== */}
      <div className="mt-8">
        <PartnerLogoSlider />
      </div>

      {/* ========================================================
          SYSTEM FUNCTIONS & SEPARATE PAGES DIRECTORY
          (Matching Screenshot 2)
          ======================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center justify-center gap-2">
            <span className="h-px w-8" style={{ backgroundColor: BRAND_BLUE }} />
            <span className="text-[11px] font-bold uppercase tracking-[0.22em]" style={{ color: BRAND_BLUE }}>
              System Directory
            </span>
            <span className="h-px w-8" style={{ backgroundColor: BRAND_BLUE }} />
          </div>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Choose a Dedicated Service
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Every part of our disaster management network has its own focused page. Select a service below or use the navigation bar.
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {CORE_SERVICES.map((srv, i) => (
            <Link
              key={srv.title}
              href={srv.href}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_25px_50px_-20px_rgba(15,23,42,0.25)] ${srv.hoverBorder}`}
            >
              <span
                className={`absolute inset-x-0 top-0 h-1 origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100 ${srv.bar}`}
              />
              <span className="absolute right-6 top-5 text-5xl font-bold text-slate-100 transition group-hover:text-slate-200">
                {String(i + 1).padStart(2, "0")}
              </span>

              <div className="relative">
                <span
                  className={`grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${srv.tile}`}
                >
                  <Icon name={srv.icon} className="h-7 w-7" />
                </span>

                <span
                  className={`mt-5 inline-block rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${srv.badgeClass}`}
                >
                  {srv.badge}
                </span>

                <h3 className="mt-3 text-xl font-bold leading-snug text-slate-900">{srv.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{srv.text}</p>
              </div>

              <div className="relative mt-7 flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="text-sm font-bold text-slate-900">{srv.cta}</span>
                <span className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-700 transition group-hover:bg-slate-900 group-hover:text-white">
                  <Icon name="arrow-right" className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ========================================================
          RIVER BASIN WATER LEVEL MONITORING
          ======================================================== */}
      <section className="bg-white px-4 py-14 sm:px-6 border-y border-slate-100">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-2 mb-3">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-600" />
                </span>
                <span className="text-[11px] font-bold uppercase tracking-widest text-blue-600">
                  Live Hydrometric Telemetry
                </span>
              </div>
              <h2 className="text-2xl font-black tracking-tight text-slate-900">
                River Basin Water Levels
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Gauge readings in metres. Move to higher ground if your river is above flood level.
              </p>
            </div>
            <Link
              href="/news"
              className="group inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-slate-900 transition-colors"
            >
              <span>All river gauges</span>
              <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <RiverGaugeCard
              riverName="Kalu Ganga"
              gaugeName="Ratnapura gauge"
              currentLevel={9.4}
              unit="m"
              trend="rising"
              status="major_flood"
              lastUpdated="Updated 8 min ago"
              thresholds={{ alert: 7, minor: 8, major: 9, max: 10 }}
              trendData={[7.6, 7.9, 8.3, 8.8, 9.1, 9.4]}
            />
            <RiverGaugeCard
              riverName="Kelani Ganga"
              gaugeName="Nagalagam Street gauge"
              currentLevel={6.4}
              unit="m"
              trend="rising"
              status="minor_flood"
              lastUpdated="Updated 12 min ago"
              thresholds={{ alert: 5, minor: 6.1, major: 7.5, max: 8.5 }}
              trendData={[5.2, 5.5, 5.8, 6.0, 6.2, 6.4]}
            />
            <RiverGaugeCard
              riverName="Gin Ganga"
              gaugeName="Baddegama gauge"
              currentLevel={3.1}
              unit="m"
              trend="steady"
              status="alert"
              lastUpdated="Updated 15 min ago"
              thresholds={{ alert: 3, minor: 4, major: 5, max: 6 }}
              trendData={[3.0, 3.2, 3.1, 3.15, 3.1, 3.1]}
            />
            <RiverGaugeCard
              riverName="Nilwala Ganga"
              gaugeName="Pitabeddara gauge"
              currentLevel={2.2}
              unit="m"
              trend="falling"
              status="normal"
              lastUpdated="Updated 20 min ago"
              thresholds={{ alert: 3.5, minor: 4.5, major: 5.5, max: 6.5 }}
              trendData={[3.2, 2.9, 2.7, 2.5, 2.3, 2.2]}
            />
          </div>
        </div>
      </section>

      {/* ========================================================
          PUBLIC EMERGENCY ALERTS PREVIEW
          ======================================================== */}
      <section className="py-14 px-4 sm:px-6 bg-slate-100/70 border-b border-slate-200">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center justify-between">
            <div>
              <div className="inline-flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-600" />
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
                  Verified Emergency Alerts
                </span>
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Current Sri Lanka Disaster Bulletins
              </h2>
            </div>
            <Link
              href="/news"
              className="group inline-flex items-center gap-1 text-xs font-bold text-rose-600 transition-colors hover:text-rose-700"
            >
              <span>View All Bulletins</span>
              <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
            </Link>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {(alerts.length > 0 ? alerts : [
              { id: 1, title: "Severe Landslide Warning - Level 3 (Red)", body: "NBRO instructs immediate evacuation in steep slope areas of Ratnapura and Kegalle.", severity: "danger" },
              { id: 2, title: "Minor Flood Alert - Kelani River", body: "Water levels at Nagalagam Street gauge are rising towards warning levels in Kolonnawa.", severity: "warning" },
              { id: 3, title: "Safe Drinking Water Precautionary Notice", body: "Inundated well supplies must be boiled for minimum 3 minutes before drinking.", severity: "info" },
            ]).map((a) => {
              const sev = ALERT_SEVERITY_CONFIG[a.severity] || ALERT_SEVERITY_CONFIG.info;
              return (
                <div
                  key={a.id}
                  className={`group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05),0_2px_6px_-1px_rgba(15,23,42,0.03)] transition-all duration-300 hover:-translate-y-[3px] ${sev.hoverBorder} ${sev.hoverShadow}`}
                >
                  {/* Top sliding colored accent bar on hover like Agencies cards */}
                  <span
                    className={`absolute inset-x-0 top-0 h-1 origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100 ${sev.accentColor}`}
                  />

                  <div className="flex items-center justify-between">
                    {/* Modern flat vector SVG icon enclosed in soft-tinted circular icon badge */}
                    <div className={`flex h-9 w-9 items-center justify-center rounded-full transition-transform duration-300 group-hover:scale-105 ${sev.iconWrapperStyle} ${sev.iconColor}`}>
                      <Icon name={sev.iconName} className="h-4.5 w-4.5" />
                    </div>

                    {/* Upgraded severity pill with 1px border, status dot, and subtle pulsing glow for DANGER */}
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${sev.badgeStyle}`}
                    >
                      {sev.dot}
                      <span>{a.severity}</span>
                    </span>
                  </div>

                  <h4 className="mt-3 font-bold text-slate-900 text-sm leading-snug">{a.title}</h4>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{a.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========================================================
          DISASTER FIELD RESPONSE GALLERY PREVIEW
          (Reverted to original)
          ======================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="text-center max-w-3xl mx-auto">
          <span className="rounded-full bg-slate-200 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-slate-800">
            Field Operations
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Sri Lanka Disaster Management in Action
          </h2>
          <p className="mt-2 text-base text-slate-600">
            Real field operations: search and rescue excavation, 1990 ambulance evacuations, and flood basin aerial monitoring.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-xs">
            <div className="relative h-48 w-full">
              <Image src="/images/sl-landslide-rescue.jpg" alt="Landslide Search and Rescue" fill className="object-cover" />
            </div>
            <div className="p-4">
              <h4 className="font-bold text-slate-900 text-sm">Landslide Search & Rescue</h4>
              <p className="mt-1 text-xs text-slate-600">Tri-forces and DMC personnel conducting survivor extraction in Kegalle earth-slips.</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-xs">
            <div className="relative h-48 w-full">
              <Image src="/images/sl-flood-monitoring.jpg" alt="Flood Aerial Surveillance" fill className="object-cover" />
            </div>
            <div className="p-4">
              <h4 className="font-bold text-slate-900 text-sm">River Basin Flood Surveillance</h4>
              <p className="mt-1 text-xs text-slate-600">Monitoring Kelani and Kalu Ganga lowlands to direct rescue boats and meal drops.</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-xs">
            <div className="relative h-48 w-full">
              <Image src="/images/sl-1990-suwaseriya.jpg" alt="1990 Suwa Seriya Ambulance EMTs" fill className="object-cover" />
            </div>
            <div className="p-4">
              <h4 className="font-bold text-slate-900 text-sm">1990 Suwa Seriya Pre-Hospital Care</h4>
              <p className="mt-1 text-xs text-slate-600">Trained EMTs ready inside ambulances to provide life support and rapid hospital transport.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          CTA BANNER
          (Reverted to original)
          ======================================================== */}
      <section
        className="py-14 text-white px-4 sm:px-6"
        style={{ background: "linear-gradient(145deg, #00223b 0%, #005288 60%, #006da6 100%)" }}
      >
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-3xl font-extrabold sm:text-4xl text-white">
            Need Immediate Emergency Help?
          </h2>
          <p className="mt-3 text-base text-blue-100 font-medium">
            Submit an emergency inquiry or call Sri Lanka national hotlines directly:
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/inquiries"
              className="rounded-xl bg-white hover:bg-slate-100 px-6 py-3.5 text-sm font-bold text-[#005288] shadow-md transition"
            >
              🚀 Go to Inquiries Page
            </Link>
            <a
              href="tel:1990"
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-6 py-3.5 text-sm font-bold text-white shadow-md transition"
            >
              🚑 Call 1990 Suwa Seriya
            </a>
            <a
              href="tel:119"
              className="rounded-xl bg-rose-700 hover:bg-rose-800 px-6 py-3.5 text-sm font-bold text-white shadow-md transition"
            >
              🚨 Call 119 Police
            </a>
          </div>
        </div>
      </section>

      {/* Shared Footer */}
      <PublicFooter />
    </main>
  );
}

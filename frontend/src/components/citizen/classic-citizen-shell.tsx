"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect, type ReactNode } from "react";
import { useGoogleCitizen } from "@/lib/google-auth";
import GoogleAuthButton from "@/components/google-auth-button";

/** Map friendly role names → display label for profile badge */
function getRoleLabel(role?: string): string {
  if (!role) return "Verified Citizen";
  const r = role.toLowerCase().trim();
  if (r.includes("system admin") || r === "admin") return "System Admin";
  if (r.includes("coordinator") && !r.includes("volunteer")) return "Emergency Coordinator";
  if (r.includes("logistics")) return "Logistics Manager";
  if (r.includes("case manager") || r.includes("case_manager")) return "Case Manager";
  if (r.includes("shelter")) return "Shelter Administrator";
  if (r.includes("volunteer coordinator") || r.includes("volunteer_coordinator")) return "Volunteer Coordinator";
  if (r.includes("volunteer")) return "Emergency Volunteer";
  if (r.includes("donor")) return "Verified Donor";
  if (r.includes("partner")) return "Partner Officer";
  return "Verified Citizen";
}

export type CitizenTabKey = "inquiries" | "new" | "map" | "shelters" | "volunteers";

interface CitizenShellProps {
  activeTab?: CitizenTabKey;
  onTabChange?: (tab: CitizenTabKey) => void;
  title?: string;
  subtitle?: string;
  activeCount?: number;
  coords?: { lat: number; lng: number };
  children: ReactNode;
}

const NAV_ITEMS: { key: CitizenTabKey; label: string; icon: string; countKey?: boolean }[] = [
  { key: "inquiries", label: "My Inquiries", icon: "📋", countKey: true },
  { key: "new", label: "Request Assistance", icon: "🆘" },
  { key: "map", label: "Weather & Crisis Map", icon: "🗺️" },
  { key: "shelters", label: "Approved Shelters", icon: "🏠" },
  { key: "volunteers", label: "Volunteer Responders", icon: "🧑‍🚒" },
];

export default function ClassicCitizenShell({
  activeTab = "inquiries",
  onTabChange,
  title,
  subtitle,
  activeCount = 0,
  coords,
  children,
}: CitizenShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user: citizenUser, logout } = useGoogleCitizen();

  // Close mobile drawer on resize
  useEffect(() => {
    function handleResize() {
      if (window.innerWidth >= 768) setMobileOpen(false);
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const currentItem = NAV_ITEMS.find((n) => n.key === activeTab) || NAV_ITEMS[0];
  const displayTitle = title || currentItem.label;

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200/90 text-slate-800 shadow-[1px_0_15px_rgba(0,0,0,0.03)]" suppressHydrationWarning>
      {/* ── Brand Logo Header (Matches Home Page Theme) ── */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-200/80 bg-[#fbfcfd]" suppressHydrationWarning>
        <div className="relative h-12 w-12 shrink-0 rounded-2xl overflow-hidden border border-slate-200/90 shadow-xs bg-white flex items-center justify-center">
          <Image
            src="/images/sl-dms-logo.jpg"
            alt="SL-DMS Sri Lanka Logo"
            width={64}
            height={64}
            className="h-full w-full object-contain scale-[1.55] transition-transform"
            priority
          />
          <span className="absolute top-0.5 right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
        </div>
        <div className="min-w-0" suppressHydrationWarning>
          <p className="text-sm font-extrabold leading-tight text-slate-900 truncate">Citizen Dashboard</p>
          <p className="text-[11px] font-semibold text-slate-500 truncate">Sri Lanka Emergency Response</p>
        </div>
      </div>

      {/* ── PRIMARY "BACK TO HOME WEBSITE" BUTTON ── */}
      <div className="p-3.5 pb-1 space-y-1.5">
        <Link
          href="/"
          className="flex items-center justify-between rounded-xl border border-slate-200/90 bg-[#f8f9fa] hover:bg-blue-50/60 hover:border-blue-200 px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:text-[#005288] transition shadow-2xs group"
        >
          <span className="flex items-center gap-2">
            <span className="text-[#005288] font-black transition-transform group-hover:-translate-x-1">←</span>
            <span>Back to Home Website</span>
          </span>
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Public</span>
        </Link>
        <button
          type="button"
          onClick={() => {
            if (onTabChange) onTabChange("new");
            else window.location.href = "/portal?tab=new";
          }}
          className="w-full flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 px-3.5 py-2 text-xs font-bold text-[#005288] transition shadow-2xs group cursor-pointer text-left"
        >
          <span className="flex items-center gap-2">
            <span>🆘</span>
            <span>Submit Assistance Inquiry</span>
          </span>
          <span className="text-[10px] uppercase tracking-wider text-[#005288] font-black group-hover:translate-x-0.5 transition-transform">→</span>
        </button>
      </div>

      {/* ── Dashboard Navigation Links ── */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2" aria-label="Citizen navigation">
        {/* Navigation Items with Visiting Page Theme Styling */}
        <div>
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
            Citizen Emergency Desk
          </p>
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.key;
              return (
                <li key={item.key}>
                  {onTabChange ? (
                    <button
                      type="button"
                      onClick={() => {
                        onTabChange(item.key);
                        setMobileOpen(false);
                      }}
                      className={`w-full group relative flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] text-left transition cursor-pointer ${active
                        ? "bg-blue-50 text-[#005288] font-bold border-l-4 border-[#005288] shadow-2xs"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-semibold"
                        }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`grid h-7 w-7 place-items-center rounded-lg text-sm transition ${active
                            ? "bg-blue-100/90 text-blue-700"
                            : "bg-slate-100 group-hover:bg-slate-200/80 text-slate-600"
                            }`}
                        >
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </div>
                      {item.countKey && activeCount > 0 && (
                        <span className="rounded-full bg-[#005288] px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs">
                          {activeCount}
                        </span>
                      )}
                    </button>
                  ) : (
                    <Link
                      href={`/portal?tab=${item.key}`}
                      onClick={() => setMobileOpen(false)}
                      className={`group relative flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] transition ${active
                        ? "bg-blue-50 text-[#005288] font-bold border-l-4 border-[#005288] shadow-2xs"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-semibold"
                        }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`grid h-7 w-7 place-items-center rounded-lg text-sm transition ${active
                            ? "bg-blue-100/90 text-blue-700"
                            : "bg-slate-100 group-hover:bg-slate-200/80 text-slate-600"
                            }`}
                        >
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </div>
                      {item.countKey && activeCount > 0 && (
                        <span className="rounded-full bg-[#005288] px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs">
                          {activeCount}
                        </span>
                      )}
                    </Link>
                  )}
                </li>
              );
            })}

            {/* Direct Switcher to Emergency Coordinator Command */}
            <li className="pt-2 border-t border-slate-100">
              <Link
                href="/dashboard/coordinator"
                className="group flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] bg-blue-50 border border-blue-200 text-[#005288] font-extrabold shadow-2xs hover:bg-blue-100 transition"
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#005288] text-white text-sm">
                    ⚡
                  </span>
                  <span className="truncate">Emergency Coordinator</span>
                </div>
                <span className="text-[#005288]">→</span>
              </Link>
            </li>

            {/* Direct Switcher to Shelter Operations */}
            <li>
              <Link
                href="/dashboard/shelters"
                className="group flex items-center justify-between rounded-xl px-3 py-2 text-[12px] bg-slate-50 border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 transition"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-sm">🏠</span>
                  <span className="truncate">Shelter Operations</span>
                </div>
                <span className="text-slate-400">→</span>
              </Link>
            </li>

            {citizenUser?.role === "volunteer" && (
              <li className="pt-1">
                <Link
                  href="/volunteer"
                  className="group flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] bg-emerald-50 border border-emerald-200 text-emerald-800 font-extrabold shadow-2xs hover:bg-emerald-100 transition"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-600 text-white text-sm">
                      🧑‍🚒
                    </span>
                    <span className="truncate">Volunteer Hub & Tasks</span>
                  </div>
                  <span className="text-emerald-700">→</span>
                </Link>
              </li>
            )}
          </ul>
        </div>

        {/* Emergency Hotlines Strip */}
        <div>
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
            Emergency Hotlines
          </p>
          <div className="space-y-1.5 px-1 text-xs">
            <a
              href="tel:119"
              className="flex items-center justify-between rounded-xl bg-rose-50 hover:bg-rose-100/80 border border-rose-200/80 px-3 py-2 text-rose-700 transition font-bold shadow-2xs"
            >
              <span className="flex items-center gap-1.5">
                <span>🚨</span>
                <span>Police 119</span>
              </span>
              <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded-md border border-rose-200 text-rose-800">Free</span>
            </a>
            <a
              href="tel:1990"
              className="flex items-center justify-between rounded-xl bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200/80 px-3 py-2 text-emerald-700 transition font-bold shadow-2xs"
            >
              <span className="flex items-center gap-1.5">
                <span>🚑</span>
                <span>Suwa Seriya</span>
              </span>
              <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded-md border border-emerald-200 text-emerald-800">1990</span>
            </a>
            <a
              href="tel:117"
              className="flex items-center justify-between rounded-xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200/80 px-3 py-2 text-amber-800 transition font-bold shadow-2xs"
            >
              <span className="flex items-center gap-1.5">
                <span>📞</span>
                <span>DMC Hotline</span>
              </span>
              <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded-md border border-amber-200 text-amber-800">117</span>
            </a>
          </div>
        </div>
      </nav>

      {/* ── User Profile Card at Bottom (Clean Light Surface) ── */}
      <div className="m-3 rounded-2xl bg-[#f8f9fa] border border-slate-200/90 p-3 shadow-2xs">
        {citizenUser ? (
          <div>
            <div className="flex items-center gap-3">
              <img
                src={citizenUser.picture}
                alt={citizenUser.fullName}
                className="h-9 w-9 rounded-full object-cover ring-2 ring-[#005288]"
                referrerPolicy="no-referrer"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-900">{citizenUser.fullName}</p>
                <span className="inline-block rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[9px] font-bold text-emerald-700">
                  {getRoleLabel(citizenUser.role)} ✓
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="mt-2.5 w-full rounded-xl bg-white hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 border border-slate-200/90 px-3 py-1.5 text-xs font-bold text-slate-600 transition shadow-2xs cursor-pointer"
            >
              Sign out
            </button>
          </div>
        ) : (
          <div className="text-center py-1">
            <p className="text-xs font-bold text-slate-800 mb-2">Guest Citizen Mode</p>
            <GoogleAuthButton
              label="Sign in with Google"
              redirectTo="/portal"
              className="text-xs py-2 shadow-2xs"
            />
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div
      className="min-h-screen w-full max-w-full bg-[#f8f9fa] md:grid md:grid-cols-[260px_minmax(0,1fr)] overflow-x-hidden"
      suppressHydrationWarning
    >
      {/* ── Desktop Left Sidebar (Clean Light Divider) ── */}
      <aside className="hidden md:sticky md:top-0 md:block md:h-screen z-40">
        {SidebarContent}
      </aside>

      {/* ── Mobile Drawer ── */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal>
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-72 shadow-2xl animate-fade-in z-50">
            {SidebarContent}
          </div>
        </div>
      )}

      {/* ── Main Dashboard Workspace (Zero Horizontal Overflow) ── */}
      <div className="flex min-h-screen min-w-0 w-full max-w-full flex-col overflow-x-hidden">
        {/* Top Header Bar Matching Visiting Page Palette */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200/90 bg-white/95 backdrop-blur-md px-4 py-3 sm:px-6 shadow-[0_1px_10px_rgba(0,0,0,0.02)]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              className="rounded-xl p-2 text-slate-700 hover:bg-slate-100 border border-slate-200 md:hidden cursor-pointer"
              onClick={() => setMobileOpen(true)}
              aria-label="Open sidebar navigation"
            >
              ☰
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span>Citizen Portal</span>
                <span>/</span>
                <span className="text-[#005288]">Sri Lanka DMC</span>
              </div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2 truncate">
                <span>{currentItem.icon}</span>
                <span className="truncate">{displayTitle}</span>
              </h2>
            </div>
          </div>

          {/* Right side header actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Quick Switch to Coordinator Command */}
            <Link
              href="/dashboard/coordinator"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#005288] hover:bg-[#003e66] px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition"
            >
              <span>⚡</span>
              <span className="hidden sm:inline">Coordinator Command</span>
              <span className="sm:hidden">Coordinator</span>
            </Link>

            {/* Quick Back to Home Button on Header */}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition group"
            >
              <span className="text-[#005288] transition-transform group-hover:-translate-x-0.5">←</span>
              <span className="hidden sm:inline">Back to Home</span>
              <span className="sm:hidden">Home</span>
            </Link>

            {/* Coordinates indicator */}
            {coords && (
              <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full bg-slate-100/90 border border-slate-200/80 px-3 py-1 text-[11px] font-mono font-medium text-slate-600">
                <span>📍</span>
                <span>{coords.lat.toFixed(3)}°N, {coords.lng.toFixed(3)}°E</span>
              </span>
            )}

            {/* Live Indicator */}
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 border border-emerald-200">
              <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-500">
                <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-75" />
              </span>
              <span>Live System</span>
            </span>

            {/* User Avatar */}
            {citizenUser ? (
              <img
                src={citizenUser.picture}
                alt={citizenUser.fullName}
                className="h-8 w-8 rounded-full object-cover ring-2 ring-[#005288] shrink-0"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="grid h-8 w-8 place-items-center rounded-full bg-blue-100 text-xs font-bold text-[#005288] shrink-0">
                🙋
              </span>
            )}
          </div>
        </header>

        {/* Content Body with Zero Overflow */}
        <main className="flex-1 min-w-0 w-full max-w-full p-4 sm:p-6 lg:p-7 overflow-x-hidden">
          <div className="mx-auto w-full max-w-7xl min-w-0 animate-fade-in">
            {children}
          </div>
        </main>

        {/* Dashboard Footer Matching Visiting Page Palette */}
        <footer className="border-t border-slate-200/80 px-6 py-3.5 text-center text-xs text-slate-500 bg-white">
          Sri Lanka Disaster Management System · Official Citizen Dispatch & Inquiry Portal · Toll-Free 119 & 1990
        </footer>
      </div>
    </div>
  );
}

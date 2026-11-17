"use client";

import Link from "next/link";
import Image from "next/image";
import {
  IconDashboard,
  IconAlertTriangle,
  IconLifeBuoy,
  IconCloudRain,
  IconHome,
  IconUsers,
  IconFileText,
  IconSettings,
  IconLogOut,
  IconShieldCheck,
  IconShield,
  IconExternalLink,
  IconX,
} from "./icons";

export type CitizenSidebarTab =
  | "dashboard"
  | "incidents"
  | "requests"
  | "weather"
  | "shelters"
  | "resources"
  | "reports"
  | "settings";

interface CitizenSidebarProps {
  activeTab: CitizenSidebarTab;
  onTabChange: (tab: CitizenSidebarTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  citizenUser: {
    fullName: string;
    email: string;
    picture?: string;
    role?: string;
  } | null;
  onLogout: () => void;
  activeRequestsCount?: number;
  isVolunteerApproved?: boolean;
}

const NAV_ITEMS: {
  id: CitizenSidebarTab;
  label: string;
  badge?: string;
  icon: (active: boolean) => React.ReactNode;
}[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: (active) => <IconDashboard className={`h-4 w-4 ${active ? "text-[#F97316]" : "text-slate-400 group-hover:text-white"}`} />,
  },
  {
    id: "incidents",
    label: "Incidents",
    icon: (active) => <IconAlertTriangle className={`h-4 w-4 ${active ? "text-[#F97316]" : "text-slate-400 group-hover:text-white"}`} />,
  },
  {
    id: "requests",
    label: "Emergency Requests",
    badge: "Live",
    icon: (active) => <IconLifeBuoy className={`h-4 w-4 ${active ? "text-[#F97316]" : "text-slate-400 group-hover:text-white"}`} />,
  },
  {
    id: "weather",
    label: "Weather & Alerts",
    icon: (active) => <IconCloudRain className={`h-4 w-4 ${active ? "text-[#F97316]" : "text-slate-400 group-hover:text-white"}`} />,
  },
  {
    id: "shelters",
    label: "Shelters",
    icon: (active) => <IconHome className={`h-4 w-4 ${active ? "text-[#F97316]" : "text-slate-400 group-hover:text-white"}`} />,
  },
  {
    id: "resources",
    label: "Resources",
    icon: (active) => <IconUsers className={`h-4 w-4 ${active ? "text-[#F97316]" : "text-slate-400 group-hover:text-white"}`} />,
  },
  {
    id: "reports",
    label: "Reports",
    icon: (active) => <IconFileText className={`h-4 w-4 ${active ? "text-[#F97316]" : "text-slate-400 group-hover:text-white"}`} />,
  },
  {
    id: "settings",
    label: "Settings",
    icon: (active) => <IconSettings className={`h-4 w-4 ${active ? "text-[#F97316]" : "text-slate-400 group-hover:text-white"}`} />,
  },
];

export default function CitizenSidebar({
  activeTab,
  onTabChange,
  mobileOpen,
  onCloseMobile,
  citizenUser,
  onLogout,
  activeRequestsCount = 0,
  isVolunteerApproved = false,
}: CitizenSidebarProps) {
  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs transition-opacity lg:hidden"
        />
      )}

      {/* Sidebar Panel */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[#0F1B2D] text-slate-300 transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{ backgroundColor: "#0F1B2D" }}
      >
        {/* Top Header: System Brand */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800/80 px-5">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative h-10 w-10 shrink-0 rounded-xl overflow-hidden border border-slate-700/60 shadow-xs bg-white flex items-center justify-center">
              <Image
                src="/images/sl-dms-logo.jpg"
                alt="SL-DMS Logo"
                width={50}
                height={50}
                className="h-full w-full object-contain scale-[1.5]"
                priority
              />
            </div>
            <div className="min-w-0">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#F97316]">
                SL-DMS Sri Lanka
              </span>
              <span className="block text-sm font-bold text-white tracking-tight leading-tight truncate">
                Citizen Portal
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <IconX className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {/* Main Navigation */}
          <div>
            <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Navigation
            </div>
            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onTabChange(item.id);
                      onCloseMobile();
                    }}
                    className={`group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                      isActive
                        ? "bg-[#14243B] text-white border border-slate-700/80 shadow-xs"
                        : "text-slate-300 hover:bg-[#14243B]/60 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      {item.icon(isActive)}
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === "requests" && activeRequestsCount > 0 && (
                      <span className="rounded-full bg-[#F97316] px-1.5 py-0.2 text-[10px] font-bold text-white tabular-nums">
                        {activeRequestsCount}
                      </span>
                    )}
                    {item.badge && item.id !== "requests" && (
                      <span className="rounded-full bg-slate-800 px-1.5 py-0.2 text-[10px] font-medium text-slate-400">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Quick Hub Links */}
          <div>
            <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              External & Hubs
            </div>
            <div className="space-y-1">
              <Link
                href="/"
                className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-400 hover:bg-[#14243B]/60 hover:text-white transition"
              >
                <span>Public Portal</span>
                <IconExternalLink className="h-3.5 w-3.5 text-slate-500" />
              </Link>
              {isVolunteerApproved && (
                <Link
                  href="/volunteer"
                  className="flex items-center justify-between rounded-xl bg-emerald-950/40 border border-emerald-800/50 px-3 py-2 text-xs font-semibold text-emerald-400 hover:bg-emerald-900/40 transition"
                >
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
                    <span>Volunteer Operations</span>
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider">Hub</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar Footer: System Status & User Profile */}
        <div className="shrink-0 border-t border-slate-800/80 bg-[#0B1524] p-3 space-y-3">
          {/* Connection status indicator */}
          <div className="flex items-center justify-between rounded-lg bg-[#14243B]/60 px-2.5 py-1.5 text-[11px] border border-slate-800">
            <span className="flex items-center gap-2 text-slate-300 font-medium">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
              </span>
              <span>Grid Live Sync</span>
            </span>
            <span className="font-mono text-[10px] text-emerald-400 font-semibold">24/7 ACTIVE</span>
          </div>

          {/* Logged in citizen info */}
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex min-w-0 items-center gap-2.5">
              {citizenUser?.picture ? (
                <img
                  src={citizenUser.picture}
                  alt={citizenUser.fullName || "Citizen"}
                  className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-slate-600"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-white border border-slate-700">
                  {citizenUser?.fullName ? citizenUser.fullName.charAt(0).toUpperCase() : "C"}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-xs font-semibold text-white">
                    {citizenUser?.fullName || "Citizen User"}
                  </p>
                  {isVolunteerApproved ? (
                    <span title="Verified Emergency Volunteer" className="shrink-0">
                      <IconShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                    </span>
                  ) : (
                    <span title="Citizen Verified" className="shrink-0">
                      <IconShieldCheck className="h-3.5 w-3.5 text-[#F97316]" />
                    </span>
                  )}
                </div>
                <p className="truncate text-[10px] text-slate-400">
                  {isVolunteerApproved ? "Promoted Volunteer" : citizenUser?.email || "Authenticated"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              title="Sign Out"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-rose-400 transition"
            >
              <IconLogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

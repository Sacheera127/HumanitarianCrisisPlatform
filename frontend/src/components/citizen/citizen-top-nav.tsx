"use client";

import { useState } from "react";
import Link from "next/link";
import {
  IconSearch,
  IconBell,
  IconMenu,
  IconShieldCheck,
  IconLogOut,
  IconExternalLink,
  IconActivity,
  IconCheckCircle2,
  IconClock,
  IconX,
} from "./icons";

interface CitizenTopNavProps {
  onOpenMobile: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  citizenUser: {
    fullName: string;
    email: string;
    picture?: string;
    role?: string;
  } | null;
  onLogout: () => void;
  onNewRequestClick?: () => void;
  isVolunteerApproved?: boolean;
}

export default function CitizenTopNav({
  onOpenMobile,
  searchQuery,
  onSearchChange,
  citizenUser,
  onLogout,
  onNewRequestClick,
  isVolunteerApproved = false,
}: CitizenTopNavProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  // Sample live system notifications
  const notifications = [
    {
      id: "notif-1",
      title: "Kalu Ganga Flood Warning - Phase 2",
      time: "12m ago",
      type: "critical",
      text: "Water level passing alert threshold at Ratnapura gauging station.",
    },
    {
      id: "notif-2",
      title: "Safe Shelter Opened in Kalutara",
      time: "45m ago",
      type: "info",
      text: "Kalutara Community Center activated with hot meals and medical post.",
    },
    {
      id: "notif-3",
      title: "Inquiry Dispatched",
      time: "2h ago",
      type: "success",
      text: "Emergency response team dispatched to Horana flood quadrant.",
    },
  ];

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-[#E2E8F0] bg-white px-4 sm:px-6 shadow-2xs">
      {/* Left: Mobile Toggle & Search */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        <button
          type="button"
          onClick={onOpenMobile}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation menu"
        >
          <IconMenu className="h-5 w-5" />
        </button>

        {/* Search Input */}
        <div className="relative w-full max-w-md">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <IconSearch className="h-4 w-4 text-slate-400" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search incidents, districts, shelters..."
            className="h-9 w-full rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] pl-9 pr-8 text-xs font-medium text-[#172033] placeholder:text-[#64748B] focus:border-[#005288] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#005288]/20 transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-slate-600"
            >
              <IconX className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Right: Operational Status, Notifications & Profile */}
      <div className="flex items-center gap-2.5 sm:gap-4">
        {/* National Grid Operational Indicator (Desktop) */}
        <div className="hidden md:flex items-center gap-2 rounded-full border border-slate-200 bg-[#F5F7FA] px-3 py-1">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
          </span>
          <span className="text-[11px] font-semibold text-[#172033]">
            Emergency Grid: <span className="text-emerald-700">Operational</span>
          </span>
        </div>

        {/* Quick New Request Button */}
        {onNewRequestClick && (
          <button
            type="button"
            onClick={onNewRequestClick}
            className="hidden sm:inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-[#005288] px-3.5 text-xs font-bold text-white shadow-xs hover:bg-[#003e67] transition active:translate-y-px"
          >
            <span>+ Request Help</span>
          </button>
        )}

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowUserMenu(false);
            }}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 transition"
            aria-label="View notifications"
          >
            <IconBell className="h-4 w-4" />
            <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#DC2626] text-[9px] font-bold text-white tabular-nums">
              3
            </span>
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-lg z-50">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                <span className="text-xs font-bold text-[#172033]">National Alerts & Updates</span>
                <span className="text-[10px] font-semibold text-emerald-600">3 unread</span>
              </div>
              <div className="space-y-2">
                {notifications.map((n) => (
                  <div key={n.id} className="rounded-xl border border-slate-100 bg-[#F5F7FA] p-2.5 text-xs hover:bg-slate-100 transition">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="font-bold text-[#172033] truncate">{n.title}</span>
                      <span className="text-[10px] text-[#64748B] shrink-0">{n.time}</span>
                    </div>
                    <p className="text-[11px] text-[#64748B] line-clamp-2 leading-relaxed">{n.text}</p>
                  </div>
                ))}
              </div>
              <div className="mt-2.5 border-t border-slate-100 pt-2 text-center">
                <Link
                  href="/portal?tab=weather"
                  onClick={() => setShowNotifications(false)}
                  className="text-[11px] font-semibold text-[#005288] hover:underline"
                >
                  View All Regional Weather Alerts →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Citizen Profile Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowUserMenu(!showUserMenu);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2 rounded-xl border border-slate-200 p-1 hover:bg-slate-50 transition"
          >
            {citizenUser?.picture ? (
              <img
                src={citizenUser.picture}
                alt={citizenUser.fullName || "User"}
                className="h-7 w-7 rounded-lg object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#14243B] text-xs font-bold text-white">
                {citizenUser?.fullName ? citizenUser.fullName.charAt(0) : "U"}
              </div>
            )}
            <span className="hidden sm:inline-block max-w-[110px] truncate text-xs font-semibold text-[#172033]">
              {citizenUser?.fullName || "Citizen"}
            </span>
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg z-50">
              <div className="px-3 py-2 border-b border-slate-100 mb-1">
                <p className="text-xs font-bold text-[#172033] truncate">{citizenUser?.fullName || "Citizen User"}</p>
                <p className="text-[10px] text-[#64748B] truncate">{citizenUser?.email || "Signed In"}</p>
                <div className="mt-1.5 flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                  <IconShieldCheck className="h-3.5 w-3.5" />
                  <span>{
                    isVolunteerApproved ? "Emergency Volunteer" :
                    citizenUser?.role && citizenUser.role.toLowerCase().includes("coordinator") ? "Emergency Coordinator" :
                    citizenUser?.role && citizenUser.role.toLowerCase().includes("shelter") ? "Shelter Administrator" :
                    citizenUser?.role && citizenUser.role.toLowerCase().includes("admin") ? "System Admin" :
                    citizenUser?.role && citizenUser.role.toLowerCase().includes("logistics") ? "Logistics Manager" :
                    citizenUser?.role && citizenUser.role.toLowerCase().includes("case") ? "Case Manager" :
                    "Verified Citizen"
                  }</span>
                </div>
              </div>

              <div className="space-y-1 text-xs font-medium text-[#172033]">
                <Link
                  href="/"
                  className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-slate-100 transition text-slate-600"
                  onClick={() => setShowUserMenu(false)}
                >
                  <span>Public Home</span>
                  <IconExternalLink className="h-3.5 w-3.5 text-slate-400" />
                </Link>

                {/* 1. Citizen Dashboard */}
                <Link
                  href="/portal"
                  className="flex items-center justify-between rounded-xl px-3 py-2 bg-blue-50/80 text-[#005288] font-bold border border-blue-200/70 hover:bg-blue-100 transition"
                  onClick={() => setShowUserMenu(false)}
                >
                  <span className="flex items-center gap-1.5">
                    <span>🙋</span>
                    <span>Citizen Dashboard</span>
                  </span>
                  <span className="text-[10px] text-blue-700 font-black">Active</span>
                </Link>

                {/* 2. Emergency Coordinator (Switch back to Operations) */}
                {Boolean(citizenUser?.role && citizenUser.role.toLowerCase().includes("coordinator") && !citizenUser.role.toLowerCase().includes("volunteer")) && (
                  <Link
                    href="/dashboard/coordinator"
                    className="flex items-center justify-between rounded-xl px-3 py-2 bg-blue-100/70 text-[#005288] font-bold border border-blue-300 hover:bg-blue-200/80 transition"
                    onClick={() => setShowUserMenu(false)}
                  >
                    <span className="flex items-center gap-1.5">
                      <span>⚡</span>
                      <span>Emergency Coordinator Desk</span>
                    </span>
                    <IconExternalLink className="h-3.5 w-3.5 text-[#005288]" />
                  </Link>
                )}

                {/* 3. Volunteer Coordinator (Switch back to Roster) */}
                {Boolean(citizenUser?.role && citizenUser.role.toLowerCase().includes("volunteer") && citizenUser.role.toLowerCase().includes("coordinator")) && (
                  <Link
                    href="/dashboard/volunteers"
                    className="flex items-center justify-between rounded-xl px-3 py-2 bg-indigo-50 text-indigo-900 font-bold border border-indigo-200 hover:bg-indigo-100 transition"
                    onClick={() => setShowUserMenu(false)}
                  >
                    <span className="flex items-center gap-1.5">
                      <span>🧑‍🚒</span>
                      <span>Volunteer Coordinator Desk</span>
                    </span>
                    <IconExternalLink className="h-3.5 w-3.5 text-indigo-700" />
                  </Link>
                )}

                {/* 4. Shelter Operations (Switch back to Shelters) */}
                {Boolean(citizenUser?.role && citizenUser.role.toLowerCase().includes("shelter")) && (
                  <Link
                    href="/dashboard/shelters"
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-slate-700 font-bold hover:bg-slate-100 transition"
                    onClick={() => setShowUserMenu(false)}
                  >
                    <span className="flex items-center gap-1.5">
                      <span>🏠</span>
                      <span>Shelter Operations</span>
                    </span>
                    <IconExternalLink className="h-3.5 w-3.5 text-slate-400" />
                  </Link>
                )}

                {/* 5. Logistics Manager (Switch back to Resources) */}
                {Boolean(citizenUser?.role && citizenUser.role.toLowerCase().includes("logistics")) && (
                  <Link
                    href="/dashboard/resources"
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-purple-900 font-bold bg-purple-50 hover:bg-purple-100 transition"
                    onClick={() => setShowUserMenu(false)}
                  >
                    <span className="flex items-center gap-1.5">
                      <span>📦</span>
                      <span>Resources & Warehouses</span>
                    </span>
                    <IconExternalLink className="h-3.5 w-3.5 text-purple-700" />
                  </Link>
                )}

                {/* 6. System Admin (Switch back to Admin) */}
                {Boolean(citizenUser?.role && citizenUser.role.toLowerCase().includes("admin") && !citizenUser.role.toLowerCase().includes("shelter")) && (
                  <Link
                    href="/dashboard/admin"
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-rose-900 font-bold bg-rose-50 hover:bg-rose-100 transition"
                    onClick={() => setShowUserMenu(false)}
                  >
                    <span className="flex items-center gap-1.5">
                      <span>⚙️</span>
                      <span>System Administration</span>
                    </span>
                    <IconExternalLink className="h-3.5 w-3.5 text-rose-700" />
                  </Link>
                )}

                {/* 7. Volunteer Dashboard */}
                {(isVolunteerApproved || Boolean(citizenUser?.role && citizenUser.role.toLowerCase().includes("volunteer") && !citizenUser.role.toLowerCase().includes("coordinator"))) && (
                  <Link
                    href="/volunteer"
                    className="flex items-center justify-between rounded-xl px-3 py-2 bg-emerald-50 text-emerald-800 font-bold border border-emerald-200/80 hover:bg-emerald-100 transition animate-fade-in"
                    onClick={() => setShowUserMenu(false)}
                  >
                    <span className="flex items-center gap-1.5">
                      <span>🧑‍🚒</span>
                      <span>Volunteer Dashboard</span>
                    </span>
                    <IconExternalLink className="h-3.5 w-3.5 text-emerald-600" />
                  </Link>
                )}

                {/* 8. Donor Dashboard */}
                {Boolean(citizenUser?.role && citizenUser.role.toLowerCase().includes("donor")) && (
                  <Link
                    href="/donor"
                    className="flex items-center justify-between rounded-xl px-3 py-2 bg-amber-50 text-amber-900 font-bold border border-amber-200/80 hover:bg-amber-100 transition"
                    onClick={() => setShowUserMenu(false)}
                  >
                    <span className="flex items-center gap-1.5">
                      <span>💛</span>
                      <span>Donor Dashboard</span>
                    </span>
                    <IconExternalLink className="h-3.5 w-3.5 text-amber-600" />
                  </Link>
                )}

                <div className="border-t border-slate-100 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserMenu(false);
                      onLogout();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-rose-600 hover:bg-rose-50 transition"
                  >
                    <span>Sign Out</span>
                    <IconLogOut className="h-3.5 w-3.5 text-rose-500" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

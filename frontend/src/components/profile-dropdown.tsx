"use client";

import Link from "next/link";
import { useState, useEffect, useRef, useMemo } from "react";
import { useGoogleCitizen } from "@/lib/google-auth";
import { normalizeRole, type Role } from "@/lib/auth";

interface ProfileDropdownProps {
  className?: string;
}

const ROLE_DISPLAY: Record<Role, string> = {
  citizen: "Citizen Responder",
  coordinator: "Emergency Coordinator",
  case_manager: "Case Manager",
  logistics_manager: "Logistics Manager",
  shelter_admin: "Shelter Administrator",
  volunteer_coordinator: "Volunteer Coordinator",
  volunteer: "Registered Volunteer",
  donor: "Verified Donor",
  partner_officer: "Partner Officer",
  admin: "System Administrator",
};

export default function ProfileDropdown({ className = "" }: ProfileDropdownProps) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { user, logout } = useGoogleCitizen();

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Check if user has an approved volunteer application in local storage/cache
  const hasApprovedVolunteerApp = useMemo(() => {
    if (typeof window === "undefined" || !user?.email) return false;
    try {
      const raw = window.localStorage.getItem("sl_dms_volunteer_applications_cache");
      if (raw) {
        const list = JSON.parse(raw);
        return (
          Array.isArray(list) &&
          list.some(
            (a: any) =>
              a.email?.toLowerCase() === user.email.toLowerCase() && a.status === "approved"
          )
        );
      }
    } catch {}
    return false;
  }, [user]);

  // Strictly resolve the user's primary assigned staff role
  const primaryRole = useMemo<Role>(() => {
    if (!user) return "citizen";
    const normEmail = (user.email || "").toLowerCase().trim();
    if (normEmail === "admincrisissl@gmail.com") return "admin";
    if (
      normEmail === "coordinatorcrisisl@gmail.com" ||
      normEmail === "coordinatorcrisissl@gmail.com" ||
      normEmail === "chamathgayanasara1234@gmail.com"
    ) {
      return "coordinator";
    }
    if (normEmail === "logisticscrisissl@gmail.com") return "logistics_manager";
    if (normEmail === "adminshelter@gmail.com") return "shelter_admin";
    if (normEmail === "volunteerscrisis@gmail.com") return "volunteer_coordinator";
    if (normEmail === "casemanagercrisis@gmail.com") return "case_manager";
    if (normEmail === "volunteercrisissl@gmail.com") return "volunteer";
    if (normEmail === "donorcrisis@gmail.com") return "donor";
    if (normEmail === "sacheeranimesh@gmail.com") return "citizen";
    return normalizeRole(user.role);
  }, [user]);

  if (!user) {
    return (
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:border-blue-300 hover:text-[#005288] transition"
      >
        <span>Sign in</span>
        <span>→</span>
      </Link>
    );
  }

  const roleLabel = ROLE_DISPLAY[primaryRole] || "Authorized User";
  const isStaff = primaryRole !== "citizen";

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Trigger Button with User Avatar & Role Badge */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 p-1 pl-1.5 sm:px-3 sm:py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 transition shadow-xs cursor-pointer group"
        title={`${user.fullName} (${user.email})`}
        aria-expanded={open}
      >
        <img
          src={
            user.picture ||
            "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces"
          }
          alt={user.fullName}
          className="h-8 w-8 sm:h-9 sm:w-9 rounded-full object-cover ring-2 ring-[#005288]"
          referrerPolicy="no-referrer"
        />
        <div className="hidden sm:flex flex-col text-left mr-0.5 max-w-[130px] md:max-w-[160px]">
          <span className="text-xs font-bold text-slate-800 leading-tight truncate">
            {user.fullName}
          </span>
          <span className="text-[10px] font-semibold text-emerald-600 leading-none truncate">
            {roleLabel} ✓
          </span>
        </div>
        <svg
          className={`w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-transform ${
            open ? "rotate-180" : ""
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dynamic Profile Dropdown Menu */}
      {open && (
        <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white p-3.5 shadow-2xl border border-slate-200 z-50 animate-fade-in text-slate-800">
          {/* User Profile Header */}
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <img
              src={
                user.picture ||
                "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces"
              }
              alt={user.fullName}
              className="h-10 w-10 rounded-full object-cover ring-2 ring-[#005288] shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-900 truncate">{user.fullName}</p>
              <p className="text-[11px] text-slate-500 font-mono truncate">{user.email}</p>
              <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                <span className="inline-block rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[9px] font-bold text-emerald-700 truncate">
                  {roleLabel}
                </span>
                <span className="inline-block rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[9px] font-bold text-[#005288]">
                  Sri Lankan Citizen
                </span>
              </div>
            </div>
          </div>

          <div className="py-2.5 space-y-2 text-xs">
            {/* ── Universal Citizen Access: EVERY USER IS A CITIZEN ── */}
            <div>
              <p className="px-1 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Citizen Relief & Distress Desk
              </p>
              <Link
                href="/portal"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-blue-50/80 hover:bg-blue-100 text-[#005288] transition font-bold border border-blue-200/90 shadow-2xs group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-base shrink-0">🙋</span>
                  <div className="min-w-0">
                    <span className="block text-xs font-extrabold text-[#005288] leading-tight truncate">
                      Citizen Emergency Desk
                    </span>
                    <span className="block text-[10px] font-normal text-slate-500 truncate">
                      Submit flood rescue, food & medical aid, shelter locator
                    </span>
                  </div>
                </div>
                <span className="text-[10px] uppercase tracking-wider text-[#005288] font-black group-hover:translate-x-0.5 transition-transform shrink-0 ml-1">
                  Open →
                </span>
              </Link>
            </div>

            {/* ── Operational Workspaces (For Authorized Staff & Roles) ── */}
            {isStaff && (
              <div>
                <p className="px-1 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Assigned Duty Console
                </p>

                {/* Emergency Coordinator */}
                {primaryRole === "coordinator" && (
                  <div className="space-y-1">
                    <Link
                      href="/dashboard/coordinator"
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 transition font-bold border border-slate-200/80 group"
                    >
                      <span className="flex items-center gap-2">
                        <span>⚡</span>
                        <span>Emergency Coordinator Desk</span>
                      </span>
                      <span className="text-[10px] font-black text-[#005288] group-hover:translate-x-0.5 transition-transform">
                        Switch →
                      </span>
                    </Link>
                    <Link
                      href="/dashboard"
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between px-3 py-1.5 rounded-xl hover:bg-slate-100 text-slate-600 transition font-medium"
                    >
                      <span className="flex items-center gap-2">
                        <span>🎯</span>
                        <span>Incident Command Centre</span>
                      </span>
                      <span className="text-[10px] text-slate-400 font-bold">→</span>
                    </Link>
                  </div>
                )}

                {/* Volunteer Coordinator */}
                {primaryRole === "volunteer_coordinator" && (
                  <Link
                    href="/dashboard/volunteers"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-indigo-50/80 hover:bg-indigo-100 text-indigo-900 transition font-bold border border-indigo-200/80 group"
                  >
                    <span className="flex items-center gap-2">
                      <span>🧑‍🚒</span>
                      <span>Volunteer Deployment & Roster</span>
                    </span>
                    <span className="text-[10px] font-black text-indigo-700 group-hover:translate-x-0.5 transition-transform">
                      Switch →
                    </span>
                  </Link>
                )}

                {/* Shelter Administrator */}
                {primaryRole === "shelter_admin" && (
                  <Link
                    href="/dashboard/shelters"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-teal-50/80 hover:bg-teal-100 text-teal-900 transition font-bold border border-teal-200/80 group"
                  >
                    <span className="flex items-center gap-2">
                      <span>🏠</span>
                      <span>Approved Shelters Operations</span>
                    </span>
                    <span className="text-[10px] font-black text-teal-700 group-hover:translate-x-0.5 transition-transform">
                      Switch →
                    </span>
                  </Link>
                )}

                {/* Logistics Manager */}
                {primaryRole === "logistics_manager" && (
                  <Link
                    href="/dashboard/resources"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-purple-50/80 hover:bg-purple-100 text-purple-900 transition font-bold border border-purple-200/80 group"
                  >
                    <span className="flex items-center gap-2">
                      <span>📦</span>
                      <span>Resources & Warehouses</span>
                    </span>
                    <span className="text-[10px] font-black text-purple-700 group-hover:translate-x-0.5 transition-transform">
                      Switch →
                    </span>
                  </Link>
                )}

                {/* Volunteer */}
                {(primaryRole === "volunteer" || hasApprovedVolunteerApp) && (
                  <Link
                    href="/volunteer"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 transition font-bold border border-emerald-200/80 group"
                  >
                    <span className="flex items-center gap-2">
                      <span>🧑‍🚒</span>
                      <span>Volunteer Hub & Field Tasks</span>
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-emerald-700 font-black group-hover:translate-x-0.5 transition-transform">
                      Switch →
                    </span>
                  </Link>
                )}

                {/* Donor */}
                {primaryRole === "donor" && (
                  <Link
                    href="/donor"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 transition font-bold border border-amber-200/80 group"
                  >
                    <span className="flex items-center gap-2">
                      <span>💛</span>
                      <span>Donor Dashboard & Impact</span>
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-amber-700 font-black group-hover:translate-x-0.5 transition-transform">
                      Switch →
                    </span>
                  </Link>
                )}

                {/* System Admin */}
                {primaryRole === "admin" && (
                  <div className="space-y-1">
                    <Link
                      href="/dashboard/admin"
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-900 transition font-bold border border-rose-200/80 group"
                    >
                      <span className="flex items-center gap-2">
                        <span>⚙️</span>
                        <span>System Administration & RBAC</span>
                      </span>
                      <span className="text-[10px] text-rose-700 font-black group-hover:translate-x-0.5 transition-transform">
                        Switch →
                      </span>
                    </Link>
                    <Link
                      href="/dashboard"
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between px-3 py-1.5 rounded-xl hover:bg-slate-100 text-slate-600 transition font-medium"
                    >
                      <span className="flex items-center gap-2">
                        <span>🎯</span>
                        <span>Incident Command Centre</span>
                      </span>
                      <span className="text-[10px] text-slate-400 font-bold">→</span>
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Quick public shortcuts */}
            <div className="pt-2 border-t border-slate-100 space-y-0.5">
              <Link
                href="/inquiries"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-50 transition"
              >
                <span>🆘</span>
                <span>Submit Assistance Inquiry</span>
              </Link>
              <Link
                href="/dashboard/map"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-50 transition"
              >
                <span>🗺️</span>
                <span>Weather Radar & Crisis Map</span>
              </Link>
            </div>
          </div>

          {/* Sign Out Button */}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                logout();
                setOpen(false);
              }}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 text-xs font-bold transition cursor-pointer"
            >
              <span>🚪</span>
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

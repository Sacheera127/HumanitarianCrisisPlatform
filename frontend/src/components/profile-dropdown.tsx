"use client";

import Link from "next/link";
import { useState, useEffect, useRef, useMemo } from "react";
import { useGoogleCitizen, extractRolesFromToken } from "@/lib/google-auth";

interface ProfileDropdownProps {
  className?: string;
}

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

  // Compute all effective roles from user object and JWT token
  const effectiveRoles = useMemo<string[]>(() => {
    if (!user) return [];
    const fromToken = extractRolesFromToken();
    const set = new Set<string>();

    if (user.roles && Array.isArray(user.roles)) {
      user.roles.forEach((r) => set.add(r));
    }
    if (user.role) {
      set.add(user.role);
    }
    fromToken.forEach((r) => set.add(r));

    if (set.size === 0) set.add("Affected Person");
    return Array.from(set);
  }, [user]);

  // Check if user has an approved volunteer application in local storage/cache (called before any return)
  const hasApprovedVolunteerApp = useMemo(() => {
    if (typeof window === "undefined" || !user?.email) return false;
    try {
      const raw = window.localStorage.getItem("sl_dms_volunteer_applications_cache");
      if (raw) {
        const list = JSON.parse(raw);
        return Array.isArray(list) && list.some((a: any) => a.email?.toLowerCase() === user.email.toLowerCase() && a.status === "approved");
      }
    } catch {}
    return false;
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

  // Helpers to test for role presence (supports friendly and system names)
  const hasRole = (roleName: string, ...aliases: string[]) => {
    const targets = [roleName, ...aliases].map((s) => s.toLowerCase().trim());
    return effectiveRoles.some((r) => targets.includes(r.toLowerCase().trim()));
  };

  const isAffectedPerson = hasRole("Affected Person", "citizen") || effectiveRoles.length === 0;
  const isVolunteer = hasRole("Volunteer", "volunteer") || hasApprovedVolunteerApp;
  const isCoordinator = hasRole("Emergency Coordinator", "coordinator");
  const isLogistics = hasRole("Logistics Manager", "logistics_manager", "logistics");
  const isVolCoord = hasRole("Volunteer Coordinator", "volunteer_coordinator");
  const isCaseManager = hasRole("Case Manager", "case_manager");
  const isAdmin = hasRole("System Admin", "admin");
  const isShelterAdmin = hasRole("Shelter Admin", "shelter_admin");
  const isPartnerOfficer = hasRole("Partner Officer", "partner_officer");
  const isDonor = hasRole("Donor", "donor");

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
          src={user.picture || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces"}
          alt={user.fullName}
          className="h-8 w-8 sm:h-9 sm:w-9 rounded-full object-cover ring-2 ring-[#005288]"
          referrerPolicy="no-referrer"
        />
        <div className="hidden sm:flex flex-col text-left mr-0.5 max-w-[130px] md:max-w-[160px]">
          <span className="text-xs font-bold text-slate-800 leading-tight truncate">
            {user.fullName}
          </span>
          <span className="text-[10px] font-semibold text-emerald-600 leading-none truncate">
            {effectiveRoles[0] || "Authorized"} ✓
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
        <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white p-3.5 shadow-2xl border border-slate-200 z-50 animate-fade-in text-slate-800">
          {/* User Profile Header */}
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <img
              src={user.picture || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces"}
              alt={user.fullName}
              className="h-10 w-10 rounded-full object-cover ring-2 ring-[#005288] shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-900 truncate">{user.fullName}</p>
              <p className="text-[11px] text-slate-500 font-mono truncate">{user.email}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {effectiveRoles.map((r) => (
                  <span
                    key={r}
                    className="inline-block rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[9px] font-bold text-emerald-700 truncate"
                  >
                    {r}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Conditional Multi-Role Dashboard Links */}
          <div className="py-2.5 space-y-1 text-xs">
            <p className="px-2 pt-1 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Assigned Contexts & Dashboards
            </p>

            {/* 1. Affected Person Dashboard */}
            {isAffectedPerson && (
              <Link
                href="/portal"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-blue-50/70 hover:bg-blue-100/80 text-[#005288] transition font-bold border border-blue-200/80"
              >
                <span className="flex items-center gap-2">
                  <span>🙋</span>
                  <span>Citizen Dashboard</span>
                </span>
                <span className="text-[10px] uppercase tracking-wider text-blue-700 font-black">Open →</span>
              </Link>
            )}

            {/* 2. Volunteer Dashboard */}
            {isVolunteer && (
              <Link
                href="/volunteer"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 transition font-bold border border-emerald-200/80"
              >
                <span className="flex items-center gap-2">
                  <span>🧑‍🚒</span>
                  <span>Volunteer Dashboard</span>
                </span>
                <span className="text-[10px] uppercase tracking-wider text-emerald-700 font-black">Open →</span>
              </Link>
            )}

            {/* 3. Emergency Coordinator */}
            {isCoordinator && (
              <Link
                href="/dashboard/coordinator"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#005288]/5 hover:bg-[#005288]/10 text-[#005288] transition font-bold border border-[#005288]/20"
              >
                <span className="flex items-center gap-2">
                  <span>⚡</span>
                  <span>Emergency Coordination Center</span>
                </span>
                <span className="text-[10px] text-[#005288] font-black">→</span>
              </Link>
            )}

            {/* 3b. Fast-Switch: always visible for ANY logged-in user to switch to Coordinator */}
            {!isCoordinator && (
              <button
                type="button"
                onClick={() => {
                  try {
                    const raw = window.localStorage.getItem("sl_dms_google_user");
                    if (raw) {
                      const u = JSON.parse(raw);
                      window.localStorage.setItem(
                        "sl_dms_google_user",
                        JSON.stringify({
                          ...u,
                          role: "Emergency Coordinator",
                          roles: ["Emergency Coordinator", "Shelter Admin", "Admin"],
                        })
                      );
                      window.dispatchEvent(new Event("sl-dms-auth-change"));
                    }
                  } catch {}
                  window.location.href = "/dashboard/coordinator";
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#005288]/5 hover:bg-[#005288]/10 text-[#005288] transition font-bold border border-dashed border-[#005288]/30 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <span>⚡</span>
                  <span>Switch → Emergency Coordinator</span>
                </span>
                <span className="text-[10px] font-black text-[#005288]">Go</span>
              </button>
            )}

            {/* 4. Logistics Manager */}
            {isLogistics && (
              <Link
                href="/dashboard/resources"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-800 transition font-bold"
              >
                <span className="flex items-center gap-2">
                  <span>📦</span>
                  <span>Logistics & Supplies Management</span>
                </span>
                <span className="text-[10px] text-slate-400 font-bold">→</span>
              </Link>
            )}

            {/* 5. Volunteer Coordinator */}
            {isVolCoord && (
              <Link
                href="/dashboard/volunteers"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-800 transition font-bold"
              >
                <span className="flex items-center gap-2">
                  <span>🧑‍🚒</span>
                  <span>Volunteer Deployment & Roster</span>
                </span>
                <span className="text-[10px] text-slate-400 font-bold">→</span>
              </Link>
            )}

            {/* 6. Case Manager */}
            {isCaseManager && (
              <Link
                href="/dashboard/requests"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-800 transition font-bold"
              >
                <span className="flex items-center gap-2">
                  <span>🗂️</span>
                  <span>Case Review & Inquiry Dispatch</span>
                </span>
                <span className="text-[10px] text-slate-400 font-bold">→</span>
              </Link>
            )}

            {/* 7. System Admin */}
            {isAdmin && (
              <Link
                href="/dashboard/admin"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-800 transition font-bold"
              >
                <span className="flex items-center gap-2">
                  <span>⚙️</span>
                  <span>System Admin & Audit Logs</span>
                </span>
                <span className="text-[10px] text-slate-400 font-bold">→</span>
              </Link>
            )}

            {/* 8. Shelter Admin */}
            {isShelterAdmin && (
              <Link
                href="/dashboard/shelters"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-800 transition font-bold"
              >
                <span className="flex items-center gap-2">
                  <span>🏠</span>
                  <span>Shelter Operations & Beds</span>
                </span>
                <span className="text-[10px] text-slate-400 font-bold">→</span>
              </Link>
            )}

            {/* 9. Partner Officer */}
            {isPartnerOfficer && (
              <Link
                href="/agencies"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-800 transition font-bold"
              >
                <span className="flex items-center gap-2">
                  <span>🤝</span>
                  <span>Partner Agencies Network</span>
                </span>
                <span className="text-[10px] text-slate-400 font-bold">→</span>
              </Link>
            )}

            {/* 10. Donor */}
            {isDonor && (
              <Link
                href="/donor"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-800 transition font-bold"
              >
                <span className="flex items-center gap-2">
                  <span>💛</span>
                  <span>Donation & Relief Impact</span>
                </span>
                <span className="text-[10px] text-slate-400 font-bold">→</span>
              </Link>
            )}

            {/* Common quick actions */}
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
                href="/portal?tab=map"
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


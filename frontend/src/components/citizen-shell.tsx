"use client";

import { useState, useEffect, type ReactNode } from "react";
import { useGoogleCitizen } from "@/lib/google-auth";
import CitizenSidebar, { type CitizenSidebarTab } from "./citizen/citizen-sidebar";
import CitizenTopNav from "./citizen/citizen-top-nav";

export type CitizenTabKey =
  | "dashboard"
  | "incidents"
  | "requests"
  | "weather"
  | "shelters"
  | "resources"
  | "reports"
  | "settings"
  | "inquiries"
  | "new"
  | "map"
  | "volunteers";

interface CitizenShellProps {
  activeTab?: CitizenTabKey;
  onTabChange?: (tab: CitizenTabKey) => void;
  title?: string;
  subtitle?: string;
  activeCount?: number;
  coords?: { lat: number; lng: number };
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  onNewRequestClick?: () => void;
  isVolunteerApproved?: boolean;
  children: ReactNode;
}

export default function CitizenShell({
  activeTab = "dashboard",
  onTabChange,
  activeCount = 0,
  searchQuery = "",
  onSearchChange = () => {},
  onNewRequestClick,
  isVolunteerApproved = false,
  children,
}: CitizenShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user: citizenUser, logout } = useGoogleCitizen();

  // Normalize active tab to one of the 8 sidebar tabs
  const normalizeTab = (tab: CitizenTabKey): CitizenSidebarTab => {
    if (tab === "inquiries") return "requests";
    if (tab === "new") return "requests";
    if (tab === "map") return "weather";
    if (tab === "volunteers") return "resources";
    return tab;
  };

  const currentSidebarTab = normalizeTab(activeTab);

  // Close mobile drawer on desktop resize
  useEffect(() => {
    function handleResize() {
      if (window.innerWidth >= 1024) setMobileOpen(false);
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="flex min-h-screen bg-[#F5F7FA] font-sans antialiased text-[#172033]" suppressHydrationWarning>
      {/* ── Left Sidebar (Dark Navy #0F1B2D) ── */}
      <CitizenSidebar
        activeTab={currentSidebarTab}
        onTabChange={(t) => {
          if (onTabChange) onTabChange(t);
        }}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        citizenUser={citizenUser}
        onLogout={logout}
        activeRequestsCount={activeCount}
        isVolunteerApproved={isVolunteerApproved}
      />

      {/* ── Main Content Area ── */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        {/* Top Navigation */}
        <CitizenTopNav
          onOpenMobile={() => setMobileOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          citizenUser={citizenUser}
          onLogout={logout}
          onNewRequestClick={onNewRequestClick}
          isVolunteerApproved={isVolunteerApproved}
        />

        {/* Page Content Body */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

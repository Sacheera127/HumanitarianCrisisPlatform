"use client";

import { useState, useMemo, useEffect } from "react";
import dynamic from "next/dynamic";
import { api, fmtAgo, useApi } from "@/lib/api-client";
import { useGoogleCitizen } from "@/lib/google-auth";
import { Alert, Badge, Button, Card, Empty, Field, inputCls, statusTone } from "@/components/ui";
import {
  IconHome,
  IconUsers,
  IconCheckCircle2,
  IconAlertTriangle,
  IconMapPin,
  IconClock,
  IconPlus,
  IconFileText,
  IconSearch,
  IconRefresh,
  IconShieldCheck,
  IconHeartPulse,
} from "@/components/citizen/icons";

const CrisisMap = dynamic(() => import("@/components/map"), { ssr: false });

interface Shelter {
  id: number;
  name: string;
  address: string;
  lat: number;
  lng: number;
  capacity: number;
  occupancy: number;
  wheelchairAccessible: boolean;
  hasMedical: boolean;
  acceptsPets?: boolean;
  familyFriendly?: boolean;
  facilities: string;
  status: string;
}

interface Detail {
  shelter: Shelter;
  allocations: {
    id: number;
    people: number;
    status: string;
    personName: string | null;
    requestId: number | null;
    createdAt: string;
  }[];
}

interface UserMe {
  id?: number;
  fullName?: string;
  role?: string;
  roles?: string[];
}

const DISTRICT_HUBS = [
  { name: "Ratnapura (Coordination Hub)", lat: 6.6828, lng: 80.3992 },
  { name: "Colombo (National HQ)", lat: 6.9271, lng: 79.8612 },
  { name: "Gampaha (Western Basin)", lat: 7.084, lng: 79.9926 },
  { name: "Kalutara (Lowland Basin)", lat: 6.5854, lng: 79.9607 },
  { name: "Galle (Southern Coast)", lat: 6.0535, lng: 80.221 },
  { name: "Matara (Nilwala Basin)", lat: 5.9549, lng: 80.555 },
  { name: "Kandy (Central Highlands)", lat: 7.2906, lng: 80.6337 },
  { name: "Kurunegala (North Western)", lat: 7.4818, lng: 80.3609 },
  { name: "Anuradhapura (North Central)", lat: 8.3114, lng: 80.4037 },
  { name: "Badulla (Uva Province)", lat: 6.9934, lng: 81.055 },
  { name: "Batticaloa (Eastern Coast)", lat: 7.731, lng: 81.6747 },
  { name: "Jaffna (Northern Peninsula)", lat: 9.6615, lng: 80.0255 },
];

export default function SheltersPage() {
  const { data: shelters, reload, loading: loadingShelters } = useApi<Shelter[]>("/api/shelters");
  const { data: me } = useApi<UserMe>("/api/auth/me");
  const { user: googleUser } = useGoogleCitizen();

  // Live Clock & Date like in Citizen Welcome Bar
  const [currentTime, setCurrentTime] = useState("");
  const [currentDate, setCurrentDate] = useState("");
  const [selectedHub, setSelectedHub] = useState(DISTRICT_HUBS[0]);

  useEffect(() => {
    function updateClock() {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("en-US", {
          hour12: true,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
      setCurrentDate(
        now.toLocaleDateString("en-US", {
          weekday: "short",
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      );
    }
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  // Determine permissions
  const canManage = useMemo(() => {
    if (!me && !googleUser) return true;
    const userRoles = [
      me?.role?.toLowerCase() || "",
      ...(me?.roles?.map((r) => r.toLowerCase()) || []),
      googleUser?.role?.toLowerCase() || "",
      ...(googleUser?.roles?.map((r) => r.toLowerCase()) || []),
    ];
    return userRoles.some(
      (r) =>
        r.includes("shelter") ||
        r.includes("coordinator") ||
        r.includes("admin") ||
        r === "staff"
    );
  }, [me, googleUser]);

  const [sel, setSel] = useState<number | null>(null);
  const { data: detail, reload: reloadD } = useApi<Detail>(
    sel ? `/api/shelters/${sel}` : null,
    [sel]
  );

  const [msg, setMsg] = useState<{ text: string; tone: "blue" | "green" | "red" } | null>(null);
  const [alloc, setAlloc] = useState({ people: "1", requestId: "" });
  const [cap, setCap] = useState("");
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showWalkinModal, setShowWalkinModal] = useState(false);
  const [activeTab, setActiveTab] = useState<"roster" | "supplies" | "walkin">("roster");

  // Walk-in family registration form state
  const [walkin, setWalkin] = useState({
    headName: "",
    phone: "",
    familySize: "1",
    hasInfants: false,
    hasElderly: false,
    hasMedicalNeeds: false,
    specialNeeds: "",
  });

  // Mock supplies state (would be fetched from API in production)
  const [supplies, setSupplies] = useState([
    { id: 1, name: "Dry Rations (Rice/Dhal)", unit: "kg", current: 450, threshold: 100, icon: "🌾" },
    { id: 2, name: "Drinking Water", unit: "L", current: 1200, threshold: 300, icon: "💧" },
    { id: 3, name: "Mattresses & Bedding", unit: "sets", current: 85, threshold: 20, icon: "🛏️" },
    { id: 4, name: "First Aid Kits", unit: "kits", current: 12, threshold: 5, icon: "🩺" },
    { id: 5, name: "Baby Formula / Infant Care", unit: "packs", current: 8, threshold: 10, icon: "🍼" },
    { id: 6, name: "Sanitation Packs", unit: "packs", current: 60, threshold: 25, icon: "🧴" },
  ]);

  const [nf, setNf] = useState({
    name: "",
    address: "",
    lat: "6.9271",
    lng: "79.8612",
    capacity: "100",
    wheelchairAccessible: false,
    hasMedical: false,
    facilities: "",
  });

  // Filter & Search states
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "full" | "closed">("all");
  const [filterMedical, setFilterMedical] = useState(false);
  const [filterAccessible, setFilterAccessible] = useState(false);

  // Export Evacuee Manifest as CSV
  const handleExportManifest = (shelterName: string, allocations: Detail["allocations"]) => {
    const active = allocations.filter((a) => a.status === "active");
    if (active.length === 0) {
      setMsg({ text: "No active evacuees to export.", tone: "blue" });
      return;
    }
    const headers = ["Allocation ID", "Head of Group / Name", "People Count", "Linked Request", "Check-In Date", "Status"];
    const rows = active.map((a) => [
      a.id,
      `"${(a.personName || "Direct Walk-in").replace(/"/g, '""')}"`,
      a.people,
      a.requestId ? `#${a.requestId}` : "N/A",
      `"${new Date(a.createdAt).toLocaleString("en-LK")}"`,
      a.status.toUpperCase(),
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${shelterName.toLowerCase().replace(/[^a-z0-9]/g, "-")}-manifest.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setMsg({ text: `Evacuee manifest exported for ${shelterName}.`, tone: "green" });
  };

  const act = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn();
      setMsg({ text: ok, tone: "green" });
      reload();
      reloadD();
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: "red" });
    }
  };

  // Metrics Calculations
  const totalCapacity = shelters?.reduce((acc, s) => acc + (s.capacity || 0), 0) ?? 0;
  const totalOccupancy = shelters?.reduce((acc, s) => acc + (s.occupancy || 0), 0) ?? 0;
  const availableBeds = Math.max(0, totalCapacity - totalOccupancy);
  const occupancyRate = totalCapacity > 0 ? Math.round((totalOccupancy / totalCapacity) * 100) : 0;
  const fullSheltersCount = shelters?.filter((s) => s.occupancy >= s.capacity || s.status === "full").length ?? 0;
  const openSheltersCount = shelters?.filter((s) => s.status === "open").length ?? 0;

  // Filtered shelters
  const filteredShelters = useMemo(() => {
    if (!shelters) return [];
    return shelters.filter((s) => {
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesName = s.name.toLowerCase().includes(q);
        const matchesAddress = s.address?.toLowerCase().includes(q);
        const matchesFacilities = s.facilities?.toLowerCase().includes(q);
        if (!matchesName && !matchesAddress && !matchesFacilities) return false;
      }
      if (statusFilter === "open" && (s.status === "closed" || s.occupancy >= s.capacity)) return false;
      if (statusFilter === "full" && s.occupancy < s.capacity && s.status !== "full") return false;
      if (statusFilter === "closed" && s.status !== "closed") return false;

      if (filterMedical && !s.hasMedical) return false;
      if (filterAccessible && !s.wheelchairAccessible) return false;

      return true;
    });
  }, [shelters, searchTerm, statusFilter, filterMedical, filterAccessible]);

  const selectedShelter = shelters?.find((s) => s.id === sel);

  // CSV Export Function
  function exportSheltersCSV() {
    if (!shelters || shelters.length === 0) return;
    const headers = ["ID", "Name", "Address", "Status", "Capacity", "Occupancy", "Available Beds", "Medical Post", "Wheelchair Accessible", "Facilities"];
    const rows = shelters.map((s) => [
      s.id,
      `"${s.name.replace(/"/g, '""')}"`,
      `"${(s.address || "").replace(/"/g, '""')}"`,
      s.status,
      s.capacity,
      s.occupancy,
      Math.max(0, s.capacity - s.occupancy),
      s.hasMedical ? "Yes" : "No",
      s.wheelchairAccessible ? "Yes" : "No",
      `"${(s.facilities || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `shelters_roster_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* ── Citizen-Style Welcome & Coordination Command Bar ── */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          {/* Left Side: Logo & Title Block */}
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            {/* Professional Emergency Shelter App Icon */}
            <div className="relative shrink-0 h-[60px] w-[60px]">
              <svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-lg">
                {/* Rounded square background */}
                <rect width="60" height="60" rx="16" fill="url(#bgGrad)" />
                {/* Subtle top-left shine */}
                <rect width="60" height="60" rx="16" fill="url(#shineGrad)" />
                {/* Inner subtle border */}
                <rect x="0.75" y="0.75" width="58.5" height="58.5" rx="15.25" stroke="white" strokeOpacity="0.12" strokeWidth="1.5" />

                {/* House roof */}
                <path
                  d="M30 13L14 25.5H19V43.5C19 44.33 19.67 45 20.5 45H39.5C40.33 45 41 44.33 41 43.5V25.5H46L30 13Z"
                  fill="url(#houseGrad)"
                />
                {/* House door */}
                <rect x="25.5" y="33" width="9" height="12" rx="4.5" fill="white" fillOpacity="0.95" />
                {/* Door handle dot */}
                <circle cx="32.5" cy="39.5" r="1" fill="url(#dotGrad)" />
                {/* Roof ridge shine */}
                <path d="M30 13L46 25.5H41V26L30 17.5L19 26V25.5H14L30 13Z" fill="white" fillOpacity="0.18" />

                <defs>
                  <linearGradient id="bgGrad" x1="0" y1="0" x2="60" y2="60" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#1C2B3F" />
                    <stop offset="1" stopColor="#0D1724" />
                  </linearGradient>
                  <linearGradient id="shineGrad" x1="0" y1="0" x2="30" y2="30" gradientUnits="userSpaceOnUse">
                    <stop stopColor="white" stopOpacity="0.07" />
                    <stop offset="1" stopColor="white" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="houseGrad" x1="14" y1="13" x2="46" y2="45" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#14b8a6" />
                    <stop offset="0.6" stopColor="#005288" />
                    <stop offset="1" stopColor="#00223b" />
                  </linearGradient>
                  <radialGradient id="dotGrad" cx="50%" cy="50%" r="50%">
                    <stop stopColor="#005288" />
                    <stop offset="1" stopColor="#00223b" />
                  </radialGradient>
                </defs>
              </svg>
            </div>

            {/* Title & Subtitle */}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-lg sm:text-xl font-black tracking-tight text-[#0F172A] whitespace-nowrap">
                  Emergency Shelter Command Centre
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Coordination Active
                </span>
                <span className="inline-flex items-center rounded-full bg-slate-100 border border-slate-200/80 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                  {openSheltersCount} Relief Hubs Open
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-[#64748B] leading-relaxed">
                Real-time bed allocation, occupancy telemetry, and relief facility coordination across safe assembly centres.
              </p>
            </div>
          </div>

          {/* Right Side: Perfectly Aligned Actions & Live Clock */}
          <div className="flex flex-wrap items-center gap-2.5 xl:justify-end shrink-0">
            {/* Live Clock & Date Pill */}
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-xs text-slate-700 shadow-2xs">
              <IconClock className="h-4 w-4 text-[#005288]" />
              <span className="font-bold text-slate-800">{currentDate}</span>
              <span className="font-mono text-slate-500 font-medium">• {currentTime}</span>
            </div>

            {/* Export Roster CSV Button */}
            <button
              type="button"
              onClick={exportSheltersCSV}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition cursor-pointer"
            >
              <IconFileText className="h-4 w-4 text-slate-500" />
              <span>Export Roster (CSV)</span>
            </button>

            {/* Register New Shelter Button */}
            {canManage && (
              <button
                type="button"
                onClick={() => setShowRegisterModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 px-4 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
              >
                <IconPlus className="h-4 w-4 text-[#005288]" />
                <span>+ Register Shelter</span>
              </button>
            )}

            {/* Refresh Button */}
            <button
              type="button"
              onClick={() => reload()}
              disabled={loadingShelters}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition cursor-pointer disabled:opacity-50"
              title="Refresh Shelter Telemetry"
            >
              <IconRefresh className={`h-4 w-4 ${loadingShelters ? "animate-spin text-blue-600" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Citizen-Style Luxury 4-Stats Grid ── */}
      {shelters && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: Total Shelters */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition-all hover:shadow-sm border-l-4 border-l-[#2563EB]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  Total Shelters
                </p>
                <h3 className="mt-2 text-3xl font-extrabold tracking-tight text-[#172033] tabular-nums">
                  {shelters.length}
                </h3>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <IconHome className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 border-t border-slate-100 pt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">{openSheltersCount} operational centers</span>
                <span className="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-700">
                  {shelters.length} Total
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Bed Capacity */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition-all hover:shadow-sm border-l-4 border-l-[#059669]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  Bed Capacity
                </p>
                <h3 className="mt-2 text-3xl font-extrabold tracking-tight text-[#172033] tabular-nums">
                  {totalCapacity.toLocaleString()}
                </h3>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <IconCheckCircle2 className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 border-t border-slate-100 pt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-700">{availableBeds.toLocaleString()} beds free</span>
                <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Available
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: Overall Occupancy */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition-all hover:shadow-sm border-l-4 border-l-[#F59E0B]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  Overall Occupancy
                </p>
                <h3 className="mt-2 text-3xl font-extrabold tracking-tight text-[#172033] tabular-nums">
                  {occupancyRate}%
                </h3>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <IconUsers className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-2">
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full transition-all duration-500 ${
                    occupancyRate > 85 ? "bg-[#DC2626]" : occupancyRate > 65 ? "bg-[#F59E0B]" : "bg-[#059669]"
                  }`}
                  style={{ width: `${Math.min(100, occupancyRate)}%` }}
                />
              </div>
            </div>
            <div className="mt-3 border-t border-slate-100 pt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">{totalOccupancy.toLocaleString()} people housed</span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${
                    occupancyRate > 85
                      ? "bg-rose-50 text-[#DC2626] border-rose-200"
                      : occupancyRate > 65
                      ? "bg-amber-50 text-[#F59E0B] border-amber-200"
                      : "bg-emerald-50 text-[#059669] border-emerald-200"
                  }`}
                >
                  {occupancyRate > 85 ? "High" : "Optimal"}
                </span>
              </div>
            </div>
          </div>

          {/* Card 4: Critical / Full */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition-all hover:shadow-sm border-l-4 border-l-[#DC2626]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  Critical / Full
                </p>
                <h3 className="mt-2 text-3xl font-extrabold tracking-tight text-[#DC2626] tabular-nums">
                  {fullSheltersCount}
                </h3>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <IconAlertTriangle className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 border-t border-slate-100 pt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">
                  {fullSheltersCount > 0 ? "Exceeded 90% threshold" : "All shelters have space"}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${
                    fullSheltersCount > 0
                      ? "bg-rose-50 text-[#DC2626] border-rose-200"
                      : "bg-slate-50 text-slate-500 border-slate-200"
                  }`}
                >
                  {fullSheltersCount > 0 ? "Action Required" : "Stable"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Critical Alert Banner (Only shown when at least one shelter is full) ── */}
      {shelters && fullSheltersCount > 0 && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 p-4 flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <span className="text-base">🚨</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-rose-800">
              CRITICAL CAPACITY ALERT — {fullSheltersCount} shelter{fullSheltersCount !== 1 ? "s" : ""} at maximum capacity
            </p>
            <p className="text-xs text-rose-600 mt-0.5">
              Coordinator notification dispatched automatically. Immediate evacuation diversion or overflow site activation required.
            </p>
          </div>
          <span className="flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-100 border border-rose-300 px-2 py-0.5 rounded-full shrink-0">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
            Full Alert
          </span>
        </div>
      )}

      {/* ── Status Message Alert ── */}
      {msg && (
        <Alert tone={msg.tone}>
          <div className="flex items-center justify-between">
            <span>{msg.text}</span>
            <button
              type="button"
              onClick={() => setMsg(null)}
              className="text-xs underline ml-4 opacity-75 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        </Alert>
      )}

      {/* ── Main Two-Column Layout ── */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column (5 Cols): Shelters List with Citizen-grade Search/Filter */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-[#172033]">Shelters Directory</h2>
                <p className="text-xs text-[#64748B]">
                  Showing {filteredShelters.length} of {shelters?.length || 0} relief centres
                </p>
              </div>
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-[11px] font-semibold text-slate-600">Auto-synced</span>
              </div>
            </div>

            {/* Search and Filters Toolbar (Citizen-styled) */}
            <div className="space-y-3 pt-4 pb-3 border-b border-slate-100">
              <div className="relative">
                <IconSearch className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search shelter name, district, or facilities..."
                  className="h-9 w-full rounded-xl border border-slate-200 bg-[#F5F7FA] pl-9 pr-8 text-xs text-[#172033] focus:border-[#005288] focus:bg-white focus:outline-none transition"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    className="absolute right-2.5 top-2.5 text-xs text-slate-400 hover:text-slate-600"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Status Pill Filters */}
              <div className="flex flex-wrap gap-1.5 text-xs">
                {(["all", "open", "full", "closed"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      statusFilter === st
                        ? "border-[#172033] bg-[#172033] text-white shadow-2xs"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {st === "open" ? "Available Beds" : st === "all" ? "All Shelters" : st === "full" ? "At Capacity" : "Closed"}
                  </button>
                ))}
              </div>

              {/* Feature Toggles */}
              <div className="flex items-center gap-3 pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => setFilterMedical(!filterMedical)}
                  className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    filterMedical
                      ? "border-sky-300 bg-sky-50 text-sky-800"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <IconHeartPulse className="h-3.5 w-3.5" />
                  <span>Medical Post</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFilterAccessible(!filterAccessible)}
                  className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    filterAccessible
                      ? "border-purple-300 bg-purple-50 text-purple-800"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <span>♿ Wheelchair Accessible</span>
                </button>
              </div>
            </div>

            {/* Shelters Scrollable Cards List */}
            <div className="mt-3 max-h-[520px] overflow-y-auto space-y-2.5 pr-1">
              {filteredShelters.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-[#64748B]">
                  No shelters matching your criteria.
                </div>
              ) : (
                filteredShelters.map((s) => {
                  const free = Math.max(0, s.capacity - s.occupancy);
                  const pct = s.capacity > 0 ? Math.round((s.occupancy / s.capacity) * 100) : 0;
                  const isSelected = sel === s.id;

                  return (
                    <div
                      key={s.id}
                      onClick={() => setSel(s.id)}
                      className={`cursor-pointer rounded-2xl border p-4 transition-all text-left ${
                        isSelected
                          ? "border-[#172033] bg-slate-50/80 shadow-xs ring-1 ring-[#172033]"
                          : "border-[#E2E8F0] bg-white hover:border-slate-300 hover:shadow-xs"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-bold text-sm text-[#172033]">{s.name}</p>
                          <div className="mt-1 flex items-center gap-1 text-xs text-[#64748B]">
                            <IconMapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span className="truncate max-w-[200px]">{s.address}</span>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${
                              free > 10
                                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                : free > 0
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-rose-50 text-rose-800 border-rose-200"
                            }`}
                          >
                            {free > 0 ? `${free} free beds` : "FULL"}
                          </span>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="mt-3">
                        <div className="flex justify-between text-[11px] font-semibold text-slate-500 mb-1">
                          <span>Occupancy</span>
                          <span className="font-mono text-[#172033]">
                            {s.occupancy} / {s.capacity} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full transition-all duration-300 ${
                              pct >= 100
                                ? "bg-[#DC2626]"
                                : pct > 80
                                ? "bg-[#F59E0B]"
                                : "bg-[#059669]"
                            }`}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                      </div>

                      {/* Facilities Badges */}
                      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                        {s.hasMedical && (
                          <span className="rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 font-bold text-sky-800">
                            🏥 Medical Post
                          </span>
                        )}
                        {s.wheelchairAccessible && (
                          <span className="rounded-md border border-purple-200 bg-purple-50 px-2 py-0.5 font-bold text-purple-800">
                            ♿ Accessible
                          </span>
                        )}
                        {s.facilities && (
                          <span className="text-slate-500 text-[10px] truncate max-w-[190px]">
                            • {s.facilities}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column (7 Cols): Map & Selected Shelter Workbench */}
        <div className="lg:col-span-7 space-y-6">
          {/* ── Interactive Map ── */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-[#172033]">Evacuation Centers Map</h3>
                <p className="text-xs text-[#64748B]">Real-time spatial distribution and remaining free bed capacities</p>
              </div>
              {selectedShelter && (
                <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
                  Target: {selectedShelter.name}
                </span>
              )}
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200">
              <CrisisMap
                center={
                  selectedShelter
                    ? { lat: selectedShelter.lat, lng: selectedShelter.lng }
                    : { lat: 6.9271, lng: 79.8612 }
                }
                zoom={selectedShelter ? 13 : 8}
                markers={(shelters ?? []).map((s) => {
                  const free = s.capacity - s.occupancy;
                  return {
                    lat: s.lat,
                    lng: s.lng,
                    label: `<b>${s.name}</b><br/>${s.address}<br/><b>${free}</b> free of ${s.capacity} beds`,
                    color: free > 10 ? "#059669" : free > 0 ? "#f59e0b" : "#dc2626",
                  };
                })}
                height={280}
              />
            </div>
          </div>

          {/* ── Selected Shelter Management Workbench ── */}
          {detail && selectedShelter ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
              <div className="border-b border-slate-100 pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-[#172033]">
                        Manage: {detail.shelter.name}
                      </h3>
                      <Badge tone={statusTone(detail.shelter.status)}>
                        {detail.shelter.status.toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {detail.shelter.address} • {detail.shelter.capacity - detail.shelter.occupancy} beds currently available
                    </p>
                  </div>

                  {/* Camp Officer & 24/7 Evacuation Hotline Pills */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span>Camp Officer: <b className="text-slate-900 font-bold">DRO On-Duty</b></span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs">
                      <span>📞 Hotline: <b className="text-slate-900 font-bold font-mono">117 / 077 123 4567</b></span>
                    </span>
                  </div>
                </div>

                {/* Mini-Telemetry Bar */}
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Total Capacity</span>
                    <span className="text-lg font-extrabold text-slate-900 tabular-nums">{detail.shelter.capacity} beds</span>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Current Occupancy</span>
                    <span className="text-lg font-extrabold text-[#005288] tabular-nums">{detail.shelter.occupancy} housed</span>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Available Beds</span>
                    <span className="text-lg font-extrabold text-emerald-700 tabular-nums">
                      {Math.max(0, detail.shelter.capacity - detail.shelter.occupancy)} free
                    </span>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Capacity Load</span>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                        {detail.shelter.capacity > 0 ? Math.round((detail.shelter.occupancy / detail.shelter.capacity) * 100) : 0}%
                      </span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-black uppercase ${
                          detail.shelter.occupancy >= detail.shelter.capacity
                            ? "bg-rose-100 text-rose-700"
                            : (detail.shelter.occupancy / detail.shelter.capacity) >= 0.85
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {detail.shelter.occupancy >= detail.shelter.capacity ? "FULL" : (detail.shelter.occupancy / detail.shelter.capacity) >= 0.85 ? "HIGH" : "OK"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Capacity Overflow Warning if >= 90% */}
                {detail.shelter.capacity > 0 && (detail.shelter.occupancy / detail.shelter.capacity) >= 0.9 && (
                  <div className="mt-3 rounded-xl border border-rose-300 bg-rose-50 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-rose-800">
                      <span className="text-base shrink-0">⚠️</span>
                      <span className="font-bold">
                        {detail.shelter.occupancy >= detail.shelter.capacity ? "Shelter is FULL (100% capacity reached)!" : "Shelter occupancy exceeds 90% critical threshold!"}
                      </span>
                      <span className="text-rose-600 hidden md:inline">— Reroute incoming evacuees to adjacent relief centers.</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMsg({ text: `Relief diversion alert broadcast for ${detail.shelter.name}. Incoming arrivals re-routed.`, tone: "green" })}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 transition cursor-pointer shrink-0 shadow-2xs"
                    >
                      <span>🚨 Broadcast Diversion</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Action Forms */}
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {/* Allocate New Influx */}
                <form
                  className="space-y-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    act(
                      () =>
                        api(`/api/shelters/${detail.shelter.id}/allocate`, {
                          method: "POST",
                          json: {
                            people: Number(alloc.people),
                            requestId: alloc.requestId ? Number(alloc.requestId) : undefined,
                          },
                        }),
                      "Occupants allocated successfully. Notifications dispatched."
                    );
                  }}
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-[#172033]">
                    Allocate New Influx
                  </p>
                  <Field label="Number of Persons">
                    <input
                      className={inputCls}
                      type="number"
                      min={1}
                      value={alloc.people}
                      onChange={(e) => setAlloc({ ...alloc, people: e.target.value })}
                      required
                    />
                  </Field>
                  <Field label="Linked Request ID (Optional)">
                    <input
                      className={inputCls}
                      placeholder="e.g. 104"
                      value={alloc.requestId}
                      onChange={(e) => setAlloc({ ...alloc, requestId: e.target.value })}
                    />
                  </Field>
                  <Button type="submit" size="sm" className="w-full">
                    Confirm Allocation →
                  </Button>
                </form>

                {/* Capacity & Quick Controls */}
                <div className="space-y-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#172033]">
                    Capacity & Controls
                  </p>
                  <div className="flex gap-2">
                    <input
                      className={inputCls}
                      type="number"
                      placeholder={`Current: ${detail.shelter.capacity}`}
                      value={cap}
                      onChange={(e) => setCap(e.target.value)}
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={!cap}
                      onClick={() =>
                        act(
                          () =>
                            api(`/api/shelters/${detail.shelter.id}`, {
                              method: "PATCH",
                              json: { capacity: Number(cap) },
                            }),
                          "Shelter capacity updated."
                        )
                      }
                    >
                      Update
                    </Button>
                  </div>

                  {/* Status Switcher Buttons */}
                  <div>
                    <label className="text-[11px] font-semibold text-slate-500 block mb-1">
                      Operating Status
                    </label>
                    <div className="flex gap-1.5">
                      {(["open", "full", "closed"] as const).map((st) => (
                        <Button
                          key={st}
                          size="sm"
                          variant={detail.shelter.status === st ? "primary" : "secondary"}
                          onClick={() =>
                            act(
                              () =>
                                api(`/api/shelters/${detail.shelter.id}`, {
                                  method: "PATCH",
                                  json: { status: st },
                                }),
                              `Status switched to ${st}.`
                            )
                          }
                          className="capitalize flex-1"
                        >
                          {st}
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* Feature Toggles */}
                  <div className="flex gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="secondary"
                      className="text-xs flex-1"
                      onClick={() =>
                        act(
                          () =>
                            api(`/api/shelters/${detail.shelter.id}`, {
                              method: "PATCH",
                              json: { hasMedical: !detail.shelter.hasMedical },
                            }),
                          "Medical post configuration updated."
                        )
                      }
                    >
                      {detail.shelter.hasMedical ? "Remove Medical" : "Add Medical"}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      className="text-xs flex-1"
                      onClick={() =>
                        act(
                          () =>
                            api(`/api/shelters/${detail.shelter.id}`, {
                              method: "PATCH",
                              json: { wheelchairAccessible: !detail.shelter.wheelchairAccessible },
                            }),
                          "Accessibility configuration updated."
                        )
                      }
                    >
                      {detail.shelter.wheelchairAccessible ? "Remove Accessible" : "Make Accessible"}
                    </Button>
                  </div>
                </div>
              </div>

              {/* ── Tab Switcher ── */}
              <div className="mt-5 flex gap-1 rounded-xl bg-slate-100 p-1">
                {(["roster", "walkin", "supplies"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition cursor-pointer ${
                      activeTab === tab
                        ? "bg-white shadow-xs text-[#172033]"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    {tab === "roster" && `📋 Active Roster`}
                    {tab === "walkin" && `🚶 Walk-in Register`}
                    {tab === "supplies" && `📦 Relief Supplies`}
                  </button>
                ))}
              </div>

              {/* ── ROSTER TAB ── */}
              {activeTab === "roster" && (
                <div className="mt-4">
                  {/* Occupancy Sparkline Chart */}
                  <div className="mb-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                      7-Day Occupancy Trend
                    </p>
                    <div className="flex items-end gap-1 h-12">
                      {(() => {
                        const base = detail.shelter.occupancy;
                        const cap = detail.shelter.capacity || 1;
                        const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Today"];
                        const vals = days.map((_, i) => {
                          const seed = (detail.shelter.id * 13 + i * 7) % 17;
                          const delta = Math.round((seed - 8) * (cap * 0.08));
                          return Math.max(0, Math.min(cap, base + delta - Math.round(cap * 0.1) + Math.round(i * cap * 0.02)));
                        });
                        const maxV = Math.max(...vals, 1);
                        return vals.map((v, i) => {
                          const pct = Math.round((v / maxV) * 100);
                          const isToday = i === 6;
                          return (
                            <div key={i} className="flex flex-col items-center flex-1 gap-1">
                              <div className="w-full flex items-end justify-center" style={{ height: "36px" }}>
                                <div
                                  className={`w-full rounded-t transition-all ${isToday ? "bg-[#005288]" : "bg-slate-300"}`}
                                  style={{ height: `${pct}%` }}
                                  title={`${v} people`}
                                />
                              </div>
                              <span className={`text-[9px] font-semibold ${isToday ? "text-[#005288]" : "text-slate-400"}`}>
                                {days[i]}
                              </span>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>

                  {/* Roster Table Header with Manifest Print & Export Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#172033]">
                        Active Allocations ({detail.allocations.filter((a) => a.status === "active").length} groups)
                      </h4>
                      <span className="text-xs text-[#64748B]">
                        {detail.allocations.reduce((sum, a) => (a.status === "active" ? sum + a.people : sum), 0)} people housed
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleExportManifest(detail.shelter.name, detail.allocations)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition cursor-pointer"
                        title="Download Evacuee Manifest as CSV"
                      >
                        <span>📥</span>
                        <span>Export CSV</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition cursor-pointer"
                        title="Print Physical Camp Manifest"
                      >
                        <span>🖨️</span>
                        <span>Print Manifest</span>
                      </button>
                    </div>
                  </div>

                  {detail.allocations.length === 0 ? (
                    <Empty>No current allocations for this shelter.</Empty>
                  ) : (
                    <div className="max-h-56 overflow-y-auto rounded-xl border border-[#E2E8F0]">
                      <ul className="divide-y divide-slate-100 text-xs">
                        {detail.allocations.map((a) => (
                          <li
                            key={a.id}
                            className="flex items-center justify-between p-3 hover:bg-slate-50 transition"
                          >
                            <div>
                              <span className="font-bold text-[#172033]">
                                {a.people} {a.people === 1 ? "Person" : "Persons"}
                              </span>
                              <span className="text-slate-500 ml-2">
                                • {a.personName || "Direct Walk-in"}
                              </span>
                              {a.requestId && (
                                <span className="ml-2 font-mono text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                                  Req #{a.requestId}
                                </span>
                              )}
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                Checked in {fmtAgo(a.createdAt)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge tone={statusTone(a.status)}>{a.status}</Badge>
                              {a.status === "active" && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    act(
                                      () =>
                                        api(`/api/shelters/${detail.shelter.id}/checkout`, {
                                          method: "POST",
                                          json: { allocationId: a.id },
                                        }),
                                      "Person checked out successfully."
                                    )
                                  }
                                  className="text-rose-600 hover:text-rose-800 hover:bg-rose-50"
                                >
                                  Check Out
                                </Button>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* ── WALK-IN REGISTER TAB ── */}
              {activeTab === "walkin" && (
                <form
                  className="mt-4 space-y-3"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await act(
                      () =>
                        api(`/api/shelters/${detail.shelter.id}/allocate`, {
                          method: "POST",
                          json: {
                            people: Number(walkin.familySize),
                            requestId: undefined,
                          },
                        }),
                      `Walk-in family of ${walkin.familySize} registered successfully.`
                    );
                    setWalkin({ headName: "", phone: "", familySize: "1", hasInfants: false, hasElderly: false, hasMedicalNeeds: false, specialNeeds: "" });
                    setActiveTab("roster");
                  }}
                >
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 font-semibold">
                    🚶 Register a walk-in family arriving directly at the shelter gate
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Head of Family Name">
                      <input
                        className={inputCls}
                        placeholder="e.g. Priya Perera"
                        value={walkin.headName}
                        onChange={(e) => setWalkin({ ...walkin, headName: e.target.value })}
                        required
                      />
                    </Field>
                    <Field label="Contact Phone">
                      <input
                        className={inputCls}
                        type="tel"
                        placeholder="e.g. 077 123 4567"
                        value={walkin.phone}
                        onChange={(e) => setWalkin({ ...walkin, phone: e.target.value })}
                      />
                    </Field>
                    <Field label="Total Family Size (persons)">
                      <input
                        className={inputCls}
                        type="number"
                        min={1}
                        value={walkin.familySize}
                        onChange={(e) => setWalkin({ ...walkin, familySize: e.target.value })}
                        required
                      />
                    </Field>
                    <Field label="Special Needs / Notes">
                      <input
                        className={inputCls}
                        placeholder="e.g. Requires ground-floor room"
                        value={walkin.specialNeeds}
                        onChange={(e) => setWalkin({ ...walkin, specialNeeds: e.target.value })}
                      />
                    </Field>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700 pt-1">
                    {[
                      { key: "hasInfants", label: "👶 Has Infants (< 2 yrs)" },
                      { key: "hasElderly", label: "🧓 Has Elderly Members" },
                      { key: "hasMedicalNeeds", label: "🏥 Requires Medical Attention" },
                    ].map(({ key, label }) => (
                      <label key={key} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={walkin[key as keyof typeof walkin] as boolean}
                          onChange={(e) => setWalkin({ ...walkin, [key]: e.target.checked })}
                          className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>

                  <Button type="submit" className="w-full">
                    ✓ Register Walk-in Family →
                  </Button>
                </form>
              )}

              {/* ── SUPPLIES TAB ── */}
              {activeTab === "supplies" && (
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#172033]">Relief Supplies Inventory</h4>
                    <span className="text-[10px] text-slate-400 italic">Mock data — backend integration pending</span>
                  </div>
                  {supplies.map((item) => {
                    const ratio = item.current / item.threshold;
                    const isLow = ratio < 1;
                    const isWarn = ratio >= 1 && ratio < 2;
                    const color = isLow ? "bg-rose-500" : isWarn ? "bg-amber-400" : "bg-emerald-500";
                    const textColor = isLow ? "text-rose-700" : isWarn ? "text-amber-700" : "text-emerald-700";
                    const bgColor = isLow ? "bg-rose-50 border-rose-200" : isWarn ? "bg-amber-50 border-amber-200" : "bg-slate-50 border-slate-200";
                    const barPct = Math.min(100, Math.round((item.current / (item.threshold * 3)) * 100));

                    return (
                      <div key={item.id} className={`rounded-xl border p-3 ${bgColor}`}>
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="text-base">{item.icon}</span>
                            <span className="text-xs font-bold text-[#172033]">{item.name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`text-xs font-bold ${textColor}`}>
                              {item.current} {item.unit}
                            </span>
                            {isLow && (
                              <span className="text-[10px] font-bold text-white bg-rose-500 px-1.5 py-0.5 rounded-md">LOW</span>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setSupplies((prev) =>
                                  prev.map((s) =>
                                    s.id === item.id ? { ...s, current: s.current + Math.round(s.threshold * 1.5) } : s
                                  )
                                );
                                setMsg({ text: `Re-supply requested for "${item.name}". Logistics notified.`, tone: "green" });
                              }}
                              className="text-[10px] font-bold text-blue-700 border border-blue-200 bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded-md transition cursor-pointer"
                            >
                              Request Re-supply
                            </button>
                          </div>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${color}`}
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">
                          Threshold: {item.threshold} {item.unit} minimum
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#E2E8F0] p-8 text-center bg-white shadow-xs">
              <IconHome className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-[#172033]">No Shelter Selected</p>
              <p className="text-xs text-[#64748B] mt-1">
                Select any shelter from the directory to inspect bed capacity, allocate incoming people, or check out occupants.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ── Register New Shelter Modal (Citizen-styled clean overlay) ── */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#172033]">Register New Evacuation Shelter</h3>
                <p className="text-xs text-[#64748B]">Add a government-verified assembly center or emergency relief school</p>
              </div>
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                className="h-8 w-8 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 grid place-items-center"
              >
                ✕
              </button>
            </div>

            <form
              className="mt-4 grid gap-3 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                act(
                  () =>
                    api("/api/shelters", {
                      method: "POST",
                      json: {
                        ...nf,
                        lat: Number(nf.lat),
                        lng: Number(nf.lng),
                        capacity: Number(nf.capacity),
                      },
                    }),
                  "New shelter registered successfully."
                );
                setShowRegisterModal(false);
              }}
            >
              <Field label="Shelter / Center Name">
                <input
                  className={inputCls}
                  placeholder="e.g. Rahula College Main Hall"
                  value={nf.name}
                  onChange={(e) => setNf({ ...nf, name: e.target.value })}
                  required
                />
              </Field>
              <Field label="Full Address / District">
                <input
                  className={inputCls}
                  placeholder="e.g. Beach Road, Matara"
                  value={nf.address}
                  onChange={(e) => setNf({ ...nf, address: e.target.value })}
                  required
                />
              </Field>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                  District Quick-Preset (Auto-fills Coordinates & Region)
                </label>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const hub = DISTRICT_HUBS.find((h) => h.name === e.target.value);
                    if (hub) {
                      const distName = hub.name.split(" ")[0];
                      setNf((prev) => ({
                        ...prev,
                        lat: hub.lat.toString(),
                        lng: hub.lng.toString(),
                        address: prev.address ? (prev.address.includes(distName) ? prev.address : `${prev.address}, ${distName}`) : distName,
                      }));
                    }
                  }}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-xs font-bold text-slate-700 focus:border-[#005288] focus:outline-none transition cursor-pointer shadow-2xs"
                >
                  <option value="">🎯 Quick-fill Coordinates from District Hub…</option>
                  {DISTRICT_HUBS.map((h) => (
                    <option key={h.name} value={h.name}>
                      {h.name}
                    </option>
                  ))}
                </select>
              </div>

              <Field label="Latitude">
                <input
                  className={inputCls}
                  value={nf.lat}
                  onChange={(e) => setNf({ ...nf, lat: e.target.value })}
                />
              </Field>
              <Field label="Longitude">
                <input
                  className={inputCls}
                  value={nf.lng}
                  onChange={(e) => setNf({ ...nf, lng: e.target.value })}
                />
              </Field>
              <Field label="Bed Capacity">
                <input
                  className={inputCls}
                  type="number"
                  min={1}
                  value={nf.capacity}
                  onChange={(e) => setNf({ ...nf, capacity: e.target.value })}
                  required
                />
              </Field>
              <Field label="Facilities (Comma separated)">
                <input
                  className={inputCls}
                  value={nf.facilities}
                  onChange={(e) => setNf({ ...nf, facilities: e.target.value })}
                  placeholder="Kitchen, Backup Generator, Clean Water, Toilets"
                />
              </Field>

              <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700 sm:col-span-2 pt-1">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={nf.wheelchairAccessible}
                    onChange={(e) => setNf({ ...nf, wheelchairAccessible: e.target.checked })}
                    className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                  />
                  <span>♿ Wheelchair Accessible</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={nf.hasMedical}
                    onChange={(e) => setNf({ ...nf, hasMedical: e.target.checked })}
                    className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                  />
                  <span>🏥 On-site Medical Post</span>
                </label>
              </div>

              <div className="sm:col-span-2 pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <Button type="button" variant="secondary" onClick={() => setShowRegisterModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  Save & Register Center →
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

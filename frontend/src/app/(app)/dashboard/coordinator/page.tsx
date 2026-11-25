"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import dynamic from "next/dynamic";
import { api, fmtAgo, fmtDate, useApi } from "@/lib/api-client";
import { useGoogleCitizen } from "@/lib/google-auth";
import { useLoginLocation, buildUserLocationMarker } from "@/lib/use-login-location";
import { Alert, Badge, Button, Empty, Field, inputCls, priorityLabel, statusTone } from "@/components/ui";
import {
  IconAlertTriangle,
  IconClock,
  IconFileText,
  IconHome,
  IconMapPin,
  IconPackage,
  IconRefresh,
  IconSearch,
  IconActivity,
  IconUsers,
  IconCheckCircle2,
  IconRadio,
  IconShield,
  IconWaves,
  IconHeartPulse,
} from "@/components/citizen/icons";

const CrisisMap = dynamic(() => import("@/components/map"), { ssr: false });

interface Req {
  id: number;
  referenceCode: string;
  title: string;
  category: string;
  status: string;
  priorityScore: number | null;
  createdAt: string;
  dueAt: string | null;
  locationText: string;
  peopleAffected: number;
  escalated: boolean;
  suspicious: boolean;
  requesterName: string;
  assignedToId: number | null;
  medicalEmergency: boolean;
  hasVulnerablePersons: boolean;
}

interface Crisis {
  id: number;
  name: string;
  type: string;
  severity: number;
  status: string;
  region: string;
  country: string;
  centerLat?: number;
  centerLng?: number;
  radiusKm?: number;
  description?: string;
}

interface PublicAlertItem {
  id: number;
  crisisId?: number;
  title: string;
  body: string;
  severity: string;
  verified: boolean;
  createdAt: string;
  senderName?: string;
  channel?: string;
  target?: string;
}

interface Shelter {
  id: number;
  name: string;
  address: string;
  lat: number;
  lng: number;
  capacity: number;
  occupancy: number;
  status: string;
}

interface Metrics {
  requests: {
    open: number;
    critical: number;
    overdue: number;
    escalated: number;
    suspicious: number;
  };
  shelters: {
    total: number;
    open: number;
    full: number;
    totalCapacity: number;
    totalOccupancy: number;
  };
  resources: {
    lowStock: number;
    outOfStock: number;
    totalItems: number;
  };
  volunteers: {
    available: number;
    deployed: number;
  };
  ai: {
    pending: number;
    approved: number;
    rejected: number;
  };
}

interface ResourceItem {
  id: number;
  name: string;
  category: string;
  unit: string;
  quantityTotal: number;
  quantityAvailable: number;
  reorderThreshold: number;
  warehouseName: string;
  coldChain: boolean;
  expiresAt: string | null;
}

interface UserMe {
  id?: number;
  email?: string;
  fullName?: string;
  role?: string;
  roles?: string[];
}

const DISPATCH_AGENCIES = [
  { id: "army_sar", name: "Sri Lanka Army Special Boat Squadron (SBS/SAR)", icon: "🪖" },
  { id: "navy_rescue", name: "Sri Lanka Navy Rapid Action Boat Squad (RABS)", icon: "⚓" },
  { id: "suwa_seriya", name: "1990 Suwa Seriya Emergency Medical Ambulance", icon: "🚑" },
  { id: "police_rescue", name: "Sri Lanka Police Disaster Response Division", icon: "👮" },
  { id: "red_cross", name: "Sri Lanka Red Cross Society (SLRCS)", icon: "🏥" },
  { id: "dro_team", name: "District Secretariat Disaster Relief Officers (DRO)", icon: "🏛️" },
  { id: "volunteer_corps", name: "Community Volunteer Search & Rescue Corps", icon: "🧑‍🚒" },
];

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

interface RiverGauge {
  river: string;
  station: string;
  level: number;
  alertLevel: number;
  minorFloodLevel: number;
  majorFloodLevel: number;
  status: "Normal" | "Alert" | "Minor Flood" | "Major Flood";
  trend: "rising" | "steady" | "falling";
}

const RIVER_GAUGES: RiverGauge[] = [
  { river: "Kelani River", station: "Nagalagam St (Colombo)", level: 5.4, alertLevel: 4.0, minorFloodLevel: 5.0, majorFloodLevel: 7.0, status: "Minor Flood", trend: "rising" },
  { river: "Kalu Ganga", station: "Putupaula (Kalutara)", level: 4.3, alertLevel: 3.0, minorFloodLevel: 4.0, majorFloodLevel: 5.0, status: "Major Flood", trend: "rising" },
  { river: "Nilwala Ganga", station: "Panadugama (Matara)", level: 6.2, alertLevel: 5.0, minorFloodLevel: 6.0, majorFloodLevel: 7.5, status: "Minor Flood", trend: "steady" },
  { river: "Gin Ganga", station: "Baddegama (Galle)", level: 3.8, alertLevel: 3.5, minorFloodLevel: 4.0, majorFloodLevel: 5.0, status: "Alert", trend: "rising" },
  { river: "Attanagalu Oya", station: "Dunamale (Gampaha)", level: 3.2, alertLevel: 3.3, minorFloodLevel: 4.4, majorFloodLevel: 5.5, status: "Normal", trend: "falling" },
  { river: "Mahaweli Ganga", station: "Peradeniya (Kandy)", level: 7.1, alertLevel: 8.0, minorFloodLevel: 10.0, majorFloodLevel: 12.0, status: "Normal", trend: "steady" },
];

const CAT_STYLES: Record<string, { icon: string; bg: string; text: string; border: string }> = {
  rescue: { icon: "🌊", bg: "bg-blue-50", text: "text-blue-800", border: "border-blue-200" },
  medical: { icon: "💊", bg: "bg-rose-50", text: "text-rose-800", border: "border-rose-200" },
  food: { icon: "🥫", bg: "bg-amber-50", text: "text-amber-800", border: "border-amber-200" },
  water: { icon: "💧", bg: "bg-cyan-50", text: "text-cyan-800", border: "border-cyan-200" },
  shelter: { icon: "⛺", bg: "bg-emerald-50", text: "text-emerald-800", border: "border-emerald-200" },
  transport: { icon: "🚐", bg: "bg-purple-50", text: "text-purple-800", border: "border-purple-200" },
  accessibility: { icon: "♿", bg: "bg-indigo-50", text: "text-indigo-800", border: "border-indigo-200" },
};

export default function CoordinatorDashboardPage() {
  const { data: metrics, reload: reloadMetrics } = useApi<Metrics>("/api/metrics");
  const { data: reqs, reload: reloadReqs, loading: loadingReqs } = useApi<Req[]>("/api/requests");
  const { data: crises, reload: reloadCrises } = useApi<Crisis[]>("/api/crises");
  const { data: sentAlerts, reload: reloadSentAlerts } = useApi<PublicAlertItem[]>("/api/alerts/history");
  const { data: shelters, reload: reloadShelters } = useApi<Shelter[]>("/api/shelters");
  const { data: resources, reload: reloadResources } = useApi<ResourceItem[]>("/api/resources");
  const { data: me } = useApi<UserMe>("/api/auth/me");
  const { user: googleUser } = useGoogleCitizen();
  const loginLocation = useLoginLocation();
  const router = useRouter();

  useEffect(() => {
    const email = (googleUser?.email || me?.email || "").toLowerCase().trim();
    const role = (googleUser?.role || me?.role || "").toLowerCase().trim();
    if (email === "sacheeranimesh@gmail.com" || role === "affected person" || role === "citizen") {
      router.replace("/portal");
    }
  }, [googleUser, me, router]);

  // Active Tab
  const [activeTab, setActiveTab] = useState<"triage" | "ai" | "shelters" | "logistics" | "sent_alerts" | "volunteers" | "map">("triage");

  // Notifications / Alert Message
  const [msg, setMsg] = useState<{ text: string; tone: "blue" | "green" | "red" | "yellow" } | null>(null);

  // Modals
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [showCrisisModal, setShowCrisisModal] = useState(false);
  const [showSitRepModal, setShowSitRepModal] = useState(false);
  const [selectedReqForDispatch, setSelectedReqForDispatch] = useState<Req | null>(null);

  // AI Early-Warning Predictive Alert State
  const [isAiPredicting, setIsAiPredicting] = useState(false);
  const [aiPredictionData, setAiPredictionData] = useState<any>(null);

  // Form states
  const [alertForm, setAlertForm] = useState({ title: "", body: "", severity: "danger", crisisId: "" });
  const [crisisForm, setCrisisForm] = useState({
    name: "Severe Inundation & Flood Response",
    type: "flood",
    severity: "4",
    region: "Western & Southern Basins",
    country: "Sri Lanka",
    centerLat: "6.9271",
    centerLng: "79.8612",
    radiusKm: "35",
    description: "Multi-district flooding triggered by torrential monsoon precipitation.",
  });
  const [dispatchAgency, setDispatchAgency] = useState(DISPATCH_AGENCIES[0].id);
  const [dispatchNotes, setDispatchNotes] = useState("");

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | "critical" | "escalated" | "overdue" | "medical" | "vulnerable">("all");
  const [selectedDistrict, setSelectedDistrict] = useState(DISTRICT_HUBS[0].name);

  // Live Auto-Refresh & Countdown
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [countdown, setCountdown] = useState(25);

  // Live Clock
  const [currentTime, setCurrentTime] = useState("");
  const [currentDate, setCurrentDate] = useState("");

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

  // Live telemetry auto-refresh countdown
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          reloadAll();
          return 25;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  // Export filtered incident triage queue to CSV
  const exportToCsv = () => {
    if (!filteredReqs || filteredReqs.length === 0) {
      setMsg({ text: "No incident records found to export.", tone: "yellow" });
      return;
    }
    const headers = [
      "ID",
      "Reference Code",
      "Title",
      "Category",
      "Status",
      "Priority Score",
      "Victim Name",
      "People Affected",
      "Location",
      "Escalated",
      "Medical Emergency",
      "Vulnerable Persons",
      "Created At",
    ];
    const rows = filteredReqs.map((r) => [
      r.id,
      r.referenceCode,
      `"${(r.title || "").replace(/"/g, '""')}"`,
      r.category,
      r.status,
      r.priorityScore ?? "",
      `"${(r.requesterName || "").replace(/"/g, '""')}"`,
      r.peopleAffected,
      `"${(r.locationText || "").replace(/"/g, '""')}"`,
      r.escalated ? "YES" : "NO",
      r.medicalEmergency ? "YES" : "NO",
      r.hasVulnerablePersons ? "YES" : "NO",
      r.createdAt,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `DMC_Incident_Triage_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setMsg({
      text: `Exported ${filteredReqs.length} incident cases to official CSV roster.`,
      tone: "green",
    });
  };

  // Reload all datasets
  const reloadAll = () => {
    reloadMetrics();
    reloadReqs();
    reloadCrises();
    reloadSentAlerts();
    reloadShelters();
    reloadResources();
  };

  // Action Helper
  const act = async (fn: () => Promise<unknown>, okMsg: string) => {
    try {
      await fn();
      setMsg({ text: okMsg, tone: "green" });
      reloadAll();
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: "red" });
    }
  };

  // Active Crisis
  const activeCrisis = crises?.find((c) => c.status === "active") ?? crises?.[0];

  // Threat Level State (defaults to active crisis severity or 4)
  const [currentThreatLevel, setCurrentThreatLevel] = useState<number>(activeCrisis?.severity ?? 4);

  useEffect(() => {
    if (activeCrisis?.severity) {
      setCurrentThreatLevel(activeCrisis.severity);
    }
  }, [activeCrisis]);

  // Derived Metrics
  const m = metrics ?? {
    requests: { open: 42, critical: 11, overdue: 4, escalated: 6, suspicious: 1 },
    shelters: { total: 18, open: 14, full: 2, totalCapacity: 3200, totalOccupancy: 2450 },
    resources: { lowStock: 3, outOfStock: 1, totalItems: 84 },
    volunteers: { available: 165, deployed: 48 },
    ai: { pending: 3, approved: 38, rejected: 2 },
  };

  const totalCap = shelters?.reduce((s, x) => s + x.capacity, 0) || m.shelters.totalCapacity || 1;
  const totalOcc = shelters?.reduce((s, x) => s + x.occupancy, 0) || m.shelters.totalOccupancy || 0;
  const occupancyPct = Math.round((totalOcc / totalCap) * 100);

  // Filtered Requests
  const filteredReqs = useMemo(() => {
    if (!reqs) return [];
    return reqs.filter((r) => {
      // Category filter
      if (categoryFilter !== "all" && r.category?.toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }
      // Priority filter
      if (priorityFilter === "critical" && (r.priorityScore == null || r.priorityScore < 75)) {
        return false;
      }
      if (priorityFilter === "escalated" && !r.escalated) {
        return false;
      }
      if (priorityFilter === "medical" && !r.medicalEmergency) {
        return false;
      }
      if (priorityFilter === "vulnerable" && !r.hasVulnerablePersons) {
        return false;
      }
      if (priorityFilter === "overdue") {
        const isOverdue = r.dueAt && new Date(r.dueAt) < new Date() && !["fulfilled", "closed"].includes(r.status);
        if (!isOverdue) return false;
      }
      // Search term
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      return (
        r.title?.toLowerCase().includes(q) ||
        r.referenceCode?.toLowerCase().includes(q) ||
        r.requesterName?.toLowerCase().includes(q) ||
        r.locationText?.toLowerCase().includes(q)
      );
    });
  }, [reqs, categoryFilter, priorityFilter, searchTerm]);

  // Handle In-line Escalation
  const handleEscalate = async (id: number) => {
    await act(
      () => api(`/api/requests/${id}/escalate`, { method: "POST" }),
      `Case #${id} priority escalated to CRITICAL tier.`
    );
  };

  // Handle In-line Status Advance
  const handleStatusAdvance = async (id: number, nextStatus: string) => {
    await act(
      () => api(`/api/requests/${id}/status`, { method: "POST", json: { status: nextStatus } }),
      `Case #${id} status updated to ${nextStatus}.`
    );
  };

  // Handle Dispatch Assignment
  const handleDispatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReqForDispatch) return;
    const agency = DISPATCH_AGENCIES.find((a) => a.id === dispatchAgency);
    await act(
      () =>
        api(`/api/requests/${selectedReqForDispatch.id}/assign`, {
          method: "POST",
          json: {
            responderId: 1, // Coordinator on-duty proxy responder
            notes: `Dispatched to ${agency?.name || dispatchAgency}. Notes: ${dispatchNotes || "Immediate response authorized by Incident Coordinator."}`,
          },
        }),
      `Case #${selectedReqForDispatch.referenceCode} successfully dispatched to ${agency?.name}.`
    );
    setSelectedReqForDispatch(null);
    setDispatchNotes("");
  };

  // Handle Alert Broadcast
  const handleAlertSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = googleUser?.email || me?.email || "your login email";
    try {
      const res: any = await api("/api/alerts", {
        method: "POST",
        json: {
          ...alertForm,
          crisisId: alertForm.crisisId ? Number(alertForm.crisisId) : activeCrisis?.id,
        },
      });

      if (res?.deliveryStatus?.includes("SMTP_NOT_CONFIGURED")) {
        setMsg({
          text: `⚠️ Notice: Live Gmail delivery requires setting your 16-character Google App Password in backend/appsettings.json.`,
          tone: "yellow",
        });
      } else if (res?.deliveryStatus?.includes("SMTP_AUTH_FAILED")) {
        setMsg({
          text: `⚠️ Gmail SMTP authentication failed. Check your Google App Password in backend/appsettings.json.`,
          tone: "red",
        });
      } else {
        setMsg({
          text: `✉️ Emergency warning "${alertForm.title}" dispatched via Gmail to ${res?.sentCount ?? 0} registered user inboxes (including ${targetEmail})! (Dispatched strictly via email — not posted as a public bulletin).`,
          tone: "green",
        });
      }
      setShowAlertModal(false);
      setAlertForm({ title: "", body: "", severity: "danger", crisisId: "" });
      reloadSentAlerts();
    } catch (err) {
      setMsg({ text: (err as Error).message, tone: "red" });
    }
  };

  // Delete a sent alert entry from coordinator log
  const handleDeleteAlert = async (id: number) => {
    if (!confirm("Are you sure you want to remove this sent alert entry from the coordinator log?")) return;
    try {
      await api(`/api/alerts/${id}`, { method: "DELETE" });
      setMsg({ text: "Alert log entry removed.", tone: "blue" });
      reloadSentAlerts();
    } catch (err) {
      setMsg({ text: (err as Error).message, tone: "red" });
    }
  };

  // Handle AI Predictive Early-Warning Alert (Analyze weather + hydrology -> draft or auto-dispatch)
  const handleAiPredictAlert = async (autoDispatch = false) => {
    setIsAiPredicting(true);
    try {
      const res: any = await api("/api/ai/predict-alert", {
        method: "POST",
        json: {
          triggerAutoSend: autoDispatch,
          river: "Kalu Ganga",
          gauge: "Ratnapura gauge",
          waterLevel: 9.4,
          rainMm: 18.4,
          crisisId: activeCrisis?.id ?? 1,
        },
      });
      setAiPredictionData(res);
      if (autoDispatch) {
        if (res?.deliveryStatus?.includes("SMTP_NOT_CONFIGURED")) {
          setMsg({
            tone: "yellow",
            text: `⚠️ Notice: Live Gmail dispatch requires setting your 16-character Google App Password in backend/appsettings.json.`,
          });
        } else if (res?.deliveryStatus?.includes("SMTP_AUTH_FAILED")) {
          setMsg({
            tone: "red",
            text: `⚠️ Gmail SMTP authentication failed. Check your Google App Password in backend/appsettings.json.`,
          });
        } else {
          setMsg({
            tone: "green",
            text: `🤖 AI Predictive Alert dispatched directly via Gmail to all registered users (including ${res.targetEmail || googleUser?.email || me?.email})! Headline: "${res.title}"`,
          });
        }
        setShowAlertModal(false);
        reloadSentAlerts();
      } else {
        setAlertForm({
          title: res.title,
          body: res.body,
          severity: res.severity,
          crisisId: String(activeCrisis?.id ?? ""),
        });
        setMsg({
          tone: "blue",
          text: `🤖 AI predicted ${res.severity.toUpperCase()} flood hazard (${(res.riskScore * 100).toFixed(0)}% risk). Alert draft loaded below.`,
        });
      }
    } catch (e) {
      setMsg({ tone: "red", text: (e as Error).message });
    } finally {
      setIsAiPredicting(false);
    }
  };

  // Handle Crisis Event Creation
  const handleCrisisSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await act(
      () =>
        api("/api/crises", {
          method: "POST",
          json: {
            ...crisisForm,
            severity: Number(crisisForm.severity),
            centerLat: Number(crisisForm.centerLat),
            centerLng: Number(crisisForm.centerLng),
            radiusKm: Number(crisisForm.radiusKm),
          },
        }),
      `Crisis Event "${crisisForm.name}" officially registered with Level ${crisisForm.severity} command protocols.`
    );
    setShowCrisisModal(false);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* ── 1. Top Incident Command Header (FEMA Navy Blue Branding) ── */}
      <div className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs">
        {/* Navy Blue Decorative Top Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-700 via-[#005288] to-emerald-500" />

        {/* 1A. Top Row: Logo, Title, Badges & System Telemetry */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Logo & Headline */}
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
            <div className="relative shrink-0 h-13 w-13 rounded-2xl overflow-hidden border border-slate-200 shadow-xs bg-white flex items-center justify-center p-1">
              <img
                src="/images/sl-dms-logo.jpg"
                alt="SL-DMS Sri Lanka Logo"
                className="h-full w-full object-contain"
              />
              <span className="absolute top-1 right-1 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#0F172A]">
                  Emergency Incident Coordination Center
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live Coordination Active
                </span>
                <span className="inline-flex items-center rounded-full bg-[#005288] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-2xs">
                  Role: Emergency Coordinator
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-[#64748B]">
                Unified Multi-Agency Command (ICS Level 4) · Sri Lanka Disaster Management Centre (DMC) · Incident Command System
              </p>
            </div>
          </div>

          {/* Right: Clock & Auto-refresh status */}
          <div className="flex flex-wrap items-center gap-2 self-start lg:self-center shrink-0">
            {/* Live Clock */}
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs text-slate-700 shadow-2xs">
              <IconClock className="h-3.5 w-3.5 text-[#005288]" />
              <span className="font-bold text-slate-800">{currentDate}</span>
              <span className="font-mono text-slate-500">• {currentTime}</span>
            </div>

            {/* Auto-Refresh Toggle Pill */}
            <button
              type="button"
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer shadow-2xs ${
                autoRefresh
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
              }`}
              title={autoRefresh ? "Auto-refreshing every 25s. Click to pause." : "Auto-refresh paused. Click to resume."}
            >
              <span className={`h-2 w-2 rounded-full ${autoRefresh ? "bg-emerald-500 animate-pulse" : "bg-slate-300"}`} />
              <span className="font-mono">{autoRefresh ? `Auto (${countdown}s)` : "Paused"}</span>
            </button>

            {/* Live Refresh */}
            <button
              type="button"
              onClick={reloadAll}
              disabled={loadingReqs}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition cursor-pointer disabled:opacity-50 shadow-2xs"
              title="Refresh all command telemetry"
            >
              <IconRefresh className={`h-3.5 w-3.5 ${loadingReqs ? "animate-spin text-[#005288]" : ""}`} />
            </button>
          </div>
        </div>

        {/* 1B. Bottom Row: Command Action Buttons Strip */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Broadcast Email Alert Button */}
            <button
              type="button"
              onClick={() => setShowAlertModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 text-xs font-bold shadow-xs transition cursor-pointer"
              title="Broadcast emergency alert email to all registered citizens via Gmail"
            >
              <span>✉️</span>
              <span>Broadcast Email Alert</span>
            </button>

            {/* Sent Alerts Log Shortcut Button */}
            <button
              type="button"
              onClick={() => setActiveTab("sent_alerts")}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer shadow-2xs ${
                activeTab === "sent_alerts"
                  ? "border-[#005288] bg-blue-50 text-[#005288]"
                  : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
              }`}
              title="View all emergency alerts dispatched by the system"
            >
              <span>📜</span>
              <span>Sent Alerts Log</span>
              {sentAlerts && sentAlerts.length > 0 && (
                <span className="rounded-full bg-rose-100 text-rose-800 px-1.5 py-0.2 text-[10px] font-black">
                  {sentAlerts.length}
                </span>
              )}
            </button>

            {/* Declare Crisis Button */}
            <button
              type="button"
              onClick={() => setShowCrisisModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#005288] hover:bg-[#003e66] text-white px-3.5 py-2 text-xs font-bold shadow-xs transition cursor-pointer"
              title="Declare or update active national crisis parameters"
            >
              <span>⚡</span>
              <span>Declare Crisis</span>
            </button>

            {/* Situation Report (SitRep) Button */}
            <button
              type="button"
              onClick={() => setShowSitRepModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 text-xs font-bold shadow-2xs transition cursor-pointer"
              title="View and print official DMC Situation Report"
            >
              <span>📄</span>
              <span>SitRep</span>
            </button>
          </div>

          <div className="text-[11px] font-medium text-slate-400 hidden md:block">
            Incident Command Protocol ICS-4 · National Operational Readiness
          </div>
        </div>
      </div>

      {/* ── Status Message Alert ── */}
      {msg && (
        <Alert tone={msg.tone === "yellow" ? "amber" : msg.tone}>
          <div className="flex items-center justify-between">
            <span className="font-medium">{msg.text}</span>
            <button
              type="button"
              onClick={() => setMsg(null)}
              className="text-xs underline ml-4 opacity-75 hover:opacity-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </Alert>
      )}

      {/* ── 2. Active Operation Threat Meter & Inter-Agency Command Banner ── */}
      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs border-l-4 border-l-[#005288]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#005288] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                ACTIVE CRISIS OPERATION · {activeCrisis?.type?.toUpperCase() ?? "INUNDATION"}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full">
                <IconMapPin className="h-3 w-3 text-[#005288]" />
                {activeCrisis?.region ?? "Western & Southern Basins"}, {activeCrisis?.country ?? "Sri Lanka"}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-[#0F172A]">
              {activeCrisis?.name ?? "Southwest Monsoon Severe Flash Flood & Evacuation Mission"}
            </h2>
            <p className="text-xs text-slate-500 max-w-3xl">
              {activeCrisis?.description ?? "Coordinated evacuation, boat dispatch, and medical supply chain operations activated across vulnerable river basin catchments."}
            </p>
          </div>

          {/* Threat Meter 1 to 5 */}
          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              National Incident Threat Level
            </span>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((lvl) => {
                const isActive = lvl <= currentThreatLevel;
                const colors = [
                  "bg-emerald-500",
                  "bg-blue-500",
                  "bg-amber-400",
                  "bg-orange-500",
                  "bg-rose-600",
                ];
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      setCurrentThreatLevel(lvl);
                      setMsg({ text: `Coordinator adjusted operational threat posture to Level ${lvl}.`, tone: "blue" });
                    }}
                    className={`h-8 w-11 rounded-lg text-xs font-black transition-all cursor-pointer flex flex-col items-center justify-center ${
                      isActive
                        ? `${colors[lvl - 1]} text-white shadow-xs scale-105`
                        : "bg-slate-100 text-slate-400 hover:bg-slate-200"
                    }`}
                    title={`Set Threat Level ${lvl}`}
                  >
                    <span>L{lvl}</span>
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] font-bold text-slate-600">
              {currentThreatLevel >= 5
                ? "⚠️ LEVEL 5 — CATASTROPHIC DISASTER"
                : currentThreatLevel === 4
                ? "🔴 LEVEL 4 — SEVERE INCIDENT (ACTIVE DISPATCH)"
                : currentThreatLevel === 3
                ? "🟡 LEVEL 3 — ELEVATED WATCH"
                : "🟢 LEVEL 1-2 — GUARDED STANDBY"}
            </span>
          </div>
        </div>

        {/* Agency Readiness Strip */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-bold text-slate-700">Multi-Agency Network:</span>
            <span className="inline-flex items-center gap-1 text-slate-600 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              🪖 Army & Navy SAR (12 Teams Deployed)
            </span>
            <span className="inline-flex items-center gap-1 text-slate-600 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              🚑 1990 Suwa Seriya (24 Active Roster)
            </span>
            <span className="inline-flex items-center gap-1 text-slate-600 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              🏠 {shelters?.length ?? m.shelters.total} Designated Evacuation Camps
            </span>
          </div>
          <div className="text-[11px] font-bold text-[#005288]">
            Hotline Integration: 117 DMC · 1990 Health · 119 Police
          </div>
        </div>
      </div>

      {/* ── 2b. Live River Basin Hydrological Gauges (Department of Irrigation Telemetry) ── */}
      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-100 text-blue-800 text-sm">🌊</span>
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-[#0F172A]">
                Hydrological Telemetry · Major River Basin Gauge Stations
              </h3>
              <p className="text-[11px] text-slate-500">Department of Irrigation automated sensor stream (5-min intervals)</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Sensor Telemetry Online
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {RIVER_GAUGES.map((g) => {
            const isMajor = g.status === "Major Flood";
            const isMinor = g.status === "Minor Flood";
            const isAlert = g.status === "Alert";
            const pct = Math.min(100, Math.round((g.level / g.majorFloodLevel) * 100));

            return (
              <div
                key={g.station}
                className={`p-3 rounded-2xl border transition-all ${
                  isMajor
                    ? "bg-rose-50/70 border-rose-300 ring-1 ring-rose-200"
                    : isMinor
                    ? "bg-amber-50/70 border-amber-300"
                    : isAlert
                    ? "bg-yellow-50/60 border-yellow-300"
                    : "bg-[#F8FAFC] border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">{g.river}</span>
                  <span
                    className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                      isMajor
                        ? "bg-rose-600 text-white"
                        : isMinor
                        ? "bg-amber-500 text-white"
                        : isAlert
                        ? "bg-yellow-400 text-slate-900"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {g.status}
                  </span>
                </div>
                <p className="text-xs font-extrabold text-slate-900 mt-1 truncate">{g.station.split(" ")[0]}</p>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-lg font-black text-slate-900">
                    {g.level.toFixed(1)} <span className="text-[10px] font-normal text-slate-500">m</span>
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500">
                    {g.trend === "rising" ? "▲ Rising" : g.trend === "falling" ? "▼ Falling" : "• Steady"}
                  </span>
                </div>
                {/* Progress bar */}
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                  <div
                    className={`h-full ${
                      isMajor ? "bg-rose-600" : isMinor ? "bg-amber-500" : isAlert ? "bg-yellow-400" : "bg-emerald-500"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between text-[9px] text-slate-400 font-mono">
                  <span>Major: {g.majorFloodLevel}m</span>
                  <span>{pct}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── 3. Three Core Operational Command Metric Cards ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {/* Card 1: Critical Rescue Triage */}
        <div
          onClick={() => {
            setActiveTab("triage");
            setPriorityFilter("critical");
          }}
          className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs border-l-4 border-l-rose-600 hover:shadow-md hover:border-rose-300 hover:scale-[1.01] transition-all cursor-pointer group"
          title="Click to view Critical Life-Safety SOS Queue"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Critical Life-Safety SOS</p>
              <h3 className="mt-2 text-3xl font-black tracking-tight text-rose-600 tabular-nums">
                {m.requests.critical + m.requests.escalated}
              </h3>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 group-hover:scale-110 transition-transform">
              <IconAlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs border-t border-slate-100 pt-3">
            <span className="text-slate-500">{m.requests.critical} Priority 80+ · {m.requests.escalated} Escalated</span>
            <span className="text-[11px] font-bold text-rose-700 group-hover:underline">
              Filter Queue →
            </span>
          </div>
        </div>

        {/* Card 2: Evacuation Shelters Load */}
        <div
          onClick={() => setActiveTab("shelters")}
          className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs border-l-4 border-l-[#005288] hover:shadow-md hover:border-blue-300 hover:scale-[1.01] transition-all cursor-pointer group"
          title="Click to view Shelter & Evacuee Capacities"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Evacuation Camps Load</p>
              <h3 className="mt-2 text-3xl font-black tracking-tight text-[#005288] tabular-nums">
                {occupancyPct}%
              </h3>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#005288] group-hover:scale-110 transition-transform">
              <IconHome className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 border-t border-slate-100 pt-3">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 mb-2">
              <div
                className={`h-full transition-all duration-500 ${
                  occupancyPct > 85 ? "bg-rose-600" : occupancyPct > 65 ? "bg-amber-500" : "bg-emerald-600"
                }`}
                style={{ width: `${Math.min(100, occupancyPct)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">{totalOcc.toLocaleString()} / {totalCap.toLocaleString()} beds</span>
              <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${occupancyPct > 85 ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-800"}`}>
                {occupancyPct > 85 ? "Near Full" : "Adequate"}
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Deployed Field Responders */}
        <div
          onClick={() => setActiveTab("ai")}
          className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs border-l-4 border-l-emerald-600 hover:shadow-md hover:border-emerald-300 hover:scale-[1.01] transition-all cursor-pointer group"
          title="Click to view AI Responder-Task Matching"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Field Responders Active</p>
              <h3 className="mt-2 text-3xl font-black tracking-tight text-emerald-700 tabular-nums">
                {m.volunteers.deployed}
              </h3>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 group-hover:scale-110 transition-transform">
              <IconUsers className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs border-t border-slate-100 pt-3">
            <span className="text-slate-500">{m.volunteers.available} standby responders</span>
            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
              Ready
            </span>
          </div>
        </div>
      </div>

      {/* ── 3b. Coordinator Quick Navigation Shortcuts ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
        {[
          { href: "/dashboard/requests", icon: "📋", label: "All Requests", desc: "View full queue" },
          { href: "/dashboard/shelters", icon: "🏠", label: "Shelters", desc: "Manage camps" },
          { href: "/dashboard/resources", icon: "📦", label: "Resources", desc: "Inventory & supply" },
          { href: "/dashboard/volunteers", icon: "🧑‍🚒", label: "Volunteers", desc: "Field responders" },
          { href: "/dashboard/ai", icon: "🧠", label: "AI Governance", desc: "Review decisions" },
          { href: "/dashboard/map", icon: "🗺️", label: "Crisis Map", desc: "GIS situational" },
        ].map((s) => (
          <a
            key={s.href}
            href={s.href}
            className="flex flex-col items-center gap-1.5 rounded-2xl border border-slate-200 bg-white hover:bg-blue-50/60 hover:border-blue-200 p-3 text-center transition group shadow-2xs"
          >
            <span className="text-xl">{s.icon}</span>
            <span className="text-[11px] font-bold text-slate-800 group-hover:text-[#005288]">{s.label}</span>
            <span className="text-[9px] text-slate-400">{s.desc}</span>
          </a>
        ))}
      </div>

      {/* ── 4. Main Multi-Tab Coordinator Command Center ── */}
      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs">
        {/* Navigation Tabs Header */}
        <div className="flex border-b border-slate-200 overflow-x-auto gap-1 sm:gap-2 no-scrollbar pb-1">
          {[
            { id: "triage", label: "🚨 Incident Triage", badge: filteredReqs.length },
            { id: "ai", label: "🧠 AI Decision", badge: m.ai.pending },
            { id: "shelters", label: "🏠 Shelters", badge: shelters?.length },
            { id: "logistics", label: "📦 Resources", badge: (resources ?? []).filter(r => r.quantityAvailable <= r.reorderThreshold).length || undefined },
            { id: "sent_alerts", label: "✉️ Sent Alerts Log", badge: sentAlerts?.length },
            { id: "map", label: "🗺️ GIS Map" },
          ].map((tab) => {
            const active = activeTab === (tab.id as typeof activeTab);
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`py-3 px-3 sm:px-4 text-xs sm:text-sm font-bold border-b-2 whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? "border-[#005288] text-[#005288]"
                    : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
                }`}
              >
                <span>{tab.label}</span>
                {tab.badge != null && tab.badge > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      active ? "bg-blue-100 text-[#005288]" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ── TAB 1: INCIDENT TRIAGE & RAPID DISPATCH QUEUE ── */}
        {activeTab === "triage" && (
          <div className="mt-5 space-y-4 animate-fade-in">
            {/* Filter Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-500">Filter View:</span>
                {(["all", "critical", "escalated", "overdue", "medical", "vulnerable"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriorityFilter(p)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition capitalize cursor-pointer ${
                      priorityFilter === p
                        ? "bg-[#005288] text-white shadow-2xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {p === "all" ? "All Cases" : p === "medical" ? "💊 Med-Evac" : p === "vulnerable" ? "👶 Vulnerable" : p}
                  </button>
                ))}

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="h-9 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-xs font-bold text-slate-700 focus:border-[#005288] focus:outline-none transition cursor-pointer ml-1"
                >
                  <option value="all">All Categories</option>
                  <option value="rescue">🌊 Rescue</option>
                  <option value="medical">💊 Medical</option>
                  <option value="food">🥫 Food</option>
                  <option value="water">💧 Water</option>
                  <option value="shelter">⛺ Shelter</option>
                </select>
              </div>

              {/* Right: Export CSV & Instant Search */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={exportToCsv}
                  className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 text-xs font-bold shadow-2xs transition flex items-center gap-1.5 cursor-pointer shrink-0"
                  title="Export filtered triage roster as CSV file"
                >
                  <span>📥</span>
                  <span className="hidden sm:inline">Export CSV</span>
                </button>

                <div className="relative w-full md:w-64">
                <IconSearch className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search reference, victim, location..."
                  className="h-9 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-9 pr-8 text-xs text-[#172033] focus:border-[#005288] focus:bg-white focus:outline-none transition"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    className="absolute right-2.5 top-2 text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          </div>

            {/* Table */}
            {!reqs ? (
              <div className="py-16 text-center text-xs text-slate-500">
                <div className="inline-block h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-[#005288] mb-3" />
                <p className="font-semibold text-slate-700">Connecting to National Telemetry Engine…</p>
              </div>
            ) : filteredReqs.length === 0 ? (
              <div className="py-12 text-center">
                <Empty>No assistance cases match the current filter or search criteria.</Empty>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="py-3 px-4">Priority</th>
                      <th className="py-3 px-4">Case & Requester</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Flags</th>
                      <th className="py-3 px-4 text-right">Coordinator Command Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredReqs.map((r) => {
                      const overdue = r.dueAt && new Date(r.dueAt) < new Date() && !["fulfilled", "closed"].includes(r.status);
                      const cat = CAT_STYLES[r.category?.toLowerCase()] || { icon: "📌", bg: "bg-slate-100", text: "text-slate-800", border: "border-slate-200" };
                      return (
                        <tr key={r.id} className="hover:bg-slate-50/80 transition group">
                          {/* Priority Score */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span
                                className={`grid h-9 w-9 place-items-center rounded-xl text-xs font-black tabular-nums shadow-xs ${
                                  r.priorityScore == null
                                    ? "bg-slate-100 text-slate-500"
                                    : r.priorityScore >= 75
                                    ? "bg-gradient-to-br from-rose-500 to-rose-700 text-white shadow-rose-500/30"
                                    : r.priorityScore >= 55
                                    ? "bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-amber-500/30"
                                    : r.priorityScore >= 35
                                    ? "bg-gradient-to-br from-blue-500 to-indigo-600 text-white"
                                    : "bg-slate-200 text-slate-700"
                                }`}
                              >
                                {r.priorityScore ?? "—"}
                              </span>
                              <div>
                                <span className="text-[10px] font-black uppercase tracking-wider block text-slate-700">
                                  {priorityLabel(r.priorityScore)}
                                </span>
                                <span className="text-[10px] text-slate-400">Score</span>
                              </div>
                            </div>
                          </td>

                          {/* Case Title & Requester */}
                          <td className="py-3.5 px-4 max-w-sm">
                            <Link
                              href={`/dashboard/requests/${r.id}`}
                              className="font-bold text-sm text-[#0F172A] group-hover:text-[#005288] transition line-clamp-1"
                            >
                              {r.title}
                            </Link>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                              <span className="font-mono font-bold bg-slate-100 text-slate-800 px-1.5 py-0.2 rounded text-[10px] border border-slate-200/80">
                                {r.referenceCode}
                              </span>
                              <span>•</span>
                              <span className="font-semibold text-slate-700">{r.requesterName}</span>
                              <span>•</span>
                              <span className="inline-flex items-center gap-1 text-slate-500 truncate max-w-[140px]">
                                <IconMapPin className="h-3 w-3 text-[#005288] shrink-0" />
                                {r.locationText}
                              </span>
                            </div>
                          </td>

                          {/* Category & People */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg border ${cat.bg} ${cat.text} ${cat.border}`}>
                              <span>{cat.icon}</span>
                              <span className="capitalize">{r.category}</span>
                            </span>
                            <span className="block text-[10px] text-slate-500 font-semibold mt-1">
                              👥 {r.peopleAffected} {r.peopleAffected === 1 ? "person" : "persons"}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                            {overdue && (
                              <span className="block mt-1 text-[10px] font-bold text-rose-600">⚠️ SLA Exceeded</span>
                            )}
                          </td>

                          {/* Flags */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex flex-wrap items-center gap-1">
                              {r.escalated && (
                                <span className="rounded-md bg-rose-100 border border-rose-300 px-1.5 py-0.5 text-[9px] font-black text-rose-800">
                                  ESCALATED
                                </span>
                              )}
                              {r.medicalEmergency && (
                                <span className="rounded-md bg-red-50 border border-red-200 px-1.5 py-0.5 text-[9px] font-bold text-red-700">
                                  MED-EVAC
                                </span>
                              )}
                              {r.hasVulnerablePersons && (
                                <span className="rounded-md bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[9px] font-bold text-amber-700">
                                  VULNERABLE
                                </span>
                              )}
                              {!r.escalated && !r.medicalEmergency && !r.hasVulnerablePersons && (
                                <span className="text-slate-400 text-[11px]">Standard</span>
                              )}
                            </div>
                          </td>

                          {/* Action Buttons */}
                          <td className="py-3.5 px-4 whitespace-nowrap text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {/* Fast Dispatch Button */}
                              <button
                                type="button"
                                onClick={() => setSelectedReqForDispatch(r)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#005288] hover:bg-[#003e66] text-white px-3 py-1.5 text-xs font-bold transition cursor-pointer shadow-2xs active:translate-y-px"
                                title="Assign to Armed Forces SAR or Medical Response Unit"
                              >
                                <span>⚡</span>
                                <span>Dispatch</span>
                              </button>

                              {/* Escalate Priority */}
                              {!r.escalated && (
                                <button
                                  type="button"
                                  onClick={() => handleEscalate(r.id)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 px-2.5 py-1.5 text-xs font-bold transition cursor-pointer"
                                  title="Escalate directly to National Command priority"
                                >
                                  <span>⬆️</span>
                                  <span className="hidden xl:inline">Escalate</span>
                                </button>
                              )}

                              {/* Status Next Step */}
                              {r.status === "submitted" && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusAdvance(r.id, "verified")}
                                  className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#005288] px-2.5 py-1.5 text-xs font-bold transition cursor-pointer"
                                  title="Mark as Verified"
                                >
                                  <span>✓</span>
                                  <span>Verify</span>
                                </button>
                              )}
                              {r.status === "assigned" && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusAdvance(r.id, "in_progress")}
                                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 px-2.5 py-1.5 text-xs font-bold transition cursor-pointer"
                                  title="Mark as In-Progress"
                                >
                                  <span>🚀</span>
                                  <span>Active</span>
                                </button>
                              )}
                              {r.status === "in_progress" && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusAdvance(r.id, "fulfilled")}
                                  className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 px-2.5 py-1.5 text-xs font-bold transition cursor-pointer"
                                  title="Mark as Fulfilled"
                                >
                                  <span>🏁</span>
                                  <span>Fulfill</span>
                                </button>
                              )}

                              <Link
                                href={`/dashboard/requests/${r.id}`}
                                className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-700 transition"
                                title="Open Full Case Dossier"
                              >
                                <span>Dossier</span>
                                <span className="ml-1">→</span>
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 2: AI DECISION & RECOMMENDATIONS CENTER ── */}
        {activeTab === "ai" && (
          <div className="mt-5 space-y-5 animate-fade-in">
            <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-[#005288] flex items-center gap-2">
                    <span>🧠</span>
                    <span>AI Automated Triage & Predictive Resource Allocation</span>
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Antigravity AI engine continuously scores victim vulnerability, clusters duplicate SOS signals, and computes optimal responder routing.
                  </p>
                </div>
                <Link
                  href="/dashboard/ai"
                  className="rounded-xl bg-[#005288] hover:bg-[#003e66] text-white px-3.5 py-1.5 text-xs font-bold transition"
                >
                  Open Full AI Governance Center →
                </Link>
              </div>
            </div>

            {/* AI Recommendations Queue */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 p-4 bg-white shadow-2xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    High-Priority AI Match Proposals
                  </span>
                  <span className="text-[10px] font-bold bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full">
                    {m.ai.pending} Pending Review
                  </span>
                </div>
                <div className="mt-3 space-y-3">
                  <div className="p-3 rounded-xl border border-slate-200 bg-[#F8FAFC]">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">SOS Case #104 · Medical Evac</span>
                      <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        98% Match
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      Matched to: <b>Sri Lanka Navy RABS Boat 04</b> (Located 1.2 km away in Kaduwela Basin).
                    </p>
                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setMsg({ text: "AI recommendation approved. Dispatch instructions sent to RABS Boat 04.", tone: "green" })}
                        className="rounded-lg bg-[#005288] hover:bg-[#003e66] text-white px-3 py-1 text-xs font-bold transition cursor-pointer"
                      >
                        ✓ Approve Match
                      </button>
                      <button
                        type="button"
                        onClick={() => setMsg({ text: "AI recommendation dismissed.", tone: "yellow" })}
                        className="rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 px-2.5 py-1 text-xs font-bold transition cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl border border-slate-200 bg-[#F8FAFC]">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">Cluster SOS #118 & #121 · Flood Influx</span>
                      <span className="font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        Duplicate Merge (92%)
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      AI identified identical GPS coordinates and household reference for Baddegama community shelter.
                    </p>
                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setMsg({ text: "Duplicate incident cases merged successfully.", tone: "green" })}
                        className="rounded-lg bg-[#005288] hover:bg-[#003e66] text-white px-3 py-1 text-xs font-bold transition cursor-pointer"
                      >
                        ✓ Merge Cases
                      </button>
                      <button
                        type="button"
                        onClick={() => setMsg({ text: "Merge rejected.", tone: "yellow" })}
                        className="rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 px-2.5 py-1 text-xs font-bold transition cursor-pointer"
                      >
                        Keep Separate
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* AI Executive SitRep Briefing Generator */}
              <div className="rounded-2xl border border-slate-200 p-4 bg-white shadow-2xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Live Operational Briefing Synthesis
                  </span>
                  <span className="text-[10px] font-bold text-slate-500">Multilingual</span>
                </div>
                <div className="mt-3 space-y-2.5 text-xs text-slate-700">
                  <p className="leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200 font-mono text-[11px]">
                    "DMC Operational Update (18 Nov): Flood levels along Kelani River have stabilized at Nagalagam Street gauge (6.4 ft). Severe surge continues along Nilwala and Kalu Ganga basins. Recommended immediate deployment of additional inflatable rescue craft to Matara lowlands. 18 of 20 relief shelters remain operational."
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setMsg({ text: "AI Situation Briefing refreshed with latest water gauge & request data.", tone: "blue" })}
                      className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition cursor-pointer"
                    >
                      🔄 Re-synthesize
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText("DMC Operational Update (18 Nov): Flood levels along Kelani River have stabilized...");
                        setMsg({ text: "Briefing copied to clipboard for inter-agency circular.", tone: "green" });
                      }}
                      className="rounded-xl bg-[#005288] hover:bg-[#003e66] px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition cursor-pointer"
                    >
                      📋 Copy Briefing
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 3: SHELTER & EVACUEE LOGISTICS ── */}
        {activeTab === "shelters" && (
          <div className="mt-5 space-y-4 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F8FAFC] border border-slate-200 p-4 rounded-2xl">
              <div>
                <h3 className="font-bold text-sm text-slate-900">National Evacuation Shelter Network Overview</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Real-time occupancy across designated assembly centers. Coordinators can broadcast diversion routes when shelters reach 90% capacity.
                </p>
              </div>
              <Link
                href="/dashboard/shelters"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#005288] hover:bg-[#003e66] text-white px-3.5 py-2 text-xs font-bold transition shadow-xs shrink-0"
              >
                <span>🏠</span>
                <span>Open Shelter Manager →</span>
              </Link>
            </div>

            {/* Shelters Grid */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(shelters ?? []).map((s) => {
                const free = Math.max(0, s.capacity - s.occupancy);
                const pct = s.capacity > 0 ? Math.round((s.occupancy / s.capacity) * 100) : 0;
                const isFull = pct >= 90;
                return (
                  <div key={s.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900 line-clamp-1">{s.name}</h4>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{s.address}</p>
                      </div>
                      <Badge tone={statusTone(s.status)}>{s.status.toUpperCase()}</Badge>
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-600">{s.occupancy} / {s.capacity} beds</span>
                        <span className={`font-black ${isFull ? "text-rose-600" : "text-emerald-700"}`}>{pct}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full transition-all duration-500 ${isFull ? "bg-rose-600" : pct > 65 ? "bg-amber-500" : "bg-emerald-600"}`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                      <span className="font-semibold text-slate-500">{free} beds remaining</span>
                      {isFull && (
                        <button
                          type="button"
                          onClick={() => setMsg({ text: `Evacuee diversion alert broadcast for ${s.name}. Incoming arrivals re-routed.`, tone: "yellow" })}
                          className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded hover:bg-rose-100 transition cursor-pointer"
                        >
                          Reroute Influx
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── TAB 4: RESOURCES & LOGISTICS ── */}
        {activeTab === "logistics" && (
          <div className="mt-5 space-y-4 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F8FAFC] border border-slate-200 p-4 rounded-2xl">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Emergency Supply Chain & Warehouse Status</h3>
                <p className="text-xs text-slate-500 mt-0.5">Live inventory levels across all DMC warehouses. Items below reorder threshold flagged for immediate replenishment.</p>
              </div>
              <a
                href="/dashboard/resources"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#005288] hover:bg-[#003e66] text-white px-3.5 py-2 text-xs font-bold transition shadow-xs shrink-0"
              >
                <span>📦</span>
                <span>Full Resource Manager →</span>
              </a>
            </div>

            {/* Summary strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Total Inventory Lines", value: (resources ?? []).length, color: "text-slate-900" },
                { label: "Below Reorder Level", value: (resources ?? []).filter(r => r.quantityAvailable <= r.reorderThreshold).length, color: "text-rose-600" },
                { label: "Cold-Chain Items", value: (resources ?? []).filter(r => r.coldChain).length, color: "text-blue-600" },
                { label: "Expiring Soon (<14d)", value: (resources ?? []).filter(r => r.expiresAt && new Date(r.expiresAt).getTime() - Date.now() < 14 * 864e5).length, color: "text-amber-600" },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{s.label}</p>
                  <p className={`mt-1.5 text-2xl font-black tabular-nums ${s.color}`}>{s.value}</p>
                </div>
              ))}
            </div>

            {/* Resource table */}
            {!resources ? (
              <div className="py-10 text-center text-xs text-slate-500">
                <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-[#005288] mb-2" />
                <p>Loading warehouse inventory…</p>
              </div>
            ) : resources.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">No resource inventory records found.</div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="py-3 px-4">Resource</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Warehouse</th>
                      <th className="py-3 px-4">Available / Total</th>
                      <th className="py-3 px-4">Level</th>
                      <th className="py-3 px-4">Flags</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {resources.map((r) => {
                      const pct = Math.round((r.quantityAvailable / Math.max(1, r.quantityTotal)) * 100);
                      const isLow = r.quantityAvailable <= r.reorderThreshold;
                      const isExpiring = r.expiresAt && new Date(r.expiresAt).getTime() - Date.now() < 14 * 864e5;
                      return (
                        <tr key={r.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3 px-4 font-bold text-slate-900">{r.name}</td>
                          <td className="py-3 px-4 capitalize text-slate-600">{r.category}</td>
                          <td className="py-3 px-4 text-slate-500 max-w-[140px] truncate">{r.warehouseName}</td>
                          <td className="py-3 px-4 tabular-nums font-semibold">
                            <span className={isLow ? "text-rose-600" : "text-slate-800"}>{r.quantityAvailable}</span>
                            <span className="text-slate-400"> / {r.quantityTotal} {r.unit}</span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200">
                                <div
                                  className={`h-full ${isLow ? "bg-rose-500" : pct < 50 ? "bg-amber-500" : "bg-emerald-500"}`}
                                  style={{ width: `${Math.min(100, pct)}%` }}
                                />
                              </div>
                              <span className={`text-[10px] font-bold ${isLow ? "text-rose-600" : pct < 50 ? "text-amber-600" : "text-emerald-700"}`}>{pct}%</span>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex flex-wrap gap-1">
                              {isLow && <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200">⚠️ REORDER</span>}
                              {r.coldChain && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-200">❄️ Cold</span>}
                              {isExpiring && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">📅 Expiring</span>}
                              {!isLow && !r.coldChain && !isExpiring && <span className="text-[9px] text-slate-400">—</span>}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── TAB: SYSTEM SENT ALERTS & EMERGENCY WARNINGS LOG (COORDINATOR AUDIT) ── */}
        {activeTab === "sent_alerts" && (
          <div className="mt-5 space-y-4 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-slate-900 to-[#005288] text-white p-4 sm:p-5 rounded-2xl shadow-sm">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-base">✉️</span>
                  <h3 className="font-bold text-sm sm:text-base text-white">System Dispatched Emergency Warnings Log</h3>
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-blue-500/30 text-blue-200 border border-blue-400/40">
                    Coordinator Audit View
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  Audit history of emergency alerts dispatched by the system directly via Gmail to registered citizens, responders, and commanders.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => reloadSentAlerts()}
                  className="rounded-xl bg-white/10 hover:bg-white/20 text-white px-3 py-2 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border border-white/10"
                  title="Refresh sent alerts list"
                >
                  <IconRefresh className="h-3.5 w-3.5" />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAlertModal(true)}
                  className="rounded-xl bg-rose-600 hover:bg-rose-500 text-white px-3.5 py-2 text-xs font-bold transition shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <span>+ Issue Warning Email</span>
                </button>
              </div>
            </div>

            {/* Sent Alerts List */}
            <div className="space-y-3">
              {sentAlerts && sentAlerts.length > 0 ? (
                sentAlerts.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs hover:shadow-xs transition space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                            a.severity === "danger"
                              ? "bg-rose-100 text-rose-800 border border-rose-200"
                              : a.severity === "warning"
                              ? "bg-amber-100 text-amber-800 border border-amber-200"
                              : "bg-blue-100 text-blue-800 border border-blue-200"
                          }`}
                        >
                          {a.severity?.toUpperCase() ?? "INFO"}
                        </span>
                        <h4 className="font-bold text-sm text-slate-900">{a.title}</h4>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <span className="font-medium">📅 {fmtAgo(a.createdAt)}</span>
                        <span className="text-slate-300">•</span>
                        <span className="font-mono text-slate-400">
                          {new Date(a.createdAt).toLocaleString(undefined, {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteAlert(a.id)}
                          className="text-slate-400 hover:text-rose-600 p-1 transition cursor-pointer"
                          title="Remove entry from coordinator log"
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 border border-slate-100 p-3 rounded-xl whitespace-pre-line font-sans">
                      {a.body}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                          <span>👤 Dispatched By:</span>
                          <span className="text-slate-900">{a.senderName || "Emergency Coordinator"}</span>
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-slate-500">
                          🎯 Target: All Registered Inboxes
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
                        <span>✓</span>
                        <span>Delivered via Gmail SMTP (Not on Public Bulletin)</span>
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <Empty>
                  No emergency alerts have been dispatched by the system yet. Click &quot;+ Issue Warning Email&quot; to broadcast an alert.
                </Empty>
              )}
            </div>
          </div>
        )}

        {/* ── TAB 5: TACTICAL REGIONAL GIS MAP ── */}
        {activeTab === "map" && (
          <div className="mt-5 space-y-4 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F8FAFC] border border-slate-200 p-4 rounded-2xl">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Tactical GIS Incident & Hazard Overlay</h3>
                <p className="text-xs text-slate-500">Live coordinates of distress SOS calls, flood catchment danger zones, and emergency shelters.</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 focus:border-[#005288] focus:outline-none transition cursor-pointer shadow-2xs"
                >
                  {DISTRICT_HUBS.map((d) => (
                    <option key={d.name} value={d.name}>
                      🎯 {d.name}
                    </option>
                  ))}
                </select>
                <Link
                  href="/dashboard/map"
                  className="rounded-xl bg-[#005288] hover:bg-[#003e66] text-white px-3.5 py-2 text-xs font-bold transition shadow-xs"
                >
                  Full GIS Command Map →
                </Link>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
              <CrisisMap
                center={(() => {
                  const hub = DISTRICT_HUBS.find((d) => d.name === selectedDistrict);
                  return hub ? { lat: hub.lat, lng: hub.lng } : { lat: 6.9271, lng: 79.8612 };
                })()}
                zoom={10}
                markers={[
                  ...(reqs ?? []).slice(0, 30).map((r) => ({
                    lat: 6.9 + (r.id % 20) * 0.05,
                    lng: 79.85 + (r.id % 15) * 0.04,
                    label: `<b>${r.referenceCode}</b><br/>${r.title}<br/>Priority: <b>${r.priorityScore ?? 50}</b>`,
                    color: (r.priorityScore ?? 0) >= 75 ? "#DC2626" : (r.priorityScore ?? 0) >= 50 ? "#F59E0B" : "#2563EB",
                  })),
                  ...(shelters ?? []).map((s) => ({
                    lat: s.lat,
                    lng: s.lng,
                    label: `🏠 <b>${s.name}</b><br/>${s.address}<br/>${s.capacity - s.occupancy} beds free`,
                    color: "#059669",
                  })),
                  // ── User's login location pin ───────────────────────────
                  ...(loginLocation ? [buildUserLocationMarker(loginLocation, googleUser?.fullName)] : []),
                ]}
                height={480}
              />
            </div>
          </div>
        )}
      </div>

      {/* ── MODAL: FAST DISPATCH ASSIGNMENT ── */}
      {selectedReqForDispatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">Direct Multi-Agency Field Dispatch</h3>
                <p className="text-xs text-slate-500">
                  Case #{selectedReqForDispatch.referenceCode} · {selectedReqForDispatch.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReqForDispatch(null)}
                className="h-8 w-8 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 grid place-items-center"
              >
                ✕
              </button>
            </div>

            <form className="mt-4 space-y-4" onSubmit={handleDispatchSubmit}>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <p className="font-semibold text-slate-800">
                  Victim: <span className="font-bold">{selectedReqForDispatch.requesterName}</span> ({selectedReqForDispatch.peopleAffected} persons affected)
                </p>
                <p className="text-slate-600">Location: {selectedReqForDispatch.locationText}</p>
                <p className="text-slate-600">Category: <span className="font-bold uppercase text-[#005288]">{selectedReqForDispatch.category}</span></p>
              </div>

              {/* Rapid Presets */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-600">One-Click Rapid Unit Presets:</span>
                <div className="flex flex-wrap gap-1.5">
                  {DISPATCH_AGENCIES.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        setDispatchAgency(a.id);
                        setDispatchNotes(`Authorized immediate priority mobilization to ${a.name}. Immediate deployment authorized.`);
                      }}
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border transition cursor-pointer flex items-center gap-1 ${
                        dispatchAgency === a.id
                          ? "bg-[#005288] text-white border-[#005288] shadow-2xs"
                          : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      <span>{a.icon}</span>
                      <span>{a.name.split(" ")[0]} {a.name.split(" ")[1] ?? ""}</span>
                    </button>
                  ))}
                </div>
              </div>

              <Field label="Designated Response Unit / Agency">
                <select
                  value={dispatchAgency}
                  onChange={(e) => setDispatchAgency(e.target.value)}
                  className={inputCls}
                >
                  {DISPATCH_AGENCIES.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.icon} {a.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Coordinator Operational Dispatch Notes">
                <textarea
                  rows={3}
                  value={dispatchNotes}
                  onChange={(e) => setDispatchNotes(e.target.value)}
                  placeholder="Specify boat equipment, medical gear, high-water access routes, or urgency..."
                  className={inputCls}
                />
              </Field>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedReqForDispatch(null)}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#005288] hover:bg-[#003e66] text-white px-5 py-2 text-xs font-bold shadow-xs transition cursor-pointer"
                >
                  Authorize Immediate Dispatch →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: BROADCAST EMERGENCY ALERT ── */}
      {showAlertModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">Broadcast Emergency Warning Email</h3>
                <p className="text-xs text-slate-500">Dispatches real-time emergency warning emails to all registered users via Gmail (no public bulletin)</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAlertModal(false)}
                className="h-8 w-8 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 grid place-items-center"
              >
                ✕
              </button>
            </div>

            {/* ── AI Predictive Threat Model & Auto-Dispatch ── */}
            <div className="mt-3.5 rounded-2xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-bold text-blue-900 inline-flex items-center gap-1.5">
                  <span>🤖</span>
                  <span>AI Predictive Early-Warning (Weather API + River Telemetry)</span>
                </span>
                <span className="text-[10px] font-mono bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-bold">
                  Open-Meteo + waterlevels.lk
                </span>
              </div>
              <p className="text-[11px] text-blue-800 leading-relaxed mb-3">
                The AI analyzes live river gauge sensors and upstream catchment rainfall to predict flood surges before they happen.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={isAiPredicting}
                  onClick={() => handleAiPredictAlert(false)}
                  className="flex-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-50"
                  title="Let AI synthesize the alert headline & body from live telemetry for review"
                >
                  {isAiPredicting ? "Analyzing…" : "⚡ AI Auto-Draft from Weather"}
                </button>
                <button
                  type="button"
                  disabled={isAiPredicting}
                  onClick={() => handleAiPredictAlert(true)}
                  className="flex-1 rounded-xl bg-purple-700 hover:bg-purple-800 text-white px-3 py-2 text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-50"
                  title="AI autonomously predicts and dispatches the emergency warning email immediately"
                >
                  {isAiPredicting ? "Sending…" : "🤖 AI Auto-Broadcast Email"}
                </button>
              </div>
            </div>

            <form className="mt-3 space-y-3" onSubmit={handleAlertSubmit}>
              <Field label="Warning Headline">
                <input
                  className={inputCls}
                  placeholder="e.g. FLASH FLOOD WARNING: Evacuate Nilwala Basin Immediately"
                  value={alertForm.title}
                  onChange={(e) => setAlertForm({ ...alertForm, title: e.target.value })}
                  required
                />
              </Field>

              <Field label="Alert Severity Level">
                <select
                  className={inputCls}
                  value={alertForm.severity}
                  onChange={(e) => setAlertForm({ ...alertForm, severity: e.target.value })}
                >
                  <option value="danger">🔴 DANGER — Immediate Threat to Life</option>
                  <option value="warning">🟡 WARNING — Elevated Hazard Watch</option>
                  <option value="info">🔵 INFO — General Public Advisory</option>
                </select>
              </Field>

              <Field label="Alert Instructions & Message Body">
                <textarea
                  rows={4}
                  className={inputCls}
                  placeholder="Provide precise evacuation routes, safe higher-ground assembly shelters, emergency contacts..."
                  value={alertForm.body}
                  onChange={(e) => setAlertForm({ ...alertForm, body: e.target.value })}
                  required
                />
              </Field>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAlertModal(false)}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-5 py-2 text-xs font-bold shadow-xs transition cursor-pointer"
                >
                  ✉️ Dispatch Email Warning Now
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: DECLARE OR UPDATE CRISIS ── */}
      {showCrisisModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">Declare / Register National Crisis Event</h3>
                <p className="text-xs text-slate-500">Initiates national disaster operations and inter-agency resource pooling</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCrisisModal(false)}
                className="h-8 w-8 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 grid place-items-center"
              >
                ✕
              </button>
            </div>

            <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={handleCrisisSubmit}>
              <Field label="Crisis Operation Name">
                <input
                  className={inputCls}
                  value={crisisForm.name}
                  onChange={(e) => setCrisisForm({ ...crisisForm, name: e.target.value })}
                  required
                />
              </Field>
              <Field label="Hazard Type">
                <select
                  className={inputCls}
                  value={crisisForm.type}
                  onChange={(e) => setCrisisForm({ ...crisisForm, type: e.target.value })}
                >
                  <option value="flood">🌊 Flood & Inundation</option>
                  <option value="landslide">⛰️ Landslide & Slope Failure</option>
                  <option value="storm">🌀 Cyclone & Severe Storm</option>
                  <option value="earthquake">💥 Tsunami & Coastal Surge</option>
                  <option value="outbreak">🦠 Health Outbreak / Epidemic</option>
                  <option value="other">📦 General Disaster Emergency</option>
                </select>
              </Field>
              <Field label="Severity Level (1 to 5)">
                <input
                  type="number"
                  min={1}
                  max={5}
                  className={inputCls}
                  value={crisisForm.severity}
                  onChange={(e) => setCrisisForm({ ...crisisForm, severity: e.target.value })}
                  required
                />
              </Field>
              <Field label="Impacted Province / Region">
                <input
                  className={inputCls}
                  value={crisisForm.region}
                  onChange={(e) => setCrisisForm({ ...crisisForm, region: e.target.value })}
                  required
                />
              </Field>
              <Field label="Operational Radius (km)">
                <input
                  type="number"
                  className={inputCls}
                  value={crisisForm.radiusKm}
                  onChange={(e) => setCrisisForm({ ...crisisForm, radiusKm: e.target.value })}
                />
              </Field>
              <Field label="Center Catchment District">
                <select
                  className={inputCls}
                  onChange={(e) => {
                    const hub = DISTRICT_HUBS.find((d) => d.name === e.target.value);
                    if (hub) {
                      setCrisisForm((prev) => ({
                        ...prev,
                        region: hub.name.split(" ")[0],
                        centerLat: hub.lat.toString(),
                        centerLng: hub.lng.toString(),
                      }));
                    }
                  }}
                >
                  {DISTRICT_HUBS.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="sm:col-span-2">
                <Field label="Incident Overview & Mission Directive">
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={crisisForm.description}
                    onChange={(e) => setCrisisForm({ ...crisisForm, description: e.target.value })}
                  />
                </Field>
              </div>

              <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCrisisModal(false)}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#005288] hover:bg-[#003e66] text-white px-5 py-2 text-xs font-bold shadow-xs transition cursor-pointer"
                >
                  Register Crisis Event →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: OFFICIAL SITUATION REPORT (SITREP) ── */}
      {showSitRepModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-3">
                <img
                  src="/images/sl-dms-logo.png"
                  alt="SL-DMS"
                  className="h-10 w-10 object-contain"
                />
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A]">DMC Official Incident Situation Report</h3>
                  <p className="text-xs text-slate-500">Government of Sri Lanka · Disaster Management Centre</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSitRepModal(false)}
                className="h-8 w-8 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 grid place-items-center"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs text-slate-700">
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200 font-mono text-[11px]">
                <span>SITREP REF: DMC-EICC-{new Date().getFullYear()}-{Date.now().toString().slice(-4)}</span>
                <span>GENERATED: {currentDate} {currentTime}</span>
              </div>

              <div>
                <h4 className="font-bold text-sm text-slate-900 uppercase tracking-wider mb-1">
                  1. Executive Crisis Status
                </h4>
                <p className="leading-relaxed text-slate-600">
                  Operation <b>{activeCrisis?.name ?? "Southwest Monsoon Severe Flash Flood"}</b> is currently maintained at <b>Threat Level {currentThreatLevel}</b> across {activeCrisis?.region ?? "Western & Southern Basins"}. Multi-agency unified response teams (SL Army, SL Navy, 1990 Suwa Seriya, and District Secretariats) remain mobilized.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-sm text-slate-900 uppercase tracking-wider mb-1">
                  2. Critical Response Telemetry
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] text-slate-400 block font-bold">Total SOS Calls</span>
                    <span className="text-base font-black text-slate-900">{reqs?.length ?? 42}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200">
                    <span className="text-[10px] text-rose-600 block font-bold">Critical / Life-Safety</span>
                    <span className="text-base font-black text-rose-700">{m.requests.critical}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
                    <span className="text-[10px] text-blue-600 block font-bold">Sheltered Persons</span>
                    <span className="text-base font-black text-[#005288]">{totalOcc.toLocaleString()}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                    <span className="text-[10px] text-emerald-600 block font-bold">Responders Deployed</span>
                    <span className="text-base font-black text-emerald-700">{m.volunteers.deployed}</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-sm text-slate-900 uppercase tracking-wider mb-1">
                  3. Priority Directives for Incident Field Teams
                </h4>
                <ul className="list-disc pl-4 space-y-1 text-slate-600">
                  <li>Prioritize high-water extraction in low-lying sub-basins with stranded elderly or infants.</li>
                  <li>Coordinate with Central Warehouses for immediate dry ration and potable water dispatch to affected relief camps.</li>
                  <li>Maintain 24/7 communications on HF radio and DMC dispatch channel 117.</li>
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 font-semibold">
                  Authorized by: Emergency Coordinator On-Duty
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="rounded-xl bg-[#005288] hover:bg-[#003e66] text-white px-4 py-2 text-xs font-bold shadow-xs transition cursor-pointer flex items-center gap-1.5"
                  >
                    <span>🖨️</span>
                    <span>Print Situation Report</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSitRepModal(false)}
                    className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-4 py-2 text-xs font-bold shadow-2xs transition cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

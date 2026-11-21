"use client";

import { useEffect, useState, useMemo, useCallback, Suspense } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import ClassicCitizenShell, { type CitizenTabKey } from "./classic-citizen-shell";
import GoogleAuthButton from "@/components/google-auth-button";
import { useGoogleCitizen } from "@/lib/google-auth";
import { api, fmtAgo, fmtDate, getToken } from "@/lib/api-client";
import { Badge, priorityLabel, priorityTone, statusTone } from "@/components/ui";
import type { ShelterMarker, VolunteerMarker } from "@/components/weather-crisis-map";
import VolunteerApplicationForm from "@/components/volunteer-application-form";
import AssistanceInquiryForm from "@/components/assistance-inquiry-form";
import {
  fetchMyVolunteerApplicationsApi,
  getMyVolunteerApplications,
  type VolunteerApplication,
} from "@/lib/volunteer-applications";

// Dynamic import for WeatherCrisisMap to prevent Leaflet SSR issues
const WeatherCrisisMap = dynamic(() => import("@/components/weather-crisis-map"), {
  ssr: false,
  loading: () => (
    <div className="h-[480px] w-full rounded-3xl bg-slate-100 flex flex-col items-center justify-center border border-slate-200">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#005288] border-t-transparent"></div>
      <p className="mt-3 text-xs font-semibold text-slate-500">Loading Weather Radar & Crisis Map…</p>
    </div>
  ),
});

interface InquiryItem {
  id: number | string;
  referenceCode: string;
  title: string;
  category: string;
  status: string;
  priorityScore: number | null;
  createdAt: string;
  locationText: string;
  peopleAffected: number;
  selfReportedUrgency?: number;
  description?: string;
  feedbackRating?: number | null;
  feedbackComment?: string | null;
  isLocal?: boolean;
}

const CATEGORY_ICONS: Record<string, string> = {
  flood: "🌊",
  landslide: "⛰️",
  food: "🍚",
  water: "💧",
  medicine: "💊",
  shelter: "🏠",
  transport: "🚐",
  rescue: "🚨",
  accessibility: "♿",
  other: "📌",
};

const CATEGORIES_LIST = [
  { id: "flood", label: "🌊 Flood Evacuation", desc: "Rising water, boat rescue" },
  { id: "landslide", label: "⛰️ Landslide Danger", desc: "Hillside cracks, slope slips" },
  { id: "food", label: "🍚 Food Rations", desc: "Dry food packs, cooked meals" },
  { id: "water", label: "💧 Drinking Water", desc: "Clean bottled water, purification" },
  { id: "medicine", label: "💊 Medical / Ambulance", desc: "Suwa Seriya 1990, insulin, first aid" },
  { id: "shelter", label: "🏠 Temporary Shelter", desc: "Safe assembly centres & bedding" },
  { id: "transport", label: "🚐 Safe Transport", desc: "Evacuation from inundated lowlands" },
  { id: "rescue", label: "🚨 Immediate Rescue", desc: "Trapped individuals in life danger" },
];

const SRI_LANKA_DISTRICTS = [
  { name: "Ratnapura (Coordination Hub)", lat: 6.6828, lng: 80.3992 },
  { name: "Colombo (DMC HQ)", lat: 6.9271, lng: 79.8612 },
  { name: "Kalutara (Lowlands)", lat: 6.5854, lng: 79.9607 },
  { name: "Kegalle (Landslide Zone)", lat: 7.2513, lng: 80.3464 },
  { name: "Kandy (Central Highlands)", lat: 7.2906, lng: 80.6337 },
  { name: "Galle (Southern Coast)", lat: 6.0535, lng: 80.221 },
  { name: "Matara (Nilwala Basin)", lat: 5.9549, lng: 80.555 },
  { name: "Gampaha (Kelani Basin)", lat: 7.084, lng: 79.993 },
  { name: "Badulla (Eastern Slopes)", lat: 6.9934, lng: 81.055 },
  { name: "Kurunegala", lat: 7.4863, lng: 80.3623 },
  { name: "Anuradhapura", lat: 8.3114, lng: 80.4037 },
  { name: "Trincomalee", lat: 8.5874, lng: 81.2152 },
  { name: "Jaffna", lat: 9.6615, lng: 80.0255 },
];

const PROGRESS_STEPS = ["submitted", "under_review", "verified", "assigned", "in_progress", "fulfilled"];

// Haversine formula to compute distance in km
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

function CitizenDashboardContent() {
  const [mounted, setMounted] = useState(false);
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") || "inquiries";

  const { user: citizenUser, logout } = useGoogleCitizen();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Automatic coordinator routing: if coordinator account lands on /portal, navigate to Emergency Incident Coordination Center
  useEffect(() => {
    if (!mounted || !citizenUser) return;
    const email = citizenUser.email?.toLowerCase().trim();
    const isCoord =
      email === "coordinatorcrisisl@gmail.com" ||
      email === "coordinatorcrisissl@gmail.com" ||
      email === "chamathgayanasara1234@gmail.com" ||
      citizenUser.role === "Emergency Coordinator";

    if (isCoord && searchParams.get("view") !== "citizen" && !searchParams.get("tab")) {
      window.location.href = "/dashboard/coordinator";
    }
  }, [mounted, citizenUser, searchParams]);

  const [activeTab, setActiveTab] = useState<"inquiries" | "new" | "map" | "shelters" | "volunteers">(
    (initialTab as "inquiries" | "new" | "map" | "shelters" | "volunteers") || "inquiries"
  );

  // Sync tab with URL param if it changes
  useEffect(() => {
    const t = searchParams.get("tab");
    if (t && ["inquiries", "new", "map", "shelters", "volunteers"].includes(t)) {
      setActiveTab(t as "inquiries" | "new" | "map" | "shelters" | "volunteers");
    }
  }, [searchParams]);

  // Coordinates state (Default: Sri Lanka Ratnapura Emergency Center)
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: 6.6828,
    lng: 80.3992,
  });
  const [locName, setLocName] = useState<string>("Ratnapura Coordination Hub, Sri Lanka");
  const [locStatus, setLocStatus] = useState<"live" | "cached" | "preset">("preset");

  // Inquiries data
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(true);
  const [selectedInquiry, setSelectedInquiry] = useState<InquiryItem | null>(null);

  // Sort inquiries: Ongoing / active first, completed / closed at the bottom
  const sortedInquiries = useMemo(() => {
    const isCompleted = (status: string) =>
      ["fulfilled", "closed", "resolved", "rejected", "merged"].includes(status?.toLowerCase());
    return [...inquiries].sort((a, b) => {
      const aDone = isCompleted(a.status);
      const bDone = isCompleted(b.status);
      if (aDone && !bDone) return 1;
      if (!aDone && bDone) return -1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [inquiries]);

  // Shelters & Volunteers data
  const [rawShelters, setRawShelters] = useState<ShelterMarker[]>([]);
  const [rawVolunteers, setRawVolunteers] = useState<VolunteerMarker[]>([]);
  const [sheltersLoading, setSheltersLoading] = useState(true);

  // Volunteer Sub-tab & Applications State
  const [volunteerSubTab, setVolunteerSubTab] = useState<"responders" | "apply" | "my_apps">("responders");
  const [myVolApps, setMyVolApps] = useState<VolunteerApplication[]>([]);
  const [previewNicModal, setPreviewNicModal] = useState<VolunteerApplication | null>(null);

  // Load Volunteer Applications directly from database table
  const loadVolApplications = useCallback(async () => {
    try {
      const dbSubmissions = await fetchMyVolunteerApplicationsApi(citizenUser?.email);
      setMyVolApps(dbSubmissions);
      const isApproved = dbSubmissions.some((a) => a.status === "approved");
      if (isApproved && citizenUser && citizenUser.role !== "volunteer") {
        const promoted = { ...citizenUser, role: "volunteer" as const };
        localStorage.setItem("sl_dms_google_user", JSON.stringify(promoted));
        window.dispatchEvent(new CustomEvent("sl-dms-auth-change", { detail: promoted }));
      }
    } catch {
      setMyVolApps(getMyVolunteerApplications(citizenUser?.email));
    }
  }, [citizenUser]);

  useEffect(() => {
    loadVolApplications();
    const handleSync = () => loadVolApplications();
    window.addEventListener("volunteer-applications-changed", handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener("volunteer-applications-changed", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, [loadVolApplications]);

  // Load User Location (using previous method)
  const applyUserLocation = useCallback((lat: number, lng: number, name?: string, status: "live" | "cached" | "preset" = "live") => {
    setCoords({ lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) });
    setLocStatus(status);
    if (name) setLocName(name);

    try {
      localStorage.setItem("hcm_live_lat", String(lat));
      localStorage.setItem("hcm_live_lng", String(lng));
      localStorage.setItem(
        "hcm_user_location",
        JSON.stringify({ lat, lng, timestamp: Date.now(), source: status })
      );
    } catch { }

    window.dispatchEvent(new CustomEvent("hcm:location", { detail: { lat, lng } }));
  }, []);

  // Initialize Location on mount
  useEffect(() => {
    // 1. Check cached location
    try {
      const savedLat = localStorage.getItem("hcm_live_lat");
      const savedLng = localStorage.getItem("hcm_live_lng");
      if (savedLat && savedLng) {
        applyUserLocation(Number(savedLat), Number(savedLng), undefined, "cached");
      }
    } catch { }

    // 2. Automatically request real-time GPS position
    if (typeof window !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          applyUserLocation(pos.coords.latitude, pos.coords.longitude, "Your Live GPS Location", "live");
        },
        () => {
          // Keep cached or preset
        },
        { enableHighAccuracy: true, timeout: 6000 }
      );
    }
  }, [applyUserLocation]);

  // Load Inquiries (Backend API + LocalStorage fallback)
  const loadInquiries = useCallback(async () => {
    setInquiriesLoading(true);
    let apiItems: InquiryItem[] = [];

    // Try backend API only if user has a valid 3-part JWT token
    const token = getToken();
    const hasValidJwt = Boolean(token && token.split(".").length === 3);
    if (hasValidJwt) {
      try {
        const res = await api<InquiryItem[]>("/api/requests");
        if (Array.isArray(res)) {
          apiItems = res;
        }
      } catch {
        // Backend auth might not be present, fallback gracefully to local storage
      }
    }

    // Read local tickets saved by Google user
    let localItems: InquiryItem[] = [];
    try {
      const stored = localStorage.getItem("sl_dms_user_inquiries");
      if (stored) {
        localItems = JSON.parse(stored);
      }
    } catch { }

    // Sample default inquiries if empty for realistic Sri Lanka testing
    const defaultSample: InquiryItem[] = [
      {
        id: "seed-101",
        referenceCode: "REQ-20261114-RAT01",
        title: "Family stranded on roof, Kelani floodwaters rising",
        category: "rescue",
        status: "in_progress",
        priorityScore: 92,
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
        locationText: "Wadduwa settlement near Kelani bridge",
        peopleAffected: 5,
        selfReportedUrgency: 5,
        description: "Water level rose 4 feet in 1 hour. Need boat evacuation urgently.",
      },
      {
        id: "seed-102",
        referenceCode: "REQ-20261113-KAL04",
        title: "Urgent insulin medication for diabetic senior",
        category: "medicine",
        status: "fulfilled",
        priorityScore: 84,
        createdAt: new Date(Date.now() - 3600000 * 22).toISOString(),
        locationText: "Kalutara Community Center area",
        peopleAffected: 2,
        selfReportedUrgency: 4,
        feedbackRating: 5,
        feedbackComment: "1990 ambulance team arrived with supplies within 45 mins. Thank you!",
      },
    ];

    const combined = [...localItems, ...apiItems];
    if (combined.length === 0) {
      setInquiries(defaultSample);
    } else {
      // Deduplicate by referenceCode
      const map = new Map<string, InquiryItem>();
      combined.forEach((item) => {
        if (!map.has(item.referenceCode)) {
          map.set(item.referenceCode, item);
        }
      });
      setInquiries(Array.from(map.values()));
    }
    setInquiriesLoading(false);
  }, []);

  // Load Shelters & Volunteers
  const loadSheltersAndVolunteers = useCallback(async () => {
    setSheltersLoading(true);

    // Default Sri Lanka shelters
    const sampleShelters: ShelterMarker[] = [
      {
        id: 1,
        name: "Ratnapura Central College Emergency Shelter",
        lat: 6.6847,
        lng: 80.4025,
        capacity: 300,
        occupancy: 212,
        address: "Main St, Ratnapura Town",
        facilities: "kitchen, medical post, standby generator, clean water tanks",
        hasMedical: true,
        wheelchairAccessible: true,
      },
      {
        id: 2,
        name: "Kalutara Community Hall Refuge",
        lat: 6.5862,
        lng: 79.9615,
        capacity: 150,
        occupancy: 148,
        address: "Galle Rd, Kalutara North",
        facilities: "kitchen, sanitation units",
        hasMedical: false,
        wheelchairAccessible: false,
      },
      {
        id: 3,
        name: "Horana Rajamaha Vihara Temple Shelter",
        lat: 6.7155,
        lng: 80.0622,
        capacity: 120,
        occupancy: 40,
        address: "Temple Rd, Horana",
        facilities: "hot meals, water tanks, bedding",
        hasMedical: false,
        wheelchairAccessible: true,
      },
      {
        id: 4,
        name: "Eheliyagoda National Sports Complex",
        lat: 6.8477,
        lng: 80.2622,
        capacity: 400,
        occupancy: 95,
        address: "Sports Complex Rd, Eheliyagoda",
        facilities: "kitchen, medical triage post, mobile power, showers",
        hasMedical: true,
        wheelchairAccessible: true,
      },
    ];

    // Default Sri Lanka volunteers
    const sampleVolunteers: VolunteerMarker[] = [
      {
        id: 1,
        name: "Asha Kumari (EMT / Nurse)",
        lat: 6.7,
        lng: 80.38,
        skills: "Medical triage, First Aid, Translation (Sinhala/English)",
        phone: "+94 77 200 0001",
        availability: "available",
        verified: true,
      },
      {
        id: 2,
        name: "Nimal Dias (Rescue Boat Operator)",
        lat: 6.6,
        lng: 79.97,
        skills: "Boat rescue, 4x4 driving, logistics dispatch",
        phone: "+94 77 200 0002",
        availability: "available",
        verified: true,
      },
      {
        id: 3,
        name: "Chen Wei (Search & Rescue Specialist)",
        lat: 6.66,
        lng: 80.42,
        skills: "Landslide search, survivor extraction, ropes",
        phone: "+94 77 200 0004",
        availability: "available",
        verified: true,
      },
      {
        id: 4,
        name: "Fatima Noor (Coordination & Relief)",
        lat: 6.93,
        lng: 79.87,
        skills: "Translation (Tamil/Arabic/English), dry ration distribution",
        phone: "+94 77 200 0003",
        availability: "available",
        verified: true,
      },
    ];

    try {
      const res = await fetch("/api/shelters").then((r) => (r.ok ? r.json() : null));
      if (res?.data && Array.isArray(res.data) && res.data.length > 0) {
        setRawShelters(res.data);
      } else if (Array.isArray(res) && res.length > 0) {
        setRawShelters(res);
      } else {
        setRawShelters(sampleShelters);
      }
    } catch {
      setRawShelters(sampleShelters);
    }

    try {
      const volRes = await fetch(`/api/volunteers/nearby?lat=${coords.lat}&lng=${coords.lng}`).then((r) => (r.ok ? r.json() : null));
      if (volRes?.data && Array.isArray(volRes.data) && volRes.data.length > 0) {
        setRawVolunteers(volRes.data);
      } else if (Array.isArray(volRes) && volRes.length > 0) {
        setRawVolunteers(volRes);
      } else {
        setRawVolunteers(sampleVolunteers);
      }
    } catch {
      setRawVolunteers(sampleVolunteers);
    }

    setSheltersLoading(false);
  }, [coords.lat, coords.lng]);

  useEffect(() => {
    loadInquiries();
    loadSheltersAndVolunteers();
  }, [loadInquiries, loadSheltersAndVolunteers]);

  // Compute live distance from user coordinates to each shelter
  const sortedShelters = useMemo(() => {
    return rawShelters
      .map((s) => ({
        ...s,
        distanceKm: calculateDistance(coords.lat, coords.lng, s.lat, s.lng),
      }))
      .sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));
  }, [rawShelters, coords.lat, coords.lng]);

  // Compute live distance from user coordinates to each volunteer
  const sortedVolunteers = useMemo(() => {
    return rawVolunteers
      .map((v) => ({
        ...v,
        distanceKm: calculateDistance(coords.lat, coords.lng, v.lat, v.lng),
      }))
      .sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));
  }, [rawVolunteers, coords.lat, coords.lng]);

  // Quick stats
  const activeCount = inquiries.filter((i) => !["fulfilled", "closed", "rejected", "merged"].includes(i.status)).length;
  const fulfilledCount = inquiries.filter((i) => ["fulfilled", "closed"].includes(i.status)).length;
  const nearestShelter = sortedShelters[0];
  const nearestVolunteer = sortedVolunteers[0];

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8f9fa]" suppressHydrationWarning>
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#005288] border-t-transparent" />
          <p className="text-xs font-semibold text-slate-500">Loading Citizen Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <ClassicCitizenShell
      activeTab={activeTab as CitizenTabKey}
      onTabChange={(t) => setActiveTab(t)}
      coords={coords}
      activeCount={activeCount}
    >
      <div className="space-y-6">
        {/* ========================================================
            STAFF / COORDINATOR QUICK-SWITCH BANNER
            (Always visible – click to switch role and open Staff Dashboard)
            ======================================================== */}
        <div className="relative overflow-hidden rounded-2xl border border-[#005288]/30 bg-gradient-to-r from-[#00223b] to-[#005288] px-5 py-4 shadow-lg animate-fade-in">
          {/* animated shimmer strip */}
          <div className="absolute inset-0 bg-[linear-gradient(100deg,transparent_30%,rgba(255,255,255,0.05)_50%,transparent_70%)] pointer-events-none" />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="shrink-0 grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-xl border border-white/20">⚡</span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-white truncate">Staff &amp; Coordinator Access</p>
                <p className="text-[11px] text-blue-200 truncate">Switch to your assigned operational dashboard instantly.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-white text-[#005288] hover:bg-blue-50 px-4 py-2 text-xs font-extrabold shadow-sm transition cursor-pointer"
              >
                ⚡ Emergency Coordinator
              </button>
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
                          role: "Shelter Admin",
                          roles: ["Shelter Admin", "Emergency Coordinator"],
                        })
                      );
                      window.dispatchEvent(new Event("sl-dms-auth-change"));
                    }
                  } catch {}
                  window.location.href = "/dashboard/shelters";
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/30 text-white px-4 py-2 text-xs font-bold shadow-sm transition cursor-pointer"
              >
                🏠 Shelter Admin
              </button>
              <a
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/30 text-white px-4 py-2 text-xs font-bold shadow-sm transition cursor-pointer"
              >
                🎯 Command Centre
              </a>
            </div>
          </div>
        </div>

        {/* ========================================================
            OFFICIAL VOLUNTEER PROMOTION BANNER
            ======================================================== */}
        {(citizenUser?.role === "volunteer" || myVolApps.some((a) => a.status === "approved")) && (
          <div className="rounded-3xl border-2 border-emerald-500 bg-gradient-to-r from-emerald-600 to-blue-700 p-6 sm:p-7 text-white shadow-xl animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="flex items-center gap-4">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/20 text-3xl shadow-inner backdrop-blur-xs shrink-0">
                  🧑‍🚒
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-800 shadow-xs">
                      Official Emergency Volunteer Verified ✓
                    </span>
                    <span className="text-[11px] text-emerald-100 font-bold">Account Promoted</span>
                  </div>
                  <h2 className="mt-1 text-xl sm:text-2xl font-black text-white">
                    Volunteer Command Hub Activated
                  </h2>
                  <p className="text-xs sm:text-sm text-emerald-100 mt-0.5 max-w-xl">
                    Your volunteer application has been approved by the Volunteer Coordinator. Your account has been upgraded to <strong>Emergency Volunteer</strong> with direct access to field tasks, availability controls, and relief deployment.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/volunteer"
                  className="rounded-2xl bg-white hover:bg-emerald-50 px-6 py-3 text-xs font-black text-emerald-800 shadow-md hover:shadow-lg transition cursor-pointer flex items-center gap-2"
                >
                  <span>Open Volunteer Hub & Tasks</span>
                  <span>→</span>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================
            DASHBOARD HERO & USER LOCATION STRIP
            ======================================================== */}
        <section className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Left: User Profile & Title */}
            <div>
              <div className="flex items-center gap-3">
                {citizenUser?.picture ? (
                  <img
                    src={citizenUser.picture}
                    alt={citizenUser.fullName}
                    className="h-12 w-12 rounded-full object-cover ring-3 ring-[#005288] shadow-sm"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-100 text-2xl text-[#005288]">
                    🙋
                  </span>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                      Citizen Emergency Dashboard
                    </h1>
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                      {citizenUser ? "Verified Google Account ✓" : "Public Citizen Mode"}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600">
                    {citizenUser
                      ? `Welcome, ${citizenUser.fullName} (${citizenUser.email}). Manage inquiries, shelters, and live rescue tracking.`
                      : "Sign in with Google to submit official assistance requests and track direct dispatch."}
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Detected GPS Location & District Selector */}
            <div className="rounded-2xl border border-slate-200/90 bg-[#f8f9fa] p-3.5 shadow-2xs flex flex-col gap-2 w-full lg:w-auto lg:min-w-[270px] max-w-full">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 flex items-center gap-1.5">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#005288] opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#005288]"></span>
                  </span>
                  <span>Coordinates:</span>
                </span>
                <span className="font-mono text-[11px] font-bold text-[#005288]">
                  {coords.lat.toFixed(4)}°N, {coords.lng.toFixed(4)}°E
                </span>
              </div>

              {/* District Quick-Preset Selector */}
              <div className="flex items-center gap-2">
                <select
                  value={`${coords.lat},${coords.lng}`}
                  onChange={(e) => {
                    const [la, ln] = e.target.value.split(",").map(Number);
                    const selected = SRI_LANKA_DISTRICTS.find((d) => d.lat === la && d.lng === ln);
                    if (selected) {
                      applyUserLocation(selected.lat, selected.lng, selected.name, "preset");
                    }
                  }}
                  className="flex-1 rounded-xl bg-white border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#005288]"
                >
                  {SRI_LANKA_DISTRICTS.map((d) => (
                    <option key={d.name} value={`${d.lat},${d.lng}`}>
                      📍 {d.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    if ("geolocation" in navigator) {
                      navigator.geolocation.getCurrentPosition(
                        (p) => applyUserLocation(p.coords.latitude, p.coords.longitude, "Your Live GPS", "live"),
                        () => alert("Could not fetch device GPS. Please select your district from the dropdown.")
                      );
                    }
                  }}
                  className="rounded-xl px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#005288] border border-blue-200 text-xs font-bold transition cursor-pointer shrink-0"
                  title="Detect GPS"
                >
                  GPS 🎯
                </button>
              </div>

              <div className="text-[10px] text-slate-500 truncate flex items-center justify-between">
                <span>Nearest Shelter: <strong>{nearestShelter ? `${nearestShelter.distanceKm} km` : "…"}</strong></span>
                <span>Responder: <strong>{nearestVolunteer ? `${nearestVolunteer.distanceKm} km` : "…"}</strong></span>
              </div>
            </div>
          </div>

          {/* Quick Metrics Cards (Matching Home Page Palette) */}
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl border border-slate-200/90 bg-[#f8f9fa] p-3.5 shadow-2xs hover:shadow-xs transition">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Active Inquiries</span>
              <div className="text-2xl font-black text-rose-600 mt-0.5">{activeCount}</div>
              <p className="text-[10px] text-slate-500 mt-0.5">Being processed by dispatch</p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-[#f8f9fa] p-3.5 shadow-2xs hover:shadow-xs transition">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Fulfilled Assistance</span>
              <div className="text-2xl font-black text-emerald-600 mt-0.5">{fulfilledCount}</div>
              <p className="text-[10px] text-slate-500 mt-0.5">Past requests resolved</p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-[#f8f9fa] p-3.5 shadow-2xs hover:shadow-xs transition">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Nearby Shelters</span>
              <div className="text-2xl font-black tabular-nums mt-0.5" style={{ color: "#005288" }}>
                {rawShelters.length}
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">
                Closest: {nearestShelter ? `${nearestShelter.distanceKm} km away` : "..."}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-[#f8f9fa] p-3.5 shadow-2xs hover:shadow-xs transition">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Field Responders</span>
              <div className="text-2xl font-black text-blue-600 mt-0.5">{rawVolunteers.length}</div>
              <p className="text-[10px] text-slate-500 mt-0.5">
                Nearest volunteer: {nearestVolunteer ? `${nearestVolunteer.distanceKm} km` : "..."}
              </p>
            </div>
          </div>
        </section>

        {/* ========================================================
          MAIN DASHBOARD TABS & CONTENT CONTAINER
          ======================================================== */}
        <section className="bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-6 shadow-xs min-w-0 max-w-full">
          {/* Navigation Tabs Header */}
          <div className="flex border-b border-slate-200 overflow-x-auto gap-2 sm:gap-4 no-scrollbar pb-1">
            {[
              { id: "inquiries", label: "📋 My Inquiries & History", badge: inquiries.length },
              { id: "new", label: "🆘 Submit Emergency Request" },
              { id: "map", label: "🗺️ Weather Radar & Crisis Map" },
              { id: "shelters", label: "🏠 Nearby Shelters", badge: rawShelters.length },
              { id: "volunteers", label: "🧑‍🚒 Nearby Responders", badge: rawVolunteers.length },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`py-3 px-3 sm:px-4 text-xs sm:text-sm font-bold border-b-2 whitespace-nowrap transition cursor-pointer flex items-center gap-2 ${active
                    ? "border-[#005288] text-[#005288]"
                    : "border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300"
                    }`}
                >
                  <span>{tab.label}</span>
                  {tab.badge != null && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${active ? "bg-blue-100 text-[#005288]" : "bg-slate-200 text-slate-700"
                        }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* ── TAB 1: INQUIRIES & HISTORY TRACKING ── */}
          {activeTab === "inquiries" && (
            <div className="mt-8 space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                    Track Your Emergency Inquiries
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    Live updates on dispatch progression from verification to volunteer assignment.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab("new")}
                  className="rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-xs transition self-start sm:self-auto cursor-pointer flex items-center gap-1.5 hover:opacity-95"
                  style={{ backgroundColor: "#005288" }}
                >
                  <span>🆘 Submit Assistance Inquiry</span>
                </button>
              </div>

              {inquiriesLoading ? (
                <div className="py-12 text-center text-slate-500 text-sm">
                  <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#005288] border-t-transparent mx-auto mb-2"></div>
                  Loading your inquiries…
                </div>
              ) : inquiries.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
                  <span className="text-4xl">📋</span>
                  <h3 className="mt-3 text-lg font-bold text-slate-800">No Inquiries Found Yet</h3>
                  <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                    You have not submitted any emergency assistance requests. If you or your community are affected, click below to submit an inquiry.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("new")}
                    className="mt-5 rounded-xl px-6 py-2.5 text-xs font-bold text-white shadow-md transition cursor-pointer inline-flex items-center gap-1.5 hover:opacity-95"
                    style={{ backgroundColor: "#005288" }}
                  >
                    <span>🆘</span>
                    <span>+ Submit Your First Assistance Inquiry</span>
                  </button>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {sortedInquiries.map((req) => {
                    const stepIdx = PROGRESS_STEPS.indexOf(req.status);
                    const isClosed = ["fulfilled", "closed", "resolved"].includes(req.status?.toLowerCase());
                    const isRejected = ["rejected", "merged"].includes(req.status?.toLowerCase());
                    const icon = CATEGORY_ICONS[req.category] || "📌";

                    return (
                      <div
                        key={req.id}
                        className={`group rounded-3xl border transition-all duration-300 ease-out flex flex-col justify-between ${isClosed
                          ? "bg-gradient-to-b from-white to-slate-50/60 border-slate-200/80 hover:border-emerald-300 hover:shadow-lg hover:-translate-y-1"
                          : "bg-white border-slate-200/90 hover:border-blue-300 hover:shadow-xl hover:-translate-y-1.5 active:scale-[0.995]"
                          } p-5 sm:p-6`}
                      >
                        <div>
                          {/* Header: Category Icon, Ref Code & Status Badge */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-3">
                              <span
                                className={`grid h-12 w-12 place-items-center rounded-2xl text-2xl border shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-2 ${isClosed
                                  ? "bg-emerald-50 text-emerald-800 border-emerald-100"
                                  : "bg-blue-50 text-blue-950 border-blue-100 shadow-xs"
                                  }`}
                              >
                                {icon}
                              </span>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                                    {req.referenceCode}
                                  </span>
                                  <span className="text-slate-300">·</span>
                                  <span className="text-[11px] text-slate-400">{fmtAgo(req.createdAt)}</span>
                                </div>
                                <h3 className="font-bold text-slate-900 text-base mt-0.5 line-clamp-1">{req.title}</h3>
                              </div>
                            </div>

                            <Badge tone={statusTone(req.status)}>
                              {req.status === "fulfilled" || req.status === "closed"
                                ? "Fulfilled"
                                : req.status.replace("_", " ")}
                            </Badge>
                          </div>

                          {/* Location & People Details */}
                          <div className="mt-3.5 text-xs text-slate-600 space-y-1 pl-0.5">
                            <div className="flex items-center gap-1.5">
                              <span className="text-slate-400">📍</span>
                              <span className="truncate font-medium">{req.locationText}</span>
                            </div>
                            <div className="flex items-center gap-4 text-slate-500">
                              <span>👥 <strong>{req.peopleAffected}</strong> people affected</span>
                              {req.selfReportedUrgency && (
                                <span>🚨 Urgency: <strong>Level {req.selfReportedUrgency}/5</strong></span>
                              )}
                            </div>
                          </div>

                          {/* Progression Area: Completed Box vs Active Progression Bar */}
                          {isClosed ? (
                            /* Beautiful Completion Message Box (Replacing the progress bar) */
                            <div className="mt-4 rounded-2xl bg-gradient-to-r from-emerald-50 via-emerald-100/50 to-emerald-50/30 border border-emerald-200/80 p-3 sm:p-3.5 flex items-center justify-between gap-3 shadow-2xs">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="h-8 w-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0 ring-2 ring-emerald-200">
                                  ✓
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-emerald-950">
                                      Assistance Completed & Verified
                                    </span>
                                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                  </div>
                                  <p className="text-[11px] text-emerald-700/90 truncate mt-0.5">
                                    Response team deployed & relief delivered to site
                                  </p>
                                </div>
                              </div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100/90 px-2.5 py-1 rounded-full shrink-0 border border-emerald-200/70">
                                Resolved ✓
                              </span>
                            </div>
                          ) : isRejected ? (
                            <div className="mt-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                              <span>⚠️</span>
                              <span>This inquiry was merged or marked duplicate. Call 117 for details.</span>
                            </div>
                          ) : (
                            /* Active Ongoing Dispatch Progression Stepper */
                            <div className="mt-4">
                              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                                <span className="flex items-center gap-1.5">
                                  <span className="h-2 w-2 rounded-full bg-[#005288] animate-ping inline-block" />
                                  <span>Active Dispatch Progression</span>
                                </span>
                                <span className="text-[#005288] font-black uppercase">
                                  {req.status.replace("_", " ")}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {PROGRESS_STEPS.map((s, idx) => {
                                  const isPassed = idx < stepIdx;
                                  const isCurrent = idx === stepIdx;
                                  return (
                                    <div
                                      key={s}
                                      className={`h-2 flex-1 rounded-full transition-all duration-300 relative ${isPassed
                                        ? "bg-emerald-500"
                                        : isCurrent
                                          ? "bg-[#005288] shadow-[0_0_8px_rgba(0, 82, 136, 0.5)]"
                                          : "bg-slate-200"
                                        }`}
                                      title={`Step ${idx + 1}: ${s}`}
                                    >
                                      {isCurrent && (
                                        <span className="absolute inset-0 rounded-full bg-[#005288] animate-pulse" />
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                              <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400 font-medium">
                                <span>Received</span>
                                <span className="text-[#005288] font-semibold capitalize">Status: {req.status.replace("_", " ")}</span>
                                <span>Fulfilled</span>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Card Footer: Priority Badge & Details Action */}
                        <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Badge tone={priorityTone(req.priorityScore)}>
                              Priority: {priorityLabel(req.priorityScore)}
                            </Badge>
                            {req.feedbackRating && (
                              <span className="text-amber-500 text-xs font-semibold flex items-center gap-0.5">
                                {"★".repeat(req.feedbackRating)}
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedInquiry(req)}
                            className="text-xs font-bold text-[#005288] hover:text-[#003e67] transition-colors cursor-pointer flex items-center gap-1 group/btn"
                          >
                            <span>View Full Details</span>
                            <span className="inline-block transition-transform duration-200 group-hover/btn:translate-x-1 font-bold">→</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── TAB 2: SUBMIT EMERGENCY ASSISTANCE REQUEST ── */}
          {activeTab === "new" && (
            <div className="mt-8 max-w-4xl mx-auto animate-fade-in">
              <AssistanceInquiryForm
                onSuccess={() => {
                  loadInquiries();
                  setActiveTab("inquiries");
                }}
              />
            </div>
          )}

          {/* ── TAB 3: WEATHER RADAR & CRISIS MAP ── */}
          {activeTab === "map" && (
            <div className="mt-8 space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                    Real-time Weather Radar & Hazard Map
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    Doppler precipitation radar, active flood risk sectors, NBRO landslide zones, and nearby relief assets.
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-700">Centered at:</span>
                  <span className="rounded-full bg-slate-200 px-2.5 py-1 font-mono font-bold text-slate-800">
                    {coords.lat.toFixed(4)}°N, {coords.lng.toFixed(4)}°E
                  </span>
                </div>
              </div>

              {/* Weather Crisis Map Component */}
              <WeatherCrisisMap
                userLocation={coords}
                shelters={sortedShelters}
                volunteers={sortedVolunteers}
                onSelectShelter={(s) => {
                  // Focus shelter
                }}
                height={520}
              />
            </div>
          )}

          {/* ── TAB 4: NEARBY SHELTERS LIST ── */}
          {activeTab === "shelters" && (
            <div className="mt-8 space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                    Approved Relief Shelters in Your Area
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    Distances calculated from your live location ({coords.lat.toFixed(3)}°N, {coords.lng.toFixed(3)}°E).
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab("map")}
                  className="text-xs font-bold text-[#005288] hover:underline cursor-pointer flex items-center gap-1"
                >
                  <span>🗺️ View on Full Screen Map →</span>
                </button>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {sortedShelters.map((s) => {
                  const freeBeds = Math.max(0, s.capacity - s.occupancy);
                  const occupancyPct = Math.round((s.occupancy / (s.capacity || 1)) * 100);
                  const isFull = occupancyPct >= 90 || freeBeds <= 5;
                  const isModerate = !isFull && occupancyPct >= 65;

                  // Color styling based on occupancy level: Red if full/nearly full (>=90%), Amber if moderate (>=65%), Green if available (<65%)
                  const barColor = isFull
                    ? "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.45)]"
                    : isModerate
                      ? "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.35)]"
                      : "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.35)]";

                  const badgeTone = isFull
                    ? "bg-rose-50 border border-rose-200 text-rose-700"
                    : isModerate
                      ? "bg-amber-50 border border-amber-200 text-amber-800"
                      : "bg-emerald-50 border border-emerald-200 text-emerald-700";

                  const badgeText = freeBeds === 0
                    ? "Full"
                    : `${freeBeds} Free Beds`;

                  return (
                    <div
                      key={s.id}
                      className="group rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="rounded-full bg-blue-100 text-[#005288] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider">
                                {s.distanceKm} km away
                              </span>
                              <span className="text-[11px] text-slate-400">Refuge Site</span>
                            </div>
                            <h3 className="font-bold text-slate-900 text-base mt-1">{s.name}</h3>
                            <p className="text-xs text-slate-500 mt-0.5">{s.address}</p>
                          </div>

                          <span
                            className={`rounded-full px-3 py-1 text-xs font-black uppercase tracking-wider shrink-0 ${badgeTone}`}
                          >
                            {badgeText}
                          </span>
                        </div>

                        {/* Bed Capacity Bar (Color based on occupancy percentage) */}
                        <div className="mt-4">
                          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-1.5">
                            <span className="flex items-center gap-1.5">
                              <span
                                className={`h-2 w-2 rounded-full ${isFull ? "bg-rose-500 animate-pulse" : isModerate ? "bg-amber-500" : "bg-emerald-500"
                                  }`}
                              />
                              <span>Occupancy</span>
                            </span>
                            <span className="tabular-nums">
                              {s.occupancy} / {s.capacity} beds filled (
                              <span
                                className={`font-bold ${isFull ? "text-rose-600" : isModerate ? "text-amber-700" : "text-emerald-700"
                                  }`}
                              >
                                {occupancyPct}%
                              </span>
                              )
                            </span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                              style={{ width: `${Math.min(100, Math.max(3, occupancyPct))}%` }}
                            />
                          </div>
                        </div>

                        {/* Facilities Badges */}
                        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-1.5 text-[11px]">
                          {s.wheelchairAccessible && (
                            <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                              ♿ Wheelchair Accessible
                            </span>
                          )}
                          {s.hasMedical && (
                            <span className="rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 font-bold">
                              🏥 EMT Medical Post
                            </span>
                          )}
                          <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-slate-600">
                            {s.facilities}
                          </span>
                        </div>
                      </div>

                      <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setActiveTab("map")}
                          className="text-xs font-bold text-[#005288] hover:underline cursor-pointer"
                        >
                          📍 Show on Weather Map
                        </button>

                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition"
                        >
                          🗺️ Get Directions
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── TAB 5: NEARBY VOLUNTEERS & RESPONDERS ── */}
          {activeTab === "volunteers" && (
            <div className="mt-8 space-y-6 animate-fade-in">
              {/* ── Volunteer Join CTA Banner ── */}
              <div className="rounded-3xl border border-blue-200/90 bg-gradient-to-r from-blue-50/90 via-amber-50/60 to-white p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#005288] text-2xl text-white shadow-md shadow-blue-600/20">
                    🤝
                  </span>
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-blue-200 px-2.5 py-0.5 text-[10px] font-bold text-[#005288] uppercase tracking-wider mb-1">
                      <span>🇱🇰</span> Certified Emergency Volunteers
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                      Want to Help Your Community in Floods & Disasters?
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-xl leading-relaxed">
                      Apply to join the Sri Lanka Emergency Volunteer Corps. Submit your National Identity Card (NIC) details and reason to join for vetting by the District Volunteer Coordinator.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 self-start md:self-center">
                  <button
                    type="button"
                    onClick={() => setVolunteerSubTab("apply")}
                    className="rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:opacity-90 cursor-pointer flex items-center gap-1.5"
                    style={{ backgroundColor: "#005288" }}
                  >
                    <span>✍️ Apply as a Volunteer</span>
                  </button>
                  {myVolApps.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setVolunteerSubTab("my_apps")}
                      className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 transition cursor-pointer shadow-2xs"
                    >
                      My Status ({myVolApps.length})
                    </button>
                  )}
                </div>
              </div>

              {/* ── Sub-tabs Switcher ── */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
                <div className="inline-flex items-center rounded-2xl bg-slate-100 p-1 border border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => setVolunteerSubTab("responders")}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${volunteerSubTab === "responders"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                      }`}
                  >
                    <span>🧑‍🚒 Responders on Duty</span>
                    <span className="rounded-full bg-slate-200 px-1.5 py-0.2 text-[10px] text-slate-700">
                      {sortedVolunteers.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setVolunteerSubTab("apply")}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${volunteerSubTab === "apply"
                      ? "bg-white text-[#005288] shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                      }`}
                  >
                    <span>✍️ Volunteer Application Form</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setVolunteerSubTab("my_apps")}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${volunteerSubTab === "my_apps"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                      }`}
                  >
                    <span>📋 My Application Status</span>
                    {myVolApps.length > 0 && (
                      <span className="rounded-full bg-[#005288] px-1.5 py-0.2 text-[10px] text-white">
                        {myVolApps.length}
                      </span>
                    )}
                  </button>
                </div>

                <span className="text-xs text-slate-500 font-semibold hidden sm:inline">
                  District: <strong>Ratnapura & Islandwide</strong>
                </span>
              </div>

              {/* ── SUB-VIEW 1: APPLICATION FORM ── */}
              {volunteerSubTab === "apply" && (
                <VolunteerApplicationForm
                  onSuccess={() => setVolunteerSubTab("my_apps")}
                  onCancel={() => setVolunteerSubTab("responders")}
                />
              )}

              {/* ── SUB-VIEW 2: MY APPLICATION STATUS ── */}
              {volunteerSubTab === "my_apps" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-slate-900">
                      Your Volunteer Application Submissions
                    </h3>
                    <button
                      type="button"
                      onClick={() => setVolunteerSubTab("apply")}
                      className="text-xs font-bold text-[#005288] hover:underline"
                    >
                      + Submit New Application
                    </button>
                  </div>

                  {myVolApps.length === 0 ? (
                    <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
                      <p className="text-2xl mb-2">📭</p>
                      <p className="font-bold text-slate-800 text-sm">No applications recorded on this device.</p>
                      <p className="mt-1">Fill out the form with your NIC details to apply as an Emergency Volunteer.</p>
                      <button
                        type="button"
                        onClick={() => setVolunteerSubTab("apply")}
                        className="mt-4 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs"
                        style={{ backgroundColor: "#005288" }}
                      >
                        Apply Now
                      </button>
                    </div>
                  ) : (
                    <div className="grid gap-4">
                      {myVolApps.map((app) => (
                        <div
                          key={app.id}
                          className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs hover:shadow-sm transition"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-3">
                              <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-xl border border-blue-200">
                                🧑‍🚒
                              </span>
                              <div>
                                <div className="flex items-center gap-2">
                                  <h4 className="font-bold text-sm text-slate-900">{app.fullName}</h4>
                                  <span className="font-mono text-xs font-semibold text-[#005288]">({app.id})</span>
                                </div>
                                <p className="text-xs text-slate-500">
                                  {app.district} District · {app.city} · Applied {new Date(app.appliedAt).toLocaleDateString()}
                                </p>
                              </div>
                            </div>

                            <div>
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${app.status === "approved"
                                  ? "bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs"
                                  : app.status === "rejected"
                                    ? "bg-rose-100 text-rose-800 border border-rose-300"
                                    : "bg-amber-100 text-amber-800 border border-amber-300"
                                  }`}
                              >
                                <span
                                  className={`h-2 w-2 rounded-full ${app.status === "approved"
                                    ? "bg-emerald-600"
                                    : app.status === "rejected"
                                      ? "bg-rose-600"
                                      : "bg-amber-500 animate-pulse"
                                    }`}
                                />
                                {app.status === "approved"
                                  ? "✓ Verified & Approved Volunteer"
                                  : app.status === "rejected"
                                    ? "✕ Application Declined"
                                    : "⏳ Pending Coordinator Review"}
                              </span>
                            </div>
                          </div>

                          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                            <div className="rounded-xl bg-[#f8f9fa] p-2.5 border border-slate-200">
                              <span className="text-[10px] font-bold uppercase text-slate-400 block">NIC Number</span>
                              <span className="font-mono font-bold text-slate-900 text-[13px]">{app.nicNumber}</span>
                            </div>
                            <div className="rounded-xl bg-[#f8f9fa] p-2.5 border border-slate-200">
                              <span className="text-[10px] font-bold uppercase text-slate-400 block">Location Address</span>
                              <span className="text-slate-700">{app.location}</span>
                            </div>
                            <div className="rounded-xl bg-[#f8f9fa] p-2.5 border border-slate-200">
                              <span className="text-[10px] font-bold uppercase text-slate-400 block">City & Postal Code</span>
                              <span className="text-slate-700">{app.city} ({app.postalCode})</span>
                            </div>
                          </div>

                          <div className="mt-3">
                            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                              Reason for Joining as Volunteer:
                            </span>
                            <p className="rounded-xl bg-[#f8f9fa] border border-slate-200 p-2.5 text-xs text-slate-700 italic">
                              &ldquo;{app.reason}&rdquo;
                            </p>
                          </div>

                          {/* Coordinator Reviewer Remarks / Feedback */}
                          {(app.reviewedBy || app.reviewNotes) && (
                            <div
                              className={`mt-3 rounded-2xl p-3 border text-xs ${app.status === "approved"
                                ? "bg-emerald-50/80 border-emerald-200 text-emerald-900"
                                : app.status === "rejected"
                                  ? "bg-rose-50/80 border-rose-200 text-rose-900"
                                  : "bg-amber-50/80 border-amber-200 text-amber-900"
                                }`}
                            >
                              <div className="flex items-center justify-between font-bold text-[11px] mb-1">
                                <span>
                                  {app.status === "approved"
                                    ? "✓ Coordinator Verification & Deployment Remarks:"
                                    : app.status === "rejected"
                                      ? "✕ Reviewer Feedback / Reason for Decline:"
                                      : "Coordinator Note:"}
                                </span>
                                {app.reviewedBy && (
                                  <span className="font-normal text-slate-500">
                                    by {app.reviewedBy}
                                  </span>
                                )}
                              </div>
                              {app.reviewNotes && (
                                <p className="italic font-medium">{app.reviewNotes}</p>
                              )}
                            </div>
                          )}

                          {/* Re-apply action if declined */}
                          {app.status === "rejected" && (
                            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                              <span className="text-xs text-rose-700 font-medium">
                                Review the coordinator remarks above and submit an updated application.
                              </span>
                              <button
                                type="button"
                                onClick={() => setVolunteerSubTab("apply")}
                                className="rounded-xl px-3.5 py-1.5 text-xs font-bold text-white shadow-xs cursor-pointer hover:opacity-90"
                                style={{ backgroundColor: "#005288" }}
                              >
                                Re-Apply / Update Details →
                              </button>
                            </div>
                          )}

                          {app.nicImageUrl && (
                            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                              <div className="flex items-center gap-2.5">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={app.nicImageUrl}
                                  alt="NIC Card"
                                  className="h-10 w-16 object-cover rounded-lg border border-slate-300"
                                />
                                <span className="text-xs text-slate-500">NIC Photo Uploaded</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setPreviewNicModal(app)}
                                className="text-xs font-bold text-[#005288] hover:underline cursor-pointer"
                              >
                                Inspect NIC Document →
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── SUB-VIEW 3: ACTIVE RESPONDERS LIST ── */}
              {volunteerSubTab === "responders" && (
                <div className="grid gap-4 md:grid-cols-2">
                  {sortedVolunteers.map((v) => (
                    <div
                      key={v.id}
                      className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-2xl border border-blue-100 shrink-0">
                              🧑‍🚒
                            </span>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-900 text-base">{v.name}</span>
                                <span className="rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[9px] font-bold text-blue-700">
                                  Verified ✓
                                </span>
                              </div>
                              <p className="text-xs text-[#005288] font-bold mt-0.5">
                                📍 {v.distanceKm} km from your live location
                              </p>
                            </div>
                          </div>

                          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 uppercase">
                            {v.availability || "Available"}
                          </span>
                        </div>

                        <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                          <div>
                            <span className="font-bold text-slate-700">Verified Skills: </span>
                            <span>{v.skills}</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setActiveTab("map")}
                          className="text-xs font-bold text-[#005288] hover:underline cursor-pointer"
                        >
                          📍 Locate on Map
                        </button>

                        {v.phone && (
                          <a
                            href={`tel:${v.phone}`}
                            className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white transition flex items-center gap-1.5 shadow-xs"
                          >
                            <span>📞</span>
                            <span>Call Responder</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* ========================================================
          NIC DOCUMENT PREVIEW MODAL
          ======================================================== */}
        {previewNicModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
            <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">National Identity Card Document</h3>
                  <p className="text-xs text-slate-500 font-mono">
                    {previewNicModal.fullName} · NIC: {previewNicModal.nicNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewNicModal(null)}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-500 hover:bg-slate-100"
                >
                  ✕
                </button>
              </div>

              <div className="relative h-64 w-full rounded-2xl overflow-hidden border border-slate-300 bg-slate-100 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewNicModal.nicImageUrl}
                  alt="NIC Document Preview"
                  className="max-h-full max-w-full object-contain"
                />
              </div>

              <div className="mt-4 text-xs text-slate-600 space-y-1">
                <p>
                  <strong>Location:</strong> {previewNicModal.location}, {previewNicModal.city}, {previewNicModal.district} ({previewNicModal.postalCode})
                </p>
                <p>
                  <strong>Reason to Join:</strong> &ldquo;{previewNicModal.reason}&rdquo;
                </p>
              </div>

              <div className="mt-5 text-right">
                <button
                  type="button"
                  onClick={() => setPreviewNicModal(null)}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xs"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================
          INQUIRY DETAIL MODAL
          ======================================================== */}
        {selectedInquiry && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
            <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200">
              <button
                type="button"
                onClick={() => setSelectedInquiry(null)}
                className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 text-xl font-bold cursor-pointer"
              >
                ✕
              </button>

              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-[#005288]">
                  {selectedInquiry.referenceCode}
                </span>
                <span className="text-slate-300">·</span>
                <Badge tone={statusTone(selectedInquiry.status)}>
                  {selectedInquiry.status.replace("_", " ")}
                </Badge>
              </div>

              <h3 className="mt-2 text-xl font-bold text-slate-900">
                {selectedInquiry.title}
              </h3>

              <div className="mt-4 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5 text-slate-600">
                <div>📍 <strong>Location:</strong> {selectedInquiry.locationText}</div>
                <div>👥 <strong>People Affected:</strong> {selectedInquiry.peopleAffected}</div>
                <div>📅 <strong>Submitted:</strong> {fmtDate(selectedInquiry.createdAt)}</div>
                {selectedInquiry.description && (
                  <div className="pt-2 border-t border-slate-200/80 text-slate-700 leading-relaxed">
                    <strong>Notes:</strong> {selectedInquiry.description}
                  </div>
                )}
              </div>

              {/* Stepper / Completion Status */}
              {["fulfilled", "closed", "resolved"].includes(selectedInquiry.status.toLowerCase()) ? (
                <div className="mt-5 rounded-2xl bg-gradient-to-r from-emerald-50 via-emerald-100/50 to-emerald-50/30 border border-emerald-200/80 p-4 flex items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-bold text-base shadow-xs shrink-0 ring-2 ring-emerald-200">
                      ✓
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-emerald-950">Assistance Request Completed & Verified</h4>
                      <p className="text-[11px] text-emerald-700/90 mt-0.5">Field operations confirmed relief dispatch was delivered successfully.</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100/90 px-3 py-1 rounded-full border border-emerald-200/70 shrink-0">
                    Resolved ✓
                  </span>
                </div>
              ) : (
                <div className="mt-5">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#005288] animate-ping inline-block" />
                      <span>Dispatch Progress Status</span>
                    </span>
                    <span className="text-[#005288] font-black uppercase">{selectedInquiry.status.replace("_", " ")}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {PROGRESS_STEPS.map((step, i) => {
                      const currentIdx = PROGRESS_STEPS.indexOf(selectedInquiry.status);
                      const isDone = i < currentIdx;
                      const isCurrent = i === currentIdx;
                      return (
                        <div
                          key={step}
                          className={`h-2.5 flex-1 rounded-full transition-all ${isDone
                            ? "bg-emerald-500"
                            : isCurrent
                              ? "bg-[#005288] shadow-[0_0_8px_rgba(0, 82, 136, 0.5)]"
                              : "bg-slate-200"
                            }`}
                          title={step}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Feedback display if fulfilled */}
              {selectedInquiry.feedbackRating && (
                <div className="mt-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                  <span className="font-bold">Citizen Rating: </span>
                  <span>{"★".repeat(selectedInquiry.feedbackRating)}</span>
                  {selectedInquiry.feedbackComment && (
                    <p className="mt-0.5 italic">"{selectedInquiry.feedbackComment}"</p>
                  )}
                </div>
              )}

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedInquiry(null)}
                  className="rounded-xl px-5 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                >
                  Close Details
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </ClassicCitizenShell>
  );
}

export default function ClassicCitizenDashboard() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-[#f8f9fa]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#005288] border-t-transparent" />
        </div>
      }
    >
      <CitizenDashboardContent />
    </Suspense>
  );
}

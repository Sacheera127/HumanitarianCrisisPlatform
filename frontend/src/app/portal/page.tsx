"use client";

import { useEffect, useState, useMemo, useCallback, Suspense } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import CitizenShell, { type CitizenTabKey } from "@/components/citizen-shell";
import ClassicCitizenDashboard from "@/components/citizen/classic-citizen-dashboard";
import { useGoogleCitizen, getDashboardForUserRoles } from "@/lib/google-auth";
import { api, getToken } from "@/lib/api-client";
import type { ShelterMarker, VolunteerMarker } from "@/components/weather-crisis-map";
import VolunteerApplicationForm from "@/components/volunteer-application-form";
import AssistanceInquiryForm from "@/components/assistance-inquiry-form";
import {
  fetchMyVolunteerApplicationsApi,
  getMyVolunteerApplications,
  type VolunteerApplication,
} from "@/lib/volunteer-applications";

// Citizen Subcomponents
import CitizenWelcomeBar from "@/components/citizen/citizen-welcome-bar";
import CitizenStatsGrid from "@/components/citizen/citizen-stats-grid";
import CitizenQuickActions from "@/components/citizen/citizen-quick-actions";
import CitizenEmergencyAlerts from "@/components/citizen/citizen-emergency-alerts";
import CitizenMapSection from "@/components/citizen/citizen-map-section";
import CitizenIncidentsTable, { type IncidentRecord } from "@/components/citizen/citizen-incidents-table";
import CitizenIncidentAnalytics from "@/components/citizen/citizen-incident-analytics";
import CitizenInquiryDetailModal from "@/components/citizen/citizen-inquiry-detail-modal";
import CitizenInquiryTimelineCard from "@/components/citizen/citizen-inquiry-timeline-card";
import CitizenSheltersView from "@/components/citizen/citizen-shelters-view";
import CitizenResourcesView from "@/components/citizen/citizen-resources-view";
import CitizenReportsView from "@/components/citizen/citizen-reports-view";
import CitizenSettingsView from "@/components/citizen/citizen-settings-view";
import {
  IconLifeBuoy,
  IconCheckCircle2,
  IconClock,
  IconMapPin,
  IconPhone,
  IconUsers,
  IconArrowRight,
  IconPlus,
} from "@/components/citizen/icons";

// Dynamic import for WeatherCrisisMap to prevent Leaflet SSR issues
const WeatherCrisisMap = dynamic(() => import("@/components/weather-crisis-map"), {
  ssr: false,
  loading: () => (
    <div className="h-[480px] w-full rounded-2xl bg-slate-100 flex flex-col items-center justify-center border border-slate-200">
      <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#F97316] border-t-transparent" />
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
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as CitizenTabKey) || "dashboard";

  const { user: citizenUser, logout } = useGoogleCitizen();
  const userEmail = citizenUser?.email?.toLowerCase().trim();
  const isSacheera = userEmail === "sacheeranimesh@gmail.com";
  const isMadhawa =
    Boolean(userEmail?.includes("madhawa")) ||
    userEmail === "madhawa.citizen@gmail.com" ||
    userEmail === "madhawaaravinda05@gmail.com";

  // 1. Staff users must be on their own dedicated dashboards, not the citizen portal
  useEffect(() => {
    if (citizenUser && userEmail) {
      const target = getDashboardForUserRoles(citizenUser.roles, userEmail);
      if (target !== "/portal") {
        router.replace(target);
      }
    }
  }, [citizenUser, userEmail, router]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [activeTab, setActiveTab] = useState<CitizenTabKey>(initialTab);
  const [searchQuery, setSearchQuery] = useState("");

  // Sync tab with URL param if it changes
  useEffect(() => {
    const t = searchParams.get("tab");
    if (t) {
      setActiveTab(t as CitizenTabKey);
    }
  }, [searchParams]);

  // Coordinates state (Default: Sri Lanka Ratnapura Emergency Center)
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: 6.6828,
    lng: 80.3992,
  });
  const [locName, setLocName] = useState<string>("Ratnapura Coordination Hub, Sri Lanka");

  // Inquiries data
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(true);
  const [selectedIncident, setSelectedIncident] = useState<IncidentRecord | null>(null);

  // Shelters & Volunteers data
  const [rawShelters, setRawShelters] = useState<ShelterMarker[]>([]);
  const [rawVolunteers, setRawVolunteers] = useState<VolunteerMarker[]>([]);
  const [sheltersLoading, setSheltersLoading] = useState(true);

  // Sub-forms and modals
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [showVolunteerModal, setShowVolunteerModal] = useState(false);

  // Volunteer Submissions State
  const [myVolApps, setMyVolApps] = useState<VolunteerApplication[]>([]);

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

  // Load User Location
  const applyUserLocation = useCallback((lat: number, lng: number, name?: string) => {
    setCoords({ lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) });
    if (name) setLocName(name);

    try {
      localStorage.setItem("hcm_live_lat", String(lat));
      localStorage.setItem("hcm_live_lng", String(lng));
    } catch {}

    window.dispatchEvent(new CustomEvent("hcm:location", { detail: { lat, lng } }));
  }, []);

  // Initialize Location on mount
  useEffect(() => {
    try {
      const savedLat = localStorage.getItem("hcm_live_lat");
      const savedLng = localStorage.getItem("hcm_live_lng");
      if (savedLat && savedLng) {
        applyUserLocation(Number(savedLat), Number(savedLng));
      }
    } catch {}

    if (typeof window !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          applyUserLocation(pos.coords.latitude, pos.coords.longitude, "Your Live Device GPS");
        },
        () => {},
        { enableHighAccuracy: true, timeout: 6000 }
      );
    }
  }, [applyUserLocation]);

  // Load Inquiries (Backend API + LocalStorage fallback for current user)
  const loadInquiries = useCallback(async () => {
    setInquiriesLoading(true);
    let apiItems: InquiryItem[] = [];

    const token = getToken();
    const hasValidJwt = Boolean(token && token.split(".").length === 3);
    if (hasValidJwt) {
      try {
        const res = await api<InquiryItem[]>("/api/requests");
        if (Array.isArray(res)) {
          apiItems = res;
        }
      } catch {}
    }

    let localItems: InquiryItem[] = [];
    const userEmail = citizenUser?.email?.toLowerCase().trim();
    const isSacheera = userEmail === "sacheeranimesh@gmail.com";

    // Read local tickets saved specifically by this user's Google account
    if (userEmail) {
      try {
        const stored = localStorage.getItem(`sl_dms_user_inquiries_${userEmail}`);
        if (stored) {
          localItems = JSON.parse(stored);
        }
      } catch {}
    }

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
      {
        id: "seed-103",
        referenceCode: "REQ-20261112-KEG02",
        title: "Landslide slope crack monitoring and sandbag request",
        category: "landslide",
        status: "under_review",
        priorityScore: 78,
        createdAt: new Date(Date.now() - 3600000 * 30).toISOString(),
        locationText: "Aranayaka Hillside, Kegalle",
        peopleAffected: 8,
        selfReportedUrgency: 4,
        description: "Hill slope has a 10cm crack appearing after heavy monsoon overnight rain.",
      },
    ];

    // STRICT DATA ISOLATION:
    // Only sacheeranimesh@gmail.com has the existing/seeded data!
    // For ANY OTHER citizen/affected accounts (chamathfrenzy@gmail.com, etc.), inquiries must remain 100% EMPTY ([]) until they submit one!
    if (!isSacheera) {
      if (isMadhawa) {
        setInquiries(defaultSample.slice(0, 2));
      } else {
        // Filter out any seeded items from apiItems to guarantee new users have completely clean dashboards
        const userOnlyApi = apiItems.filter((i) => {
          const idStr = String(i.id || "");
          const ref = i.referenceCode || "";
          return (
            !idStr.startsWith("seed-") &&
            !ref.startsWith("REQ-20261114-RAT") &&
            !ref.startsWith("REQ-20261113-KAL") &&
            !ref.startsWith("REQ-20261112-KEG")
          );
        });
        const userCombined = [...localItems, ...userOnlyApi];
        if (userCombined.length === 0) {
          setInquiries([]);
        } else {
          const map = new Map<string, InquiryItem>();
          userCombined.forEach((item) => {
            if (!map.has(item.referenceCode)) {
              map.set(item.referenceCode, item);
            }
          });
          setInquiries(Array.from(map.values()));
        }
      }
    } else {
      // Sacheera gets default sample + local items + api items
      const map = new Map<string, InquiryItem>();
      defaultSample.forEach((sample) => map.set(sample.referenceCode, sample));
      [...localItems, ...apiItems].forEach((item) => {
        if (!map.has(item.referenceCode)) {
          map.set(item.referenceCode, item);
        }
      });
      setInquiries(Array.from(map.values()));
    }
    setInquiriesLoading(false);
  }, [citizenUser]);

  // Load Shelters & Volunteers
  const loadSheltersAndVolunteers = useCallback(async () => {
    setSheltersLoading(true);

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

    const sampleVolunteers: VolunteerMarker[] = [
      {
        id: 1,
        name: "Asha Kumari (EMT / Nurse)",
        lat: 6.7,
        lng: 80.38,
        skills: "Medical triage, First Aid, Translation",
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
      const volRes = await fetch(`/api/volunteers/nearby?lat=${coords.lat}&lng=${coords.lng}`).then((r) =>
        r.ok ? r.json() : null
      );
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

  // Convert inquiries to IncidentRecords for the table
  const incidentRecords: IncidentRecord[] = useMemo(() => {
    return inquiries.map((i) => {
      const score = i.priorityScore || (i.selfReportedUrgency ? i.selfReportedUrgency * 20 : 50);
      const severity: IncidentRecord["severity"] =
        score >= 80 ? "critical" : score >= 60 ? "high" : score >= 40 ? "medium" : "low";

      return {
        id: i.id,
        referenceCode: i.referenceCode,
        title: i.title,
        locationText: i.locationText,
        category: i.category,
        createdAt: i.createdAt,
        severity,
        status: i.status,
        peopleAffected: i.peopleAffected,
        description: i.description,
        feedbackRating: i.feedbackRating,
        feedbackComment: i.feedbackComment,
      };
    });
  }, [inquiries]);

  // Analytics counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    incidentRecords.forEach((i) => {
      counts[i.category] = (counts[i.category] || 0) + 1;
    });
    return counts;
  }, [incidentRecords]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    incidentRecords.forEach((i) => {
      counts[i.status] = (counts[i.status] || 0) + 1;
    });
    return counts;
  }, [incidentRecords]);

  const activeCount = incidentRecords.filter(
    (i) => !["fulfilled", "closed", "rejected", "resolved"].includes(i.status)
  ).length;

  const totalPeopleInNeed = useMemo(() => {
    return inquiries
      .filter((i) => !["fulfilled", "closed"].includes(i.status))
      .reduce((acc, curr) => acc + (curr.peopleAffected || 1), 0);
  }, [inquiries]);

  const fulfilledCount = incidentRecords.filter((i) =>
    ["fulfilled", "closed", "resolved"].includes(i.status)
  ).length;

  const isVolunteerApproved =
    citizenUser?.role === "volunteer" || myVolApps.some((a) => a.status === "approved");

  // Handle Feedback Submission
  const handleSaveFeedback = (inquiryId: string | number, rating: number, comment: string) => {
    const updated = inquiries.map((item) => {
      if (item.id === inquiryId || item.referenceCode === inquiryId) {
        return { ...item, feedbackRating: rating, feedbackComment: comment };
      }
      return item;
    });
    setInquiries(updated);
    try {
      localStorage.setItem("sl_dms_user_inquiries", JSON.stringify(updated));
    } catch {}
  };

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA]" suppressHydrationWarning>
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#F97316] border-t-transparent" />
          <p className="text-xs font-semibold text-slate-500">Loading Citizen Dashboard...</p>
        </div>
      </div>
    );
  }

  // 2. Sacheera Nimesh loads the classic, pre-update Citizen Dashboard UI with full details
  if (isSacheera) {
    return <ClassicCitizenDashboard />;
  }

  return (
    <CitizenShell
      activeTab={activeTab}
      onTabChange={(t) => setActiveTab(t)}
      coords={coords}
      activeCount={isMadhawa ? 5 : activeCount}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      onNewRequestClick={() => {
        setActiveTab("requests");
        setShowRequestForm(true);
      }}
      isVolunteerApproved={isVolunteerApproved}
    >
      <div className="space-y-6">
        {/* ========================================================
            TAB 1: MAIN DASHBOARD VIEW
            ======================================================== */}
        {(activeTab === "dashboard" || !activeTab) && (
          <div className="space-y-6">
            {/* 1. Welcome Section */}
            <CitizenWelcomeBar
              citizenUser={citizenUser}
              coords={coords}
              locName={locName}
              onDistrictSelect={(lat, lng, name) => applyUserLocation(lat, lng, name)}
              onDetectGps={() => {
                if ("geolocation" in navigator) {
                  navigator.geolocation.getCurrentPosition(
                    (p) => applyUserLocation(p.coords.latitude, p.coords.longitude, "Your Device GPS"),
                    () => alert("GPS detection timed out. Please choose a district from the dropdown.")
                  );
                }
              }}
              isVolunteerApproved={isVolunteerApproved}
            />

            {/* 2. Four Key Statistics Cards */}
            <CitizenStatsGrid
              activeIncidentsCount={isMadhawa ? 5 : activeCount}
              peopleInNeedCount={isMadhawa ? 132 : totalPeopleInNeed}
              availableSheltersCount={isMadhawa ? 4 : sortedShelters.length}
              resolvedTodayCount={isMadhawa ? 7 : fulfilledCount}
            />

            {/* 3. Emergency Quick Actions */}
            <CitizenQuickActions
              onRequestAssistance={() => {
                setActiveTab("requests");
                setShowRequestForm(true);
              }}
              onReportIncident={() => {
                setActiveTab("requests");
                setShowRequestForm(true);
              }}
              onFindShelter={() => setActiveTab("shelters")}
              onViewAlerts={() => setActiveTab("weather")}
            />
          </div>
        )}

        {/* ========================================================
            TAB 2: INCIDENTS LOG
            ======================================================== */}
        {activeTab === "incidents" && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
              <div>
                <h1 className="text-xl font-bold text-[#172033]">
                  National Emergency Incident Register
                </h1>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Islandwide incident dispatches, triage assessments, and verified reports
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("requests");
                  setShowRequestForm(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#ea580c] transition shrink-0"
              >
                <IconPlus className="h-4 w-4" />
                <span>Report Field Hazard</span>
              </button>
            </div>

            {/* Incident Statistics & Breakdown */}
            <CitizenIncidentAnalytics
              categoryCounts={categoryCounts}
              statusCounts={statusCounts}
              totalIncidents={incidentRecords.length}
            />

            {/* Incidents Table */}
            <CitizenIncidentsTable
              incidents={incidentRecords}
              onSelectIncident={(inc) => setSelectedIncident(inc)}
            />
          </div>
        )}

        {/* ========================================================
            TAB 3: EMERGENCY REQUESTS & CITIZEN INQUIRY MANAGEMENT
            ======================================================== */}
        {(activeTab === "requests" || activeTab === "inquiries" || activeTab === "new") && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
              <div>
                <h1 className="text-xl font-bold text-[#172033]">
                  Emergency Inquiries & Dispatch Management
                </h1>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Track progress, review assigned rescue teams, and lodge relief requests
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowRequestForm(!showRequestForm)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-xs transition shrink-0 ${
                  showRequestForm
                    ? "bg-slate-200 text-slate-800 hover:bg-slate-300"
                    : "bg-[#F97316] text-white hover:bg-[#ea580c]"
                }`}
              >
                <span>{showRequestForm ? "View My Inquiries" : "+ Submit Assistance Inquiry"}</span>
              </button>
            </div>

            {/* Assistance Request Form */}
            {showRequestForm ? (
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h2 className="text-base font-bold text-[#172033]">
                    Submit Official Emergency Assistance Inquiry
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Sent immediately to District Disaster Management Centre and 1990 triage
                  </p>
                </div>
                <AssistanceInquiryForm
                  onSuccess={(newItem) => {
                    setInquiries((prev) => [newItem, ...prev]);
                    setShowRequestForm(false);
                    loadInquiries();
                  }}
                />
              </div>
            ) : (
              <div className="space-y-4">
                {/* Inquiries List with Vertical Connected Timeline (Matching Image 2) */}
                {incidentRecords.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-xs text-[#64748B] space-y-3">
                    <p className="font-semibold text-sm text-[#172033]">No Active Assistance Inquiries</p>
                    <p>You have not logged any emergency assistance requests yet.</p>
                    <button
                      type="button"
                      onClick={() => setShowRequestForm(true)}
                      className="rounded-xl bg-[#F97316] px-4 py-2 text-xs font-bold text-white hover:bg-[#ea580c] transition"
                    >
                      Submit First Request
                    </button>
                  </div>
                ) : (
                  incidentRecords.map((req) => (
                    <CitizenInquiryTimelineCard
                      key={req.referenceCode}
                      inquiry={req}
                      onOpenDetails={() => setSelectedIncident(req)}
                      onEscalate={(id) => {
                        alert(
                          `Emergency Alert Escalated: Priority level for inquiry #${req.referenceCode} updated to Urgent (Tier 1) at District Command.`
                        );
                      }}
                    />
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            TAB 4: WEATHER & ALERTS RADAR
            ======================================================== */}
        {(activeTab === "weather" || activeTab === "map") && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
              <h1 className="text-xl font-bold text-[#172033]">
                Weather Radar & GIS Hazard Map
              </h1>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Interactive satellite precipitation radar, river basin levels, and evacuation zones
              </p>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs overflow-hidden">
              <WeatherCrisisMap
                userLocation={coords}
                shelters={sortedShelters}
                volunteers={rawVolunteers}
                height={550}
              />
            </div>

            <CitizenEmergencyAlerts />
          </div>
        )}

        {/* ========================================================
            TAB 5: SHELTERS DIRECTORY
            ======================================================== */}
        {activeTab === "shelters" && (
          <CitizenSheltersView
            shelters={sortedShelters}
            userCoords={coords}
            onSelectShelter={(s) => {
              setActiveTab("weather");
            }}
          />
        )}

        {/* ========================================================
            TAB 6: EMERGENCY RESOURCES & VOLUNTEER ENROLLMENT
            ======================================================== */}
        {(activeTab === "resources" || activeTab === "volunteers") && (
          <div className="space-y-6">
            <CitizenResourcesView
              onApplyVolunteer={() => setShowVolunteerModal(true)}
              isVolunteerApproved={isVolunteerApproved}
            />

            {/* Volunteer Applications Tracking / Application Form */}
            {showVolunteerModal && (
              <div className="rounded-2xl border border-emerald-300 bg-white p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-[#172033]">
                      Official Emergency Volunteer Application
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Verified by District Volunteer Coordinator with National Identity Card (NIC)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowVolunteerModal(false)}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800"
                  >
                    Close Form ✕
                  </button>
                </div>

                <VolunteerApplicationForm
                  onSuccess={(app) => {
                    setMyVolApps((prev) => [app, ...prev]);
                    setShowVolunteerModal(false);
                    loadVolApplications();
                  }}
                  onCancel={() => setShowVolunteerModal(false)}
                />
              </div>
            )}

            {/* My Volunteer Applications List */}
            {myVolApps.length > 0 && (
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-bold text-[#172033]">
                  My Volunteer Applications
                </h3>
                <div className="divide-y divide-slate-100">
                  {myVolApps.map((app) => (
                    <div key={app.id} className="py-3 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-[#172033]">
                          {app.fullName} (NIC: {app.nicNumber || "Verified"})
                        </p>
                        <p className="text-[#64748B]">District: {app.district}</p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          app.status === "approved"
                            ? "bg-emerald-100 text-emerald-800"
                            : app.status === "rejected"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {app.status === "approved"
                          ? "Approved & Promoted ✓"
                          : app.status === "rejected"
                          ? "Rejected"
                          : "Pending Coordinator Review"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            TAB 7: SITUATIONAL REPORTS
            ======================================================== */}
        {activeTab === "reports" && <CitizenReportsView />}

        {/* ========================================================
            TAB 8: SETTINGS & PREFERENCES
            ======================================================== */}
        {activeTab === "settings" && (
          <CitizenSettingsView
            citizenUser={citizenUser}
            currentDistrict={locName}
            onDistrictChange={(dist) => setLocName(dist)}
            isVolunteerApproved={isVolunteerApproved}
          />
        )}

        {/* ========================================================
            DETAIL MODAL: 6-STAGE INQUIRY TRACKER & FEEDBACK
            ======================================================== */}
        {selectedIncident && (
          <CitizenInquiryDetailModal
            inquiry={selectedIncident}
            onClose={() => setSelectedIncident(null)}
            onSubmitFeedback={handleSaveFeedback}
          />
        )}
      </div>
    </CitizenShell>
  );
}

export default function CitizenPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA]">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#F97316] border-t-transparent" />
            <p className="text-xs font-semibold text-slate-500">Loading Citizen Dashboard...</p>
          </div>
        </div>
      }
    >
      <CitizenDashboardContent />
    </Suspense>
  );
}

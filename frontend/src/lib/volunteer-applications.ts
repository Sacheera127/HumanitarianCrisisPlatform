"use client";

export interface VolunteerApplication {
  id: string; // e.g. "VOL-2026-7842"
  fullName: string;
  email: string;
  phone: string;
  nicNumber: string; // Sri Lanka NIC number (9 digits + V/X or 12 digits)
  nicImageUrl: string; // Base64 data URL or photo preview URL
  location: string; // Street address / landmark
  district: string; // Sri Lanka district
  city: string; // City / Town
  postalCode: string; // Postal code
  reason: string; // Reason to join as a volunteer
  skills: string[]; // Selected skill tags
  availability: string; // "available" | "weekends" | "on_call" | "emergency_only"
  status: "pending" | "approved" | "rejected";
  appliedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNotes?: string;
  isSample?: boolean;
}

export const SRI_LANKA_DISTRICTS_LIST = [
  "Ratnapura",
  "Colombo",
  "Gampaha",
  "Kalutara",
  "Kandy",
  "Kegalle",
  "Galle",
  "Matara",
  "Hambantota",
  "Kurunegala",
  "Puttalam",
  "Matale",
  "Nuwara Eliya",
  "Badulla",
  "Monaragala",
  "Anuradhapura",
  "Polonnaruwa",
  "Trincomalee",
  "Batticaloa",
  "Ampara",
  "Jaffna",
  "Kilinochchi",
  "Mannar",
  "Vavuniya",
  "Mullaitivu",
] as const;

export const VOLUNTEER_SKILL_OPTIONS = [
  { id: "first_aid", label: "First Aid & Paramedic", icon: "🩺" },
  { id: "search_rescue", label: "Search & Rescue", icon: "🚨" },
  { id: "boat_navigation", label: "Boat Navigation / Water Rescue", icon: "🚤" },
  { id: "driving_4x4", label: "Heavy Vehicle & 4x4 Driving", icon: "🚙" },
  { id: "food_ration", label: "Food Distribution & Cooking", icon: "🍚" },
  { id: "counseling", label: "Counseling & Psychological Support", icon: "🤝" },
  { id: "logistics", label: "Logistics, Warehousing & Tallying", icon: "📦" },
  { id: "communications", label: "Ham Radio & Field Telecoms", icon: "📡" },
] as const;

export const AVAILABILITY_OPTIONS = [
  { value: "emergency_only", label: "Immediate 24/7 Red Alert Deployment" },
  { value: "available", label: "Daily General Active Availability" },
  { value: "weekends", label: "Weekends & Public Holidays" },
  { value: "on_call", label: "On-Call / Standby Notice" },
] as const;

const STORAGE_KEY = "sl_dms_volunteer_applications";
const MY_SUBMISSIONS_KEY = "sl_dms_my_volunteer_submission_ids";

// Coordinator-only sample applicants for demonstration in the Coordinator review dashboard
export const COORDINATOR_SAMPLE_APPLICATIONS: VolunteerApplication[] = [
  {
    id: "VOL-2026-8912",
    fullName: "Kasun Thiwanka Perera",
    email: "kasun.perera@gmail.com",
    phone: "+94 77 458 9123",
    nicNumber: "199428503140",
    nicImageUrl: "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=600&h=380&q=80",
    location: "No. 45/A, Temple Road, Weralupe",
    district: "Ratnapura",
    city: "Ratnapura Town",
    postalCode: "70000",
    reason: "I have lived in Ratnapura for 25 years and witnessed frequent Kalu Ganga flood inundations. I own a motor boat and hold certified St. John Ambulance First Aid qualifications. I want to actively assist the coordination team during flood rescues and elderly evacuations.",
    skills: ["First Aid & Paramedic", "Search & Rescue", "Boat Navigation"],
    availability: "emergency_only",
    status: "pending",
    appliedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    isSample: true,
  },
  {
    id: "VOL-2026-8915",
    fullName: "Nadeesha Dilhani Fernando",
    email: "nadeesha.fernando@yahoo.com",
    phone: "+94 71 892 3410",
    nicNumber: "967812345V",
    nicImageUrl: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=600&h=380&q=80",
    location: "88/2, Riverside Mawatha, Sedawatta",
    district: "Colombo",
    city: "Kolonnawa",
    postalCode: "10600",
    reason: "I am a registered community nurse. During monsoon disasters, low-income families with infants and bedridden patients need immediate triage, medical checks, and clean water tablets. I want to assist the Volunteer Coordinator on field health missions.",
    skills: ["First Aid & Paramedic", "Food Distribution & Cooking", "Counseling"],
    availability: "available",
    status: "pending",
    appliedAt: new Date(Date.now() - 3600000 * 18).toISOString(),
    isSample: true,
  },
];

const DUMMY_IDS = new Set(["VOL-2026-8912", "VOL-2026-8915"]);

/**
 * Returns raw stored applications from localStorage.
 * Does NOT seed dummy data into citizen storage and purges any legacy dummy records.
 */
export function getStoredVolunteerApplications(): VolunteerApplication[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    // Purge any legacy dummy records that may have been saved previously
    const cleaned = parsed.filter((item) => !DUMMY_IDS.has(item.id) && !item.isSample);
    if (cleaned.length !== parsed.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return [];
  }
}

/**
 * Returns ONLY applications submitted personally by the current user / device.
 * Guaranteed to NEVER include any dummy or sample data.
 */
export function getMyVolunteerApplications(userEmail?: string): VolunteerApplication[] {
  if (typeof window === "undefined") return [];
  try {
    const all = getStoredVolunteerApplications();
    const rawIds = localStorage.getItem(MY_SUBMISSIONS_KEY);
    const myIds: string[] = rawIds ? JSON.parse(rawIds) : [];
    const myIdsSet = new Set(Array.isArray(myIds) ? myIds : []);

    const userEmailClean = userEmail?.trim().toLowerCase();

    return all.filter((app) => {
      // Exclude any dummy/sample items
      if (app.isSample || DUMMY_IDS.has(app.id)) return false;

      // Match either device submission ID or authenticated email
      const isMyDeviceApp = myIdsSet.has(app.id);
      const isMyEmail = userEmailClean && app.email.trim().toLowerCase() === userEmailClean;

      return Boolean(isMyDeviceApp || isMyEmail);
    });
  } catch {
    return [];
  }
}

/**
 * Returns applications for the Volunteer Coordinator.
 * Shows all real submissions, and includes coordinator review samples if no submissions exist yet.
 */
export function getCoordinatorVolunteerApplications(): VolunteerApplication[] {
  if (typeof window === "undefined") return COORDINATOR_SAMPLE_APPLICATIONS;
  try {
    const realApps = getStoredVolunteerApplications();
    // Return all real user submissions plus coordinator samples so the coordinator can test approval
    const combined = [...realApps];
    for (const sample of COORDINATOR_SAMPLE_APPLICATIONS) {
      if (!combined.some((a) => a.id === sample.id)) {
        combined.push(sample);
      }
    }
    return combined;
  } catch {
    return COORDINATOR_SAMPLE_APPLICATIONS;
  }
}

export function saveVolunteerApplication(
  app: Omit<VolunteerApplication, "id" | "status" | "appliedAt">
): VolunteerApplication {
  const newApp: VolunteerApplication = {
    ...app,
    id: `VOL-2026-${Math.floor(1000 + Math.random() * 9000)}`,
    status: "pending",
    appliedAt: new Date().toISOString(),
    isSample: false,
  };

  if (typeof window !== "undefined") {
    // 1. Save to main applications repository
    const existing = getStoredVolunteerApplications();
    const updated = [newApp, ...existing];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

    // 2. Track in current user's personal submission IDs
    try {
      const rawIds = localStorage.getItem(MY_SUBMISSIONS_KEY);
      const existingIds: string[] = rawIds ? JSON.parse(rawIds) : [];
      const updatedIds = [newApp.id, ...(Array.isArray(existingIds) ? existingIds : [])];
      localStorage.setItem(MY_SUBMISSIONS_KEY, JSON.stringify(updatedIds));
    } catch {}

    window.dispatchEvent(new CustomEvent("volunteer-applications-changed", { detail: newApp }));
  }

  return newApp;
}

export function updateVolunteerApplicationStatus(
  id: string,
  status: "approved" | "rejected",
  reviewedBy: string = "Volunteer Coordinator",
  notes?: string
): VolunteerApplication | null {
  if (typeof window === "undefined") return null;

  // Check coordinator samples
  const isSample = COORDINATOR_SAMPLE_APPLICATIONS.find((s) => s.id === id);
  if (isSample) {
    isSample.status = status;
    isSample.reviewedAt = new Date().toISOString();
    isSample.reviewedBy = reviewedBy;
    isSample.reviewNotes = notes;
  }

  const existing = getStoredVolunteerApplications();
  let updatedItem: VolunteerApplication | null = null;

  const updated = existing.map((app) => {
    if (app.id === id) {
      updatedItem = {
        ...app,
        status,
        reviewedAt: new Date().toISOString(),
        reviewedBy,
        reviewNotes: notes,
      };
      return updatedItem;
    }
    return app;
  });

  if (updatedItem) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }

  window.dispatchEvent(new CustomEvent("volunteer-applications-changed", { detail: updatedItem || isSample }));
  return updatedItem || isSample || null;
}

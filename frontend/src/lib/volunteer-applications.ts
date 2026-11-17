"use client";

import { api, getToken } from "./api-client";
import { API_BASE } from "./config";

export interface VolunteerApplication {
  id: string; // e.g. "VOL-2026-7842" (ReferenceCode)
  dbId?: number; // Integer primary key in database table
  userId?: number;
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

const STORAGE_KEY = "sl_dms_volunteer_applications_cache";

/** Helper: Normalize database record to frontend VolunteerApplication */
export function mapDbRecordToApplication(raw: any): VolunteerApplication {
  if (!raw) {
    return {
      id: `VOL-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      fullName: "",
      email: "",
      phone: "",
      nicNumber: "",
      nicImageUrl: "",
      location: "",
      district: "",
      city: "",
      postalCode: "",
      reason: "",
      skills: [],
      availability: "available",
      status: "pending",
      appliedAt: new Date().toISOString(),
      isSample: false,
    };
  }

  const rawSkills = raw.skills ?? raw.Skills;
  const skillsArray = Array.isArray(rawSkills)
    ? rawSkills
    : typeof rawSkills === "string" && rawSkills.trim()
    ? rawSkills.split(",").map((s: string) => s.trim()).filter(Boolean)
    : [];

  const rawId = raw.id ?? raw.Id;
  const rawRef = raw.referenceCode ?? raw.ReferenceCode;
  const rawStatus = raw.status ?? raw.Status;

  return {
    id: rawRef || (typeof rawId === "number" ? `VOL-2026-${rawId}` : `VOL-2026-${Math.floor(1000 + Math.random() * 9000)}`),
    dbId: typeof rawId === "number" ? rawId : undefined,
    userId: (raw.userId ?? raw.UserId) ?? undefined,
    fullName: raw.fullName ?? raw.FullName ?? "",
    email: raw.email ?? raw.Email ?? "",
    phone: raw.phone ?? raw.Phone ?? "",
    nicNumber: raw.nicNumber ?? raw.NicNumber ?? "",
    nicImageUrl: raw.nicImageUrl ?? raw.NicImageUrl ?? "",
    location: raw.location ?? raw.Location ?? "",
    district: raw.district ?? raw.District ?? "",
    city: raw.city ?? raw.City ?? "",
    postalCode: raw.postalCode ?? raw.PostalCode ?? "",
    reason: raw.reason ?? raw.Reason ?? "",
    skills: skillsArray,
    availability: raw.availability ?? raw.Availability ?? "available",
    status: (String(rawStatus ?? "pending").toLowerCase() as "pending" | "approved" | "rejected") || "pending",
    appliedAt: raw.appliedAt ?? raw.AppliedAt ?? new Date().toISOString(),
    reviewedAt: raw.reviewedAt ?? raw.ReviewedAt ?? undefined,
    reviewedBy: raw.reviewedBy ?? raw.ReviewedBy ?? undefined,
    reviewNotes: raw.reviewNotes ?? raw.ReviewNotes ?? undefined,
    isSample: false,
  };
}

/**
 * Fetch all volunteer applications directly from the backend database table.
 * ONLY returns real records from the database table. ZERO demo data.
 */
export async function fetchCoordinatorVolunteerApplicationsApi(filters?: {
  status?: string;
  district?: string;
  search?: string;
}): Promise<VolunteerApplication[]> {
  try {
    const params = new URLSearchParams();
    if (filters?.status && filters.status !== "all") params.append("status", filters.status);
    if (filters?.district && filters.district !== "all") params.append("district", filters.district);
    if (filters?.search) params.append("search", filters.search);

    const qs = params.toString() ? `?${params.toString()}` : "";
    const list = await api<any[]>(`/api/volunteers/applications${qs}`);

    if (Array.isArray(list)) {
      const mapped = list.map(mapDbRecordToApplication);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(mapped));
      }
      return mapped;
    }
    return [];
  } catch (err) {
    console.warn("Falling back to local cache for volunteer applications:", err);
    return getStoredVolunteerApplications();
  }
}

/**
 * Fetch a citizen's own volunteer applications from the database table by email.
 */
export async function fetchMyVolunteerApplicationsApi(userEmail?: string): Promise<VolunteerApplication[]> {
  const emailParam = userEmail ? `?email=${encodeURIComponent(userEmail.trim().toLowerCase())}` : "";
  try {
    const list = await api<any[]>(`/api/volunteers/applications/my${emailParam}`);
    if (Array.isArray(list)) {
      return list.map(mapDbRecordToApplication);
    }
    return [];
  } catch {
    return getMyVolunteerApplications(userEmail);
  }
}

/**
 * Submit a volunteer application into the database table.
 */
export async function submitVolunteerApplicationApi(
  app: Omit<VolunteerApplication, "id" | "status" | "appliedAt">
): Promise<VolunteerApplication> {
  const payload = {
    fullName: app.fullName.trim(),
    email: app.email.trim(),
    phone: app.phone.trim(),
    nicNumber: app.nicNumber.trim().toUpperCase(),
    nicImageUrl: app.nicImageUrl,
    location: app.location.trim(),
    district: app.district,
    city: app.city.trim(),
    postalCode: app.postalCode.trim(),
    reason: app.reason.trim(),
    skills: Array.isArray(app.skills) ? app.skills.join(", ") : String(app.skills || ""),
    availability: app.availability,
  };

  const res = await api<any>("/api/volunteers/applications", {
    method: "POST",
    json: payload,
  });

  const saved = mapDbRecordToApplication(res);

  if (typeof window !== "undefined") {
    const existing = getStoredVolunteerApplications();
    const updated = [saved, ...existing.filter((x) => x.id !== saved.id)];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("volunteer-applications-changed", { detail: saved }));
  }

  return saved;
}

/**
 * Approve a volunteer application in the database table.
 * Automatically promotes the user's account to "volunteer" role and sets verified = true!
 */
export async function approveVolunteerApplicationApi(
  app: VolunteerApplication,
  note?: string
): Promise<VolunteerApplication> {
  const idToUse = app.dbId || parseInt(app.id.replace(/\D/g, ""), 10) || 1;
  const res = await api<{ application: any; userPromoted: boolean; newRole: string }>(
    `/api/volunteers/applications/${idToUse}/approve`,
    {
      method: "POST",
      json: { note },
    }
  );

  const updatedApp = mapDbRecordToApplication(res.application || res);

  if (typeof window !== "undefined") {
    // If the approved user is the currently logged in citizen on this device, promote their local session immediately
    try {
      const googleUserRaw = window.localStorage.getItem("sl_dms_google_user");
      if (googleUserRaw) {
        const googleUser = JSON.parse(googleUserRaw);
        if (googleUser?.email && googleUser.email.toLowerCase() === updatedApp.email.toLowerCase()) {
          googleUser.role = "volunteer";
          window.localStorage.setItem("sl_dms_google_user", JSON.stringify(googleUser));
          window.dispatchEvent(new CustomEvent("sl-dms-auth-change", { detail: googleUser }));
        }
      }
    } catch {}

    const existing = getStoredVolunteerApplications();
    const updated = existing.map((a) => (a.id === updatedApp.id || a.dbId === updatedApp.dbId ? updatedApp : a));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("volunteer-applications-changed", { detail: updatedApp }));
  }

  return updatedApp;
}

/**
 * Reject a volunteer application in the database table.
 */
export async function rejectVolunteerApplicationApi(
  app: VolunteerApplication,
  note?: string
): Promise<VolunteerApplication> {
  const idToUse = app.dbId || parseInt(app.id.replace(/\D/g, ""), 10) || 1;
  const res = await api<any>(`/api/volunteers/applications/${idToUse}/reject`, {
    method: "POST",
    json: { note },
  });

  const updatedApp = mapDbRecordToApplication(res);

  if (typeof window !== "undefined") {
    const existing = getStoredVolunteerApplications();
    const updated = existing.map((a) => (a.id === updatedApp.id || a.dbId === updatedApp.dbId ? updatedApp : a));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("volunteer-applications-changed", { detail: updatedApp }));
  }

  return updatedApp;
}

/**
 * Revive a volunteer application back to pending in the database table.
 */
export async function reviveVolunteerApplicationApi(
  app: VolunteerApplication,
  note?: string
): Promise<VolunteerApplication> {
  const idToUse = app.dbId || parseInt(app.id.replace(/\D/g, ""), 10) || 1;
  const res = await api<any>(`/api/volunteers/applications/${idToUse}/revive`, {
    method: "POST",
    json: { note },
  });

  const updatedApp = mapDbRecordToApplication(res);

  if (typeof window !== "undefined") {
    const existing = getStoredVolunteerApplications();
    const updated = existing.map((a) => (a.id === updatedApp.id || a.dbId === updatedApp.dbId ? updatedApp : a));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("volunteer-applications-changed", { detail: updatedApp }));
  }

  return updatedApp;
}

/**
 * Delete a volunteer application from the database table.
 */
export async function deleteVolunteerApplicationApi(app: VolunteerApplication): Promise<boolean> {
  const idToUse = app.dbId || parseInt(app.id.replace(/\D/g, ""), 10) || 1;
  await api<{ success: boolean }>(`/api/volunteers/applications/${idToUse}`, {
    method: "DELETE",
  });

  if (typeof window !== "undefined") {
    const existing = getStoredVolunteerApplications();
    const updated = existing.filter((a) => a.id !== app.id && a.dbId !== app.dbId);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("volunteer-applications-changed"));
  }

  return true;
}

// ========================================================
// SYNCHRONOUS CACHE / COMPATIBILITY HELPERS
// ========================================================

export function getStoredVolunteerApplications(): VolunteerApplication[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getCoordinatorVolunteerApplications(): VolunteerApplication[] {
  return getStoredVolunteerApplications();
}

export function getMyVolunteerApplications(userEmail?: string): VolunteerApplication[] {
  const all = getStoredVolunteerApplications();
  if (!userEmail) return all;
  const clean = userEmail.trim().toLowerCase();
  return all.filter((a) => a.email.trim().toLowerCase() === clean);
}

export function saveVolunteerApplication(
  app: Omit<VolunteerApplication, "id" | "status" | "appliedAt">
): VolunteerApplication {
  // Optimistic local creation + triggers background API persistence
  const fallbackApp: VolunteerApplication = {
    ...app,
    id: `VOL-2026-${Math.floor(1000 + Math.random() * 9000)}`,
    status: "pending",
    appliedAt: new Date().toISOString(),
  };

  submitVolunteerApplicationApi(app).catch((err) => {
    console.error("Failed to persist volunteer application to backend database:", err);
  });

  return fallbackApp;
}

export function updateVolunteerApplicationStatus(
  id: string,
  status: "pending" | "approved" | "rejected",
  reviewedBy: string = "Volunteer Coordinator",
  notes?: string
): VolunteerApplication | null {
  const existing = getStoredVolunteerApplications();
  const target = existing.find((a) => a.id === id || String(a.dbId) === id);

  if (!target) return null;

  const updated: VolunteerApplication = {
    ...target,
    status,
    reviewedAt: status === "pending" ? undefined : new Date().toISOString(),
    reviewedBy: status === "pending" ? undefined : reviewedBy,
    reviewNotes: notes,
  };

  if (status === "approved") {
    approveVolunteerApplicationApi(target, notes).catch(console.error);
  } else if (status === "rejected") {
    rejectVolunteerApplicationApi(target, notes).catch(console.error);
  } else {
    reviveVolunteerApplicationApi(target, notes).catch(console.error);
  }

  return updated;
}

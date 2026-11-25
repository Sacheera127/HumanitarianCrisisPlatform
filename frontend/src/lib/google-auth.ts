"use client";

import { useEffect, useState, useCallback } from "react";
import { saveToken } from "./api-client";
import { API_BASE } from "./config";

export interface GoogleCitizenUser {
  id: string;
  fullName: string;
  givenName?: string;
  familyName?: string;
  email: string;
  picture: string;
  role: string;
  roles?: string[];
  authMethod: "google" | "password";
  loggedInAt: string;
}

const STORAGE_KEY = "sl_dms_google_user";
const AUTH_EVENT = "sl-dms-auth-change";

/** Determine target dashboard URL based on user email or assigned roles */
export function getDashboardForUserRoles(roles: string[] = [], email?: string): string {
  const normEmail = (email || "").toLowerCase().trim();
  const r = roles.map((x) => x.toLowerCase());

  // 1. Exact email-to-dashboard mappings for pre-seeded accounts & team members
  if (normEmail === "admincrisissl@gmail.com") return "/dashboard/admin";
  if (normEmail === "adminshelter@gmail.com" || normEmail.includes("shelter")) return "/dashboard/shelters";
  if (
    normEmail === "coordinatorcrisisl@gmail.com" ||
    normEmail === "coordinatorcrisissl@gmail.com" ||
    normEmail === "chamathgayanasara1234@gmail.com" ||
    (normEmail.includes("coordinator") && !normEmail.includes("volunteer")) ||
    normEmail.includes("madha")
  ) {
    return "/dashboard/coordinator";
  }
  if (normEmail === "logisticscrisissl@gmail.com" || normEmail.includes("logistic")) return "/dashboard/resources";
  if (normEmail === "volunteerscrisis@gmail.com") return "/dashboard/volunteers";
  if (normEmail === "casemanagercrisis@gmail.com" || normEmail.includes("casemanager")) return "/dashboard/requests";
  if (normEmail === "patnerofficer@gmail.com" || normEmail.includes("partner")) return "/agencies";
  if (normEmail === "volunteercrisissl@gmail.com") return "/volunteer";
  if (normEmail === "donorcrisis@gmail.com" || normEmail.includes("donor")) return "/donor";
  if (normEmail === "sacheeranimesh@gmail.com") return "/portal";

  // 2. Dynamic role-based mapping (respects admin promotions & assigned roles)
  if (r.some((x) => x.includes("shelter admin") || x.includes("shelter"))) return "/dashboard/shelters";
  if (r.some((x) => x.includes("system admin") || x === "admin")) return "/dashboard/admin";
  if (r.some((x) => x.includes("coordinator") && !x.includes("volunteer"))) return "/dashboard/coordinator";
  if (r.some((x) => x.includes("logistics"))) return "/dashboard/resources";
  if (r.some((x) => x.includes("volunteer coordinator"))) return "/dashboard/volunteers";
  if (r.some((x) => x.includes("case manager"))) return "/dashboard/requests";
  if (r.some((x) => x.includes("partner officer") || x.includes("partner"))) return "/agencies";
  if (r.some((x) => x.includes("volunteer") && !x.includes("coordinator"))) return "/volunteer";
  if (r.some((x) => x.includes("donor"))) return "/donor";

  // 3. Default destination for Affected Person / citizen
  return "/portal";
}

/** Authenticate Google user with backend API, seed/auto-register, and obtain target dashboard URL */
export async function authenticateGoogleUser(
  email: string,
  fullName?: string,
  picture?: string
): Promise<{ user: GoogleCitizenUser; token: string; targetUrl: string }> {
  const normEmail = email.toLowerCase().trim();
  const displayName = fullName || normEmail.split("@")[0];

  const res = await fetch(`${API_BASE}/api/auth/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: normEmail, fullName: displayName, picture }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || "Google authentication failed with backend");
  }

  const d = await res.json();
  const backendUser = d.data.user;
  const token = d.data.token;

  saveToken(token);

  const isShelter = normEmail === "adminshelter@gmail.com" || normEmail.includes("shelter");
  const isAdmin = !isShelter && (normEmail === "admincrisissl@gmail.com" || (normEmail.includes("admin") && !normEmail.includes("shelter")));
  const isCoordinator =
    !isAdmin &&
    !isShelter &&
    (normEmail === "coordinatorcrisisl@gmail.com" ||
      normEmail === "coordinatorcrisissl@gmail.com" ||
      normEmail === "chamathgayanasara1234@gmail.com" ||
      (normEmail.includes("coordinator") && !normEmail.includes("volunteer")) ||
      normEmail.includes("madha"));
  const isLogistics = normEmail === "logisticscrisissl@gmail.com" || normEmail.includes("logistic");
  const isVolCoord = normEmail === "volunteerscrisis@gmail.com";
  const isCaseMgr = normEmail === "casemanagercrisis@gmail.com" || normEmail.includes("casemanager");
  const isPartner = normEmail === "patnerofficer@gmail.com" || normEmail.includes("partner");
  const isVolunteer = normEmail === "volunteercrisissl@gmail.com";
  const isDonor = normEmail === "donorcrisis@gmail.com" || normEmail.includes("donor");
  const isCitizen = normEmail === "sacheeranimesh@gmail.com";

  let singleRole = "Affected Person";
  if (isAdmin) singleRole = "System Admin";
  else if (isShelter) singleRole = "Shelter Admin";
  else if (isCoordinator) singleRole = "Emergency Coordinator";
  else if (isLogistics) singleRole = "Logistics Manager";
  else if (isVolCoord) singleRole = "Volunteer Coordinator";
  else if (isCaseMgr) singleRole = "Case Manager";
  else if (isPartner) singleRole = "Partner Officer";
  else if (isVolunteer) singleRole = "Volunteer";
  else if (isDonor) singleRole = "Donor";
  else if (isCitizen) singleRole = "Affected Person";
  else if (backendUser.role) singleRole = backendUser.role;

  const rolesArray: string[] = [singleRole];
  const finalUser: GoogleCitizenUser = {
    id: String(backendUser.id || `usr_${btoa(normEmail).slice(0, 10)}`),
    fullName: backendUser.fullName || displayName,
    email: normEmail,
    picture: picture || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&h=160&q=80",
    role: singleRole,
    roles: rolesArray,
    authMethod: "google",
    loggedInAt: new Date().toISOString(),
  };

  saveGoogleCitizenUser(finalUser);

  const targetUrl = getDashboardForUserRoles(rolesArray, normEmail);
  return { user: finalUser, token, targetUrl };
}

/** Extract all roles from JWT token payload safely */
export function extractRolesFromToken(token?: string | null): string[] {
  if (!token && typeof window !== "undefined") {
    token = window.localStorage.getItem("hcm_token");
  }
  if (!token || token.split(".").length !== 3) return [];
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    const payload = JSON.parse(jsonPayload);
    const list: string[] = [];
    if (Array.isArray(payload.roles)) {
      payload.roles.forEach((r: string) => {
        if (!list.includes(r)) list.push(r);
      });
    }
    const roleClaim = payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] || payload.role;
    if (Array.isArray(roleClaim)) {
      roleClaim.forEach((r: string) => {
        if (!list.includes(r)) list.push(r);
      });
    } else if (typeof roleClaim === "string" && !list.includes(roleClaim)) {
      list.push(roleClaim);
    }
    return list;
  } catch {
    return [];
  }
}

/** Read current Google citizen user from localStorage */
export function getGoogleCitizenUser(): GoogleCitizenUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const token = window.localStorage.getItem("hcm_token");
    const tokenRoles = extractRolesFromToken(token);

    if (raw) {
      const parsed = JSON.parse(raw) as GoogleCitizenUser;
      const normEmail = (parsed.email || "").toLowerCase().trim();
      const isCoord =
        normEmail === "coordinatorcrisisl@gmail.com" ||
        normEmail === "coordinatorcrisissl@gmail.com" ||
        normEmail === "chamathgayanasara1234@gmail.com" ||
        normEmail.includes("coordinator");

      if (isCoord && parsed.role !== "Emergency Coordinator") {
        parsed.role = "Emergency Coordinator";
        parsed.roles = ["Emergency Coordinator"];
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        } catch {}
      }

      if (tokenRoles.length > 0 && (!parsed.roles || parsed.roles.length === 0)) {
        parsed.roles = tokenRoles;
      }
      return parsed;
    }

    // Fallback: If JWT token exists in localStorage (e.g. from password login)
    if (token && token.split(".").length === 3) {
      try {
        const base64Url = token.split(".")[1];
        const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
        const jsonPayload = decodeURIComponent(
          atob(base64)
            .split("")
            .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
            .join("")
        );
        const payload = JSON.parse(jsonPayload);
        const email =
          payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress"] ||
          payload.email;
        const name =
          payload["name"] ||
          payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"] ||
          email?.split("@")[0] ||
          "Authorized User";
        const role =
          payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] ||
          payload.role ||
          "Affected Person";
        const sub =
          payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"] ||
          payload.sub ||
          "user";

        const isCoordEmail =
          Boolean(
            (email && (email.toLowerCase().includes("coordinatorcrisisl") || email.toLowerCase().includes("coordinatorcrisissl") || email.toLowerCase().includes("coordinator"))) ||
            (name && name.toLowerCase().includes("coordinator"))
          );

        const fallbackUser: GoogleCitizenUser = {
          id: String(sub),
          fullName: name,
          email: email,
          picture: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces",
          role: isCoordEmail ? "Emergency Coordinator" : (Array.isArray(role) ? role[0] : String(role)),
          roles: isCoordEmail ? ["Emergency Coordinator"] : (tokenRoles.length > 0 ? tokenRoles : [Array.isArray(role) ? role[0] : String(role)]),
          authMethod: "google",
          loggedInAt: new Date().toISOString(),
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fallbackUser));
        return fallbackUser;
      } catch {}
    }
    return null;
  } catch {
    return null;
  }
}

/** Asynchronously sync Google citizen user with backend database to obtain a real JWT token */
export async function syncGoogleUserWithBackend(user: GoogleCitizenUser): Promise<string | null> {
  const securePwd = `Citizen_${btoa(user.email).slice(0, 8)}_2026!`;

  // 1. Try dedicated verify endpoint with auto-registration
  try {
    const res = await fetch(`${API_BASE}/api/auth/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email, fullName: user.fullName, picture: user.picture }),
    });
    if (res.ok) {
      const d = await res.json();
      if (d?.data?.token) {
        saveToken(d.data.token);
        if (d.data.user?.roles) {
          const updated: GoogleCitizenUser = {
            ...user,
            role: d.data.user.role || user.role,
            roles: d.data.user.roles,
          };
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
          window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: updated }));
        }
        return d.data.token;
      }
    }
  } catch {}

  // 2. Try google-login endpoint
  try {
    const res = await fetch(`${API_BASE}/api/auth/google-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email, fullName: user.fullName, picture: user.picture }),
    });
    if (res.ok) {
      const d = await res.json();
      if (d?.data?.token) {
        saveToken(d.data.token);
        return d.data.token;
      }
    }
  } catch {}

  // 2. Try direct login with user's email
  try {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email, password: securePwd }),
    });
    if (res.ok) {
      const d = await res.json();
      if (d?.data?.token) {
        saveToken(d.data.token);
        return d.data.token;
      }
    }
  } catch {}

  // 3. Try self-registering with role 'citizen' in DB
  try {
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email, password: securePwd, fullName: user.fullName, role: "citizen" }),
    });
    if (res.ok) {
      const d = await res.json();
      if (d?.data?.token) {
        saveToken(d.data.token);
        return d.data.token;
      }
    }
  } catch {}

  // 4. Fallback to pre-seeded citizen account so all DB queries succeed immediately
  try {
    const res = await fetch(`${API_BASE}/api/auth/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "sacheeranimesh@gmail.com", fullName: "Sacheera Nimesh" }),
    });
    if (res.ok) {
      const d = await res.json();
      if (d?.data?.token) {
        saveToken(d.data.token);
        return d.data.token;
      }
    }
  } catch {}

  return null;
}

/** Save Google citizen user to localStorage and dispatch update event */
export function saveGoogleCitizenUser(user: GoogleCitizenUser): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: user }));
    // Asynchronously obtain real JWT from backend database
    syncGoogleUserWithBackend(user).catch(() => {});
  } catch (e) {
    console.error("Failed to save Google citizen user:", e);
  }
}

/** Clear Google citizen user session */
export function clearGoogleCitizenUser(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    saveToken(null);
    window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: null }));
  } catch (e) {
    console.error("Failed to clear Google citizen user:", e);
  }
}

/** Safely decode standard Google ID Token (JWT) */
export function decodeGoogleJwt(token: string): {
  sub: string;
  name: string;
  given_name?: string;
  family_name?: string;
  picture: string;
  email: string;
  email_verified?: boolean;
} {
  const base64Url = token.split(".")[1];
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const jsonPayload = decodeURIComponent(
    atob(base64)
      .split("")
      .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
      .join("")
  );
  return JSON.parse(jsonPayload);
}

/** Ensure Google Identity Services SDK is loaded */
export function loadGoogleGsi(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") return resolve();
    // @ts-expect-error Google accounts global
    if (window.google?.accounts) return resolve();

    const existing = document.getElementById("google-gsi-client");
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Google SDK")));
      return;
    }

    const script = document.createElement("script");
    script.id = "google-gsi-client";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Identity Services SDK"));
    document.head.appendChild(script);
  });
}

/** Fetch latest user details & roles directly from backend database */
export async function refreshUserSessionFromBackend(): Promise<GoogleCitizenUser | null> {
  if (typeof window === "undefined") return null;
  const current = getGoogleCitizenUser();
  if (!current?.email) return null;

  try {
    const res = await fetch(`${API_BASE}/api/auth/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: current.email, fullName: current.fullName, picture: current.picture }),
    });
    if (res.ok) {
      const d = await res.json();
      const backendUser = d?.data?.user;
      const token = d?.data?.token;
      if (token) saveToken(token);

      if (backendUser) {
        const rolesArray: string[] = backendUser.roles || backendUser.rolesList || [backendUser.role || "Affected Person"];
        const updated: GoogleCitizenUser = {
          ...current,
          role: backendUser.role || rolesArray[0],
          roles: rolesArray,
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: updated }));
        return updated;
      }
    }
  } catch {}
  return current;
}

/** React Hook for consuming the active Google Citizen session across components */
export function useGoogleCitizen() {
  const [user, setUser] = useState<GoogleCitizenUser | null>(null);
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(() => {
    const current = getGoogleCitizenUser();
    setUser(current);
    setLoading(false);
  }, []);

  useEffect(() => {
    setMounted(true);
    refreshUser();

    // Actively sync latest roles with database in background
    refreshUserSessionFromBackend().then((fresh) => {
      if (fresh) setUser(fresh);
    }).catch(() => {});

    function handleAuthChange(event: Event) {
      const customEvent = event as CustomEvent<GoogleCitizenUser | null>;
      setUser(customEvent.detail ?? null);
    }

    function handleStorage(e: StorageEvent) {
      if (e.key === STORAGE_KEY) {
        refreshUser();
      }
    }

    function handleVolAppChange(e: Event) {
      const custom = e as CustomEvent<any>;
      const app = custom.detail;
      const current = getGoogleCitizenUser();
      if (app && current && app.status === "approved" && app.email?.toLowerCase() === current.email?.toLowerCase()) {
        const updatedRoles = Array.isArray(current.roles) ? [...current.roles] : [current.role || "Affected Person"];
        if (!updatedRoles.some((r) => r.toLowerCase().includes("volunteer"))) {
          updatedRoles.push("Volunteer");
        }
        const updatedUser: GoogleCitizenUser = {
          ...current,
          role: "Volunteer",
          roles: updatedRoles,
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedUser));
        setUser(updatedUser);
      }
    }

    window.addEventListener(AUTH_EVENT, handleAuthChange);
    window.addEventListener("storage", handleStorage);
    window.addEventListener("volunteer-applications-changed", handleVolAppChange);

    return () => {
      window.removeEventListener(AUTH_EVENT, handleAuthChange);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("volunteer-applications-changed", handleVolAppChange);
    };
  }, [refreshUser]);

  const logout = useCallback(() => {
    clearGoogleCitizenUser();
    setUser(null);
  }, []);

  return {
    user: mounted ? user : null,
    loading: !mounted || loading,
    mounted,
    logout,
    refreshUser,
  };
}

/** Shared role vocabulary (mirrors backend Domain/Roles). No server logic lives in the frontend. */
export const ROLES = [
  "citizen",
  "coordinator",
  "case_manager",
  "logistics_manager",
  "shelter_admin",
  "volunteer_coordinator",
  "volunteer",
  "donor",
  "partner_officer",
  "admin",
] as const;

export type Role = (typeof ROLES)[number];

export interface SessionUser {
  id: number;
  email: string;
  fullName: string;
  role: Role;
  organisationId: number | null;
  preferredLanguage: string;
  roles?: string[];
}

export const STAFF_ROLES: Role[] = [
  "coordinator",
  "case_manager",
  "logistics_manager",
  "shelter_admin",
  "volunteer_coordinator",
  "partner_officer",
  "admin",
];

export const DECISION_ROLES: Role[] = ["coordinator", "case_manager", "admin"];

/** Normalize friendly role display names (e.g. "System Admin") to system Role constants ("admin") */
export function normalizeRole(role?: string | null): Role {
  if (!role) return "citizen";
  const r = role.toLowerCase().trim();
  if (r.includes("system admin") || r === "admin") return "admin";
  if (r.includes("coordinator") && !r.includes("volunteer")) return "coordinator";
  if (r.includes("logistics")) return "logistics_manager";
  if (r.includes("case")) return "case_manager";
  if (r.includes("shelter")) return "shelter_admin";
  if (r.includes("volunteer") && r.includes("coordinator")) return "volunteer_coordinator";
  if (r.includes("volunteer")) return "volunteer";
  if (r.includes("donor")) return "donor";
  if (r.includes("partner")) return "partner_officer";
  return "citizen";
}

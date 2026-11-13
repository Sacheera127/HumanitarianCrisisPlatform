/** Shared role vocabulary (mirrors backend Domain/Roles). No server logic lives in the frontend. */
export const ROLES = ["citizen", "coordinator", "case_manager", "logistics_manager", "shelter_admin", "volunteer_coordinator", "volunteer", "donor", "partner_officer", "admin"] as const;
export type Role = (typeof ROLES)[number];
export interface SessionUser { id: number; email: string; fullName: string; role: Role; organisationId: number | null; preferredLanguage: string }
export const STAFF_ROLES: Role[] = ["coordinator", "case_manager", "logistics_manager", "shelter_admin", "volunteer_coordinator", "partner_officer", "admin"];
export const DECISION_ROLES: Role[] = ["coordinator", "case_manager", "admin"];

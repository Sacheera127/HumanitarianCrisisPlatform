import { API_BASE } from "./config";

export interface PublicData {
  alerts: { id: number; title: string; body: string; severity: string }[];
  shelters: { id: number; name: string; address: string; capacity: number; occupancy: number; wheelchairAccessible: boolean; hasMedical: boolean; facilities: string }[];
  campaigns: { id: number; name: string; goalAmount: number; raisedAmount: number; spentAmount: number }[];
  crises: { id: number; name: string; type: string; severity: number; country: string; region: string }[];
  stats: {
    open: number;
    served: number;
    volunteers: number;
    activeDangerZones: number;
    deployedResponders: number;
    criticalSosAlerts: number;
    totalReliefFunds: number;
  };
}
async function fromApi<T>(path: string, fallback: T): Promise<T> {
  try { const r = await fetch(`${API_BASE}${path}`, { cache: "no-store" }); if (!r.ok) return fallback; return (await r.json()).data as T; } catch { return fallback; }
}
export async function loadPublicData(): Promise<PublicData> {
  const [alerts, shelters, campaigns, crises, summary] = await Promise.all([
    fromApi<PublicData["alerts"]>("/api/alerts", []),
    fromApi<PublicData["shelters"]>("/api/shelters", []),
    fromApi<PublicData["campaigns"]>("/api/campaigns", []),
    fromApi<(PublicData["crises"][number] & { status: string })[]>("/api/crises", []),
    fromApi<{
      openRequests: number;
      peopleServed: number;
      volunteers: number;
      activeDangerZones: number;
      deployedResponders: number;
      criticalSosAlerts: number;
      totalReliefFunds: number;
    }>("/api/public/summary", {
      openRequests: 0,
      peopleServed: 0,
      volunteers: 0,
      activeDangerZones: 0,
      deployedResponders: 0,
      criticalSosAlerts: 0,
      totalReliefFunds: 0,
    }),
  ]);
  return {
    alerts: alerts.slice(0, 3),
    shelters,
    campaigns,
    crises: crises.filter((c) => c.status === "active"),
    stats: {
      open: summary.openRequests,
      served: summary.peopleServed,
      volunteers: summary.volunteers,
      activeDangerZones: summary.activeDangerZones,
      deployedResponders: summary.deployedResponders,
      criticalSosAlerts: summary.criticalSosAlerts,
      totalReliefFunds: summary.totalReliefFunds,
    },
  };
}

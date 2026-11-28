"use client";

import React, { useCallback, useMemo, useReducer, useState } from "react";

export type ReliefContinuityMode =
  | "Standard"
  | "SurgeResponse"
  | "DistrictFailover"
  | "ContinuityHold";

export type RequestPriorityTier = "Critical" | "High" | "Medium" | "Low";

export type ReliefRequestStatus =
  | "Queued"
  | "TriageAssigned"
  | "Dispatched"
  | "InTransit"
  | "Fulfilled"
  | "Escalated";

export type ShelterOccupancyBand = "Optimal" | "Elevated" | "NearCapacity" | "OverflowRisk";

export type SupplyStockStatus = "Healthy" | "Watch" | "LowReserve" | "CriticalDepletion";

export type VolunteerDutyState = "Available" | "Assigned" | "RestRotation" | "Standby";

export type EscalationTargetLevel =
  | "DistrictDesk"
  | "ProvincialCell"
  | "NationalCenter"
  | "FieldTaskForce";

export type ContinuityAuditCategory =
  | "SlaEvaluation"
  | "ShelterAllocation"
  | "SupplyDispatch"
  | "VolunteerAssignment"
  | "AgencyEscalation"
  | "SystemAlert";

export interface DistrictContinuityRecord {
  districtId: string;
  districtName: string;
  provinceName: string;
  dmcCode: string;
  activeRequests: number;
  criticalRequests: number;
  breachedSlaCount: number;
  warningSlaCount: number;
  shelterCapacityTotal: number;
  shelterOccupiedTotal: number;
  availableVolunteersCount: number;
  rotatingVolunteersCount: number;
  supplyReadinessPct: number;
  alertLevel: string;
  lastSyncedUtc: string;
}

export interface ReliefRequestContinuityItem {
  requestId: string;
  trackingCode: string;
  districtName: string;
  sectorLabel: string;
  needCategory: string;
  priority: RequestPriorityTier;
  status: ReliefRequestStatus;
  elapsedMinutes: number;
  slaLimitMinutes: number;
  remainingMinutes: number;
  assignedAgency: string;
  hotlineNumber: string;
  assignedVolunteerName: string | null;
  escalationLevel: EscalationTargetLevel;
  notes: string;
}

export interface ShelterContinuityUnit {
  shelterId: string;
  shelterName: string;
  districtName: string;
  wardOrDivision: string;
  capacity: number;
  currentOccupants: number;
  vulnerableCount: number;
  waterReserveDays: number;
  medicalKitCount: number;
  occupancyBand: ShelterOccupancyBand;
  recommendedRebalanceTarget: string | null;
  recommendedTransferCount: number;
}

export interface SupplyDepotContinuityUnit {
  depotId: string;
  depotName: string;
  districtName: string;
  itemCode: string;
  itemName: string;
  unitLabel: string;
  currentStock: number;
  dailyBurnRate: number;
  daysOfCover: number;
  stockStatus: SupplyStockStatus;
  suggestedTransferDepot: string | null;
  suggestedTransferQty: number;
}

export interface VolunteerContinuityMember {
  volunteerId: string;
  volunteerCode: string;
  fullName: string;
  districtName: string;
  specialization: string;
  dutyState: VolunteerDutyState;
  hoursWorked24h: number;
  tasksCompleted7d: number;
  matchConfidencePct: number;
  recommendedCaseCode: string | null;
  fatigueFlag: boolean;
}

export interface AgencyEscalationDispatchRecord {
  dispatchId: string;
  trackingCode: string;
  districtName: string;
  agencyName: string;
  hotlineNumber: string;
  escalationLevel: EscalationTargetLevel;
  summaryMessage: string;
  acknowledged: boolean;
  dispatchedAtUtc: string;
}

export interface ContinuityLogEntry {
  logId: string;
  timestampUtc: string;
  category: ContinuityAuditCategory;
  districtName: string;
  actorName: string;
  referenceCode: string;
  detail: string;
  checksum: string;
}

export interface ContinuityAlertNotification {
  alertId: string;
  timestampUtc: string;
  severity: "Critical" | "High" | "Warning" | "Info";
  districtName: string;
  title: string;
  body: string;
  acknowledged: boolean;
}

export type ContinuityViewTab =
  | "dashboard"
  | "requests"
  | "shelters"
  | "supplies"
  | "volunteers"
  | "escalations"
  | "audit";

export interface ContinuityState {
  mode: ReliefContinuityMode;
  activeTab: ContinuityViewTab;
  selectedDistrict: string;
  priorityFilter: string;
  searchTerm: string;
  districts: DistrictContinuityRecord[];
  requests: ReliefRequestContinuityItem[];
  shelters: ShelterContinuityUnit[];
  supplies: SupplyDepotContinuityUnit[];
  volunteers: VolunteerContinuityMember[];
  escalations: AgencyEscalationDispatchRecord[];
  auditLogs: ContinuityLogEntry[];
  alerts: ContinuityAlertNotification[];
  bannerMessage: string | null;
}

export type ContinuityAction =
  | { type: "SET_TAB"; tab: ContinuityViewTab }
  | { type: "SET_DISTRICT"; district: string }
  | { type: "SET_PRIORITY"; priority: string }
  | { type: "SET_SEARCH"; term: string }
  | { type: "SET_MODE"; mode: ReliefContinuityMode }
  | { type: "CLEAR_BANNER" }
  | { type: "ESCALATE_REQUEST"; requestId: string; level: EscalationTargetLevel }
  | { type: "EXTEND_REQUEST_SLA"; requestId: string; extraMinutes: number }
  | { type: "ASSIGN_VOLUNTEER_TO_REQUEST"; requestId: string; volunteerCode: string }
  | { type: "REBALANCE_SHELTER"; shelterId: string }
  | { type: "DISPATCH_SUPPLY_TRANSFER"; depotId: string }
  | { type: "TOGGLE_VOLUNTEER_ROTATION"; volunteerId: string }
  | { type: "ACKNOWLEDGE_ESCALATION"; dispatchId: string }
  | { type: "ACKNOWLEDGE_ALERT"; alertId: string }
  | { type: "RECORD_CUSTOM_CONTINUITY_ACTION"; districtName: string; summary: string };

const DISTRICT_REFERENCE_MAP: Record<
  string,
  { province: string; dmcCode: string; hotline: string; primaryAgency: string }
> = {
  Colombo: {
    province: "Western",
    dmcCode: "DMC-CMB-01",
    hotline: "117",
    primaryAgency: "Disaster Management Center"
  },
  Gampaha: {
    province: "Western",
    dmcCode: "DMC-GMP-02",
    hotline: "117",
    primaryAgency: "Disaster Management Center"
  },
  Kalutara: {
    province: "Western",
    dmcCode: "DMC-KLT-03",
    hotline: "117",
    primaryAgency: "Disaster Management Center"
  },
  Kandy: {
    province: "Central",
    dmcCode: "DMC-KND-04",
    hotline: "011-2588946",
    primaryAgency: "Landslide Research Organization"
  },
  Matale: {
    province: "Central",
    dmcCode: "DMC-MTL-05",
    hotline: "011-2588946",
    primaryAgency: "Landslide Research Organization"
  },
  "Nuwara Eliya": {
    province: "Central",
    dmcCode: "DMC-NWE-06",
    hotline: "011-2588946",
    primaryAgency: "Landslide Research Organization"
  },
  Galle: {
    province: "Southern",
    dmcCode: "DMC-GLL-07",
    hotline: "117",
    primaryAgency: "Disaster Management Center"
  },
  Matara: {
    province: "Southern",
    dmcCode: "DMC-MTR-08",
    hotline: "011-2581162",
    primaryAgency: "Irrigation Hydrology Unit"
  },
  Hambantota: {
    province: "Southern",
    dmcCode: "DMC-HMB-09",
    hotline: "117",
    primaryAgency: "Disaster Management Center"
  },
  Jaffna: {
    province: "Northern",
    dmcCode: "DMC-JFN-10",
    hotline: "117",
    primaryAgency: "District Secretariat"
  },
  Kilinochchi: {
    province: "Northern",
    dmcCode: "DMC-KLN-11",
    hotline: "117",
    primaryAgency: "District Secretariat"
  },
  Mannar: {
    province: "Northern",
    dmcCode: "DMC-MNR-12",
    hotline: "117",
    primaryAgency: "District Secretariat"
  },
  Vavuniya: {
    province: "Northern",
    dmcCode: "DMC-VVN-13",
    hotline: "117",
    primaryAgency: "District Secretariat"
  },
  Mullaitivu: {
    province: "Northern",
    dmcCode: "DMC-MLT-14",
    hotline: "117",
    primaryAgency: "District Secretariat"
  },
  Batticaloa: {
    province: "Eastern",
    dmcCode: "DMC-BTC-15",
    hotline: "117",
    primaryAgency: "Disaster Management Center"
  },
  Ampara: {
    province: "Eastern",
    dmcCode: "DMC-AMP-16",
    hotline: "117",
    primaryAgency: "Disaster Management Center"
  },
  Trincomalee: {
    province: "Eastern",
    dmcCode: "DMC-TRC-17",
    hotline: "117",
    primaryAgency: "Disaster Management Center"
  },
  Kurunegala: {
    province: "North Western",
    dmcCode: "DMC-KRG-18",
    hotline: "117",
    primaryAgency: "Disaster Management Center"
  },
  Puttalam: {
    province: "North Western",
    dmcCode: "DMC-PTL-19",
    hotline: "011-2581162",
    primaryAgency: "Irrigation Hydrology Unit"
  },
  Anuradhapura: {
    province: "North Central",
    dmcCode: "DMC-ADP-20",
    hotline: "011-2581162",
    primaryAgency: "Irrigation Hydrology Unit"
  },
  Polonnaruwa: {
    province: "North Central",
    dmcCode: "DMC-PLN-21",
    hotline: "011-2581162",
    primaryAgency: "Irrigation Hydrology Unit"
  },
  Badulla: {
    province: "Uva",
    dmcCode: "DMC-BDL-22",
    hotline: "011-2588946",
    primaryAgency: "Landslide Research Organization"
  },
  Monaragala: {
    province: "Uva",
    dmcCode: "DMC-MNR-23",
    hotline: "117",
    primaryAgency: "District Secretariat"
  },
  Ratnapura: {
    province: "Sabaragamuwa",
    dmcCode: "DMC-RTP-24",
    hotline: "011-2581162",
    primaryAgency: "Irrigation Hydrology Unit"
  },
  Kegalle: {
    province: "Sabaragamuwa",
    dmcCode: "DMC-KGL-25",
    hotline: "011-2588946",
    primaryAgency: "Landslide Research Organization"
  }
};

export function getSlaLimitMinutes(priority: RequestPriorityTier): number {
  switch (priority) {
    case "Critical":
      return 30;
    case "High":
      return 120;
    case "Medium":
      return 360;
    case "Low":
      return 720;
    default:
      return 240;
  }
}

export function classifyShelterBand(capacity: number, occupants: number): ShelterOccupancyBand {
  if (capacity <= 0) return "OverflowRisk";
  const ratio = occupants / capacity;
  if (ratio >= 0.95) return "OverflowRisk";
  if (ratio >= 0.85) return "NearCapacity";
  if (ratio >= 0.65) return "Elevated";
  return "Optimal";
}

export function classifySupplyStatus(daysOfCover: number): SupplyStockStatus {
  if (daysOfCover <= 1.5) return "CriticalDepletion";
  if (daysOfCover <= 3.0) return "LowReserve";
  if (daysOfCover <= 5.0) return "Watch";
  return "Healthy";
}

export function calculateDistrictContinuityScore(record: DistrictContinuityRecord): number {
  const shelterFactor =
    record.shelterCapacityTotal > 0
      ? Math.max(0, 1 - record.shelterOccupiedTotal / record.shelterCapacityTotal)
      : 0;
  const totalVol = record.availableVolunteersCount + record.rotatingVolunteersCount;
  const volunteerFactor = totalVol > 0 ? record.availableVolunteersCount / totalVol : 0;
  const supplyFactor = Math.max(0, Math.min(1, record.supplyReadinessPct / 100));
  const slaPenalty = Math.min(0.4, record.breachedSlaCount * 0.06 + record.warningSlaCount * 0.02);

  const score =
    shelterFactor * 0.3 + volunteerFactor * 0.25 + supplyFactor * 0.45 - slaPenalty;
  return Math.max(0, Math.min(100, Math.round(score * 100)));
}

function createChecksum(seedText: string): string {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, "0");
}

function createAuditEntry(
  category: ContinuityAuditCategory,
  districtName: string,
  actorName: string,
  referenceCode: string,
  detail: string
): ContinuityLogEntry {
  const timestampUtc = new Date().toISOString();
  return {
    logId: `log-${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}`,
    timestampUtc,
    category,
    districtName,
    actorName,
    referenceCode,
    detail,
    checksum: createChecksum(`${timestampUtc}|${category}|${referenceCode}|${detail}`)
  };
}

function createSeedContinuityState(): ContinuityState {
  const nowIso = new Date().toISOString();

  const districts: DistrictContinuityRecord[] = [
    {
      districtId: "d-cmb",
      districtName: "Colombo",
      provinceName: "Western",
      dmcCode: "DMC-CMB-01",
      activeRequests: 14,
      criticalRequests: 5,
      breachedSlaCount: 2,
      warningSlaCount: 3,
      shelterCapacityTotal: 1400,
      shelterOccupiedTotal: 1210,
      availableVolunteersCount: 19,
      rotatingVolunteersCount: 6,
      supplyReadinessPct: 78,
      alertLevel: "Amber",
      lastSyncedUtc: nowIso
    },
    {
      districtId: "d-rtp",
      districtName: "Ratnapura",
      provinceName: "Sabaragamuwa",
      dmcCode: "DMC-RTP-24",
      activeRequests: 11,
      criticalRequests: 4,
      breachedSlaCount: 1,
      warningSlaCount: 4,
      shelterCapacityTotal: 950,
      shelterOccupiedTotal: 865,
      availableVolunteersCount: 12,
      rotatingVolunteersCount: 5,
      supplyReadinessPct: 69,
      alertLevel: "Red",
      lastSyncedUtc: nowIso
    },
    {
      districtId: "d-knd",
      districtName: "Kandy",
      provinceName: "Central",
      dmcCode: "DMC-KND-04",
      activeRequests: 7,
      criticalRequests: 2,
      breachedSlaCount: 0,
      warningSlaCount: 2,
      shelterCapacityTotal: 800,
      shelterOccupiedTotal: 490,
      availableVolunteersCount: 16,
      rotatingVolunteersCount: 3,
      supplyReadinessPct: 86,
      alertLevel: "Amber",
      lastSyncedUtc: nowIso
    },
    {
      districtId: "d-gmp",
      districtName: "Gampaha",
      provinceName: "Western",
      dmcCode: "DMC-GMP-02",
      activeRequests: 6,
      criticalRequests: 1,
      breachedSlaCount: 0,
      warningSlaCount: 2,
      shelterCapacityTotal: 1050,
      shelterOccupiedTotal: 710,
      availableVolunteersCount: 15,
      rotatingVolunteersCount: 2,
      supplyReadinessPct: 84,
      alertLevel: "Yellow",
      lastSyncedUtc: nowIso
    },
    {
      districtId: "d-gll",
      districtName: "Galle",
      provinceName: "Southern",
      dmcCode: "DMC-GLL-07",
      activeRequests: 3,
      criticalRequests: 0,
      breachedSlaCount: 0,
      warningSlaCount: 1,
      shelterCapacityTotal: 700,
      shelterOccupiedTotal: 310,
      availableVolunteersCount: 14,
      rotatingVolunteersCount: 1,
      supplyReadinessPct: 92,
      alertLevel: "Normal",
      lastSyncedUtc: nowIso
    }
  ];

  const requests: ReliefRequestContinuityItem[] = [
    {
      requestId: "rq-101",
      trackingCode: "RLF-CMB-801",
      districtName: "Colombo",
      sectorLabel: "Kolonnawa East",
      needCategory: "Emergency Evacuation",
      priority: "Critical",
      status: "Escalated",
      elapsedMinutes: 39,
      slaLimitMinutes: 30,
      remainingMinutes: -9,
      assignedAgency: "Disaster Management Center",
      hotlineNumber: "117",
      assignedVolunteerName: "Nimal Perera",
      escalationLevel: "NationalCenter",
      notes: "Water level rising around low-lying residential lanes; boat support requested."
    },
    {
      requestId: "rq-102",
      trackingCode: "RLF-RTP-802",
      districtName: "Ratnapura",
      sectorLabel: "Kuruwita Basin",
      needCategory: "Medical & Insulin Supply",
      priority: "Critical",
      status: "TriageAssigned",
      elapsedMinutes: 25,
      slaLimitMinutes: 30,
      remainingMinutes: 5,
      assignedAgency: "Irrigation Hydrology Unit",
      hotlineNumber: "011-2581162",
      assignedVolunteerName: null,
      escalationLevel: "ProvincialCell",
      notes: "Access road partially flooded; ambulance rendezvous coordinated at main junction."
    },
    {
      requestId: "rq-103",
      trackingCode: "RLF-KND-803",
      districtName: "Kandy",
      sectorLabel: "Udunuwara Slope",
      needCategory: "Slope Stability Inspection",
      priority: "High",
      status: "Dispatched",
      elapsedMinutes: 95,
      slaLimitMinutes: 120,
      remainingMinutes: 25,
      assignedAgency: "Landslide Research Organization",
      hotlineNumber: "011-2588946",
      assignedVolunteerName: "Dilani Silva",
      escalationLevel: "DistrictDesk",
      notes: "Minor retaining wall crack reported behind temporary shelter access path."
    },
    {
      requestId: "rq-104",
      trackingCode: "RLF-GMP-804",
      districtName: "Gampaha",
      sectorLabel: "Kelaniya North",
      needCategory: "Safe Drinking Water",
      priority: "High",
      status: "Queued",
      elapsedMinutes: 132,
      slaLimitMinutes: 120,
      remainingMinutes: -12,
      assignedAgency: "Disaster Management Center",
      hotlineNumber: "117",
      assignedVolunteerName: null,
      escalationLevel: "ProvincialCell",
      notes: "Community well contaminated by runoff; water bowser requested."
    },
    {
      requestId: "rq-105",
      trackingCode: "RLF-GLL-805",
      districtName: "Galle",
      sectorLabel: "Wakwella",
      needCategory: "Dry Rations & Tarpaulins",
      priority: "Medium",
      status: "InTransit",
      elapsedMinutes: 180,
      slaLimitMinutes: 360,
      remainingMinutes: 180,
      assignedAgency: "Disaster Management Center",
      hotlineNumber: "117",
      assignedVolunteerName: "Ruwan Wijesinghe",
      escalationLevel: "DistrictDesk",
      notes: "Standard replenishment dispatch underway."
    }
  ];

  const shelters: ShelterContinuityUnit[] = [
    {
      shelterId: "sh-1",
      shelterName: "Kolonnawa Central College Hall",
      districtName: "Colombo",
      wardOrDivision: "Kolonnawa",
      capacity: 500,
      currentOccupants: 478,
      vulnerableCount: 64,
      waterReserveDays: 2.2,
      medicalKitCount: 18,
      occupancyBand: "NearCapacity",
      recommendedRebalanceTarget: "Rajagiriya Welfare Center",
      recommendedTransferCount: 65
    },
    {
      shelterId: "sh-2",
      shelterName: "Ratnapura Civic Relief Center",
      districtName: "Ratnapura",
      wardOrDivision: "Ratnapura Urban",
      capacity: 450,
      currentOccupants: 432,
      vulnerableCount: 52,
      waterReserveDays: 1.8,
      medicalKitCount: 14,
      occupancyBand: "NearCapacity",
      recommendedRebalanceTarget: "Eheliyagoda Community Hall",
      recommendedTransferCount: 50
    },
    {
      shelterId: "sh-3",
      shelterName: "Peradeniya Transit Hub",
      districtName: "Kandy",
      wardOrDivision: "Peradeniya",
      capacity: 400,
      currentOccupants: 230,
      vulnerableCount: 21,
      waterReserveDays: 5.5,
      medicalKitCount: 30,
      occupancyBand: "Optimal",
      recommendedRebalanceTarget: null,
      recommendedTransferCount: 0
    }
  ];

  const supplies: SupplyDepotContinuityUnit[] = [
    {
      depotId: "dp-1",
      depotName: "Ratnapura Regional Depot",
      districtName: "Ratnapura",
      itemCode: "SUP-WTR-01",
      itemName: "Water Purification Tablets & Jerrycans",
      unitLabel: "Packs",
      currentStock: 340,
      dailyBurnRate: 210,
      daysOfCover: 1.6,
      stockStatus: "LowReserve",
      suggestedTransferDepot: "Kandy Central Reserve",
      suggestedTransferQty: 300
    },
    {
      depotId: "dp-2",
      depotName: "Colombo East Logistics Store",
      districtName: "Colombo",
      itemCode: "SUP-MED-04",
      itemName: "Field First Aid & ORS Kits",
      unitLabel: "Boxes",
      currentStock: 145,
      dailyBurnRate: 65,
      daysOfCover: 2.2,
      stockStatus: "LowReserve",
      suggestedTransferDepot: "Galle Southern Hub",
      suggestedTransferQty: 150
    },
    {
      depotId: "dp-3",
      depotName: "Kandy Central Reserve",
      districtName: "Kandy",
      itemCode: "SUP-DRY-09",
      itemName: "Emergency Dry Ration Bundles",
      unitLabel: "Bundles",
      currentStock: 1250,
      dailyBurnRate: 140,
      daysOfCover: 8.9,
      stockStatus: "Healthy",
      suggestedTransferDepot: null,
      suggestedTransferQty: 0
    }
  ];

  const volunteers: VolunteerContinuityMember[] = [
    {
      volunteerId: "vl-1",
      volunteerCode: "VOL-104",
      fullName: "Nimal Perera",
      districtName: "Colombo",
      specialization: "Swiftwater & Evacuation",
      dutyState: "Assigned",
      hoursWorked24h: 13.5,
      tasksCompleted7d: 14,
      matchConfidencePct: 94,
      recommendedCaseCode: "RLF-CMB-801",
      fatigueFlag: true
    },
    {
      volunteerId: "vl-2",
      volunteerCode: "VOL-118",
      fullName: "Sanduni Fernando",
      districtName: "Ratnapura",
      specialization: "Emergency Triage & First Aid",
      dutyState: "Available",
      hoursWorked24h: 6.0,
      tasksCompleted7d: 8,
      matchConfidencePct: 91,
      recommendedCaseCode: "RLF-RTP-802",
      fatigueFlag: false
    },
    {
      volunteerId: "vl-3",
      volunteerCode: "VOL-129",
      fullName: "Dilani Silva",
      districtName: "Kandy",
      specialization: "Field Assessment & Mapping",
      dutyState: "Assigned",
      hoursWorked24h: 8.5,
      tasksCompleted7d: 10,
      matchConfidencePct: 88,
      recommendedCaseCode: "RLF-KND-803",
      fatigueFlag: false
    },
    {
      volunteerId: "vl-4",
      volunteerCode: "VOL-142",
      fullName: "Ruwan Wijesinghe",
      districtName: "Galle",
      specialization: "Logistics & Supply Routing",
      dutyState: "Available",
      hoursWorked24h: 5.0,
      tasksCompleted7d: 7,
      matchConfidencePct: 86,
      recommendedCaseCode: "RLF-GMP-804",
      fatigueFlag: false
    }
  ];

  const escalations: AgencyEscalationDispatchRecord[] = [
    {
      dispatchId: "esc-1",
      trackingCode: "RLF-CMB-801",
      districtName: "Colombo",
      agencyName: "Disaster Management Center",
      hotlineNumber: "117",
      escalationLevel: "NationalCenter",
      summaryMessage: "Critical evacuation request exceeded 30-minute SLA target by 9 minutes.",
      acknowledged: false,
      dispatchedAtUtc: nowIso
    }
  ];

  const auditLogs: ContinuityLogEntry[] = [
    createAuditEntry(
      "AgencyEscalation",
      "Colombo",
      "continuity-engine",
      "RLF-CMB-801",
      "Escalated critical request to NationalCenter via Disaster Management Center (117)."
    ),
    createAuditEntry(
      "SlaEvaluation",
      "Ratnapura",
      "continuity-engine",
      "RLF-RTP-802",
      "Flagged critical medical request in pre-breach window with 5 minutes remaining."
    ),
    createAuditEntry(
      "ShelterAllocation",
      "Colombo",
      "operations-desk",
      "sh-1",
      "Evaluated shelter occupancy at 95.6%; rebalance proposal queued for 65 occupants."
    )
  ];

  const alerts: ContinuityAlertNotification[] = [
    {
      alertId: "al-1",
      timestampUtc: nowIso,
      severity: "Critical",
      districtName: "Colombo",
      title: "SLA Breach: RLF-CMB-801",
      body: "Emergency Evacuation request in Kolonnawa East exceeded SLA by 9 minutes.",
      acknowledged: false
    },
    {
      alertId: "al-2",
      timestampUtc: nowIso,
      severity: "High",
      districtName: "Ratnapura",
      title: "Low Water Reserve: SUP-WTR-01",
      body: "Ratnapura Regional Depot at 1.6 days of supply cover.",
      acknowledged: false
    },
    {
      alertId: "al-3",
      timestampUtc: nowIso,
      severity: "Warning",
      districtName: "Colombo",
      title: "Volunteer Duty Fatigue: VOL-104",
      body: "Nimal Perera logged 13.5 active hours in the past 24 hours.",
      acknowledged: false
    }
  ];

  return {
    mode: "SurgeResponse",
    activeTab: "dashboard",
    selectedDistrict: "All",
    priorityFilter: "All",
    searchTerm: "",
    districts,
    requests,
    shelters,
    supplies,
    volunteers,
    escalations,
    auditLogs,
    alerts,
    bannerMessage: null
  };
}

function continuityReducer(state: ContinuityState, action: ContinuityAction): ContinuityState {
  switch (action.type) {
    case "SET_TAB":
      return { ...state, activeTab: action.tab };

    case "SET_DISTRICT":
      return { ...state, selectedDistrict: action.district };

    case "SET_PRIORITY":
      return { ...state, priorityFilter: action.priority };

    case "SET_SEARCH":
      return { ...state, searchTerm: action.term };

    case "SET_MODE": {
      const log = createAuditEntry(
        "SystemAlert",
        state.selectedDistrict === "All" ? "National" : state.selectedDistrict,
        "continuity-operator",
        action.mode,
        `Switched relief continuity operating mode to ${action.mode}.`
      );
      return {
        ...state,
        mode: action.mode,
        bannerMessage: `Operating mode updated to ${action.mode}.`,
        auditLogs: [log, ...state.auditLogs]
      };
    }

    case "CLEAR_BANNER":
      return { ...state, bannerMessage: null };

    case "ESCALATE_REQUEST": {
      const target = state.requests.find((r) => r.requestId === action.requestId);
      if (!target) return state;

      const updatedRequests = state.requests.map((r) =>
        r.requestId === action.requestId
          ? { ...r, status: "Escalated" as ReliefRequestStatus, escalationLevel: action.level }
          : r
      );

      const newDispatch: AgencyEscalationDispatchRecord = {
        dispatchId: `esc-${Date.now()}`,
        trackingCode: target.trackingCode,
        districtName: target.districtName,
        agencyName: target.assignedAgency,
        hotlineNumber: target.hotlineNumber,
        escalationLevel: action.level,
        summaryMessage: `Escalated ${target.trackingCode} (${target.needCategory}) to ${action.level}.`,
        acknowledged: false,
        dispatchedAtUtc: new Date().toISOString()
      };

      const log = createAuditEntry(
        "AgencyEscalation",
        target.districtName,
        "continuity-operator",
        target.trackingCode,
        `Escalated request ${target.trackingCode} to ${action.level} (${target.assignedAgency}).`
      );

      return {
        ...state,
        requests: updatedRequests,
        escalations: [newDispatch, ...state.escalations],
        auditLogs: [log, ...state.auditLogs],
        bannerMessage: `Escalated ${target.trackingCode} to ${action.level}.`
      };
    }

    case "EXTEND_REQUEST_SLA": {
      const target = state.requests.find((r) => r.requestId === action.requestId);
      if (!target) return state;

      const updatedRequests = state.requests.map((r) => {
        if (r.requestId !== action.requestId) return r;
        const nextLimit = r.slaLimitMinutes + action.extraMinutes;
        const nextRemaining = nextLimit - r.elapsedMinutes;
        return {
          ...r,
          slaLimitMinutes: nextLimit,
          remainingMinutes: nextRemaining
        };
      });

      const log = createAuditEntry(
        "SlaEvaluation",
        target.districtName,
        "continuity-operator",
        target.trackingCode,
        `Extended SLA window by +${action.extraMinutes} minutes for ${target.trackingCode}.`
      );

      return {
        ...state,
        requests: updatedRequests,
        auditLogs: [log, ...state.auditLogs],
        bannerMessage: `Extended SLA by +${action.extraMinutes}m for ${target.trackingCode}.`
      };
    }

    case "ASSIGN_VOLUNTEER_TO_REQUEST": {
      const vol = state.volunteers.find((v) => v.volunteerCode === action.volunteerCode);
      const req = state.requests.find((r) => r.requestId === action.requestId);
      if (!req) return state;

      const assigneeName = vol ? vol.fullName : action.volunteerCode;

      const updatedRequests = state.requests.map((r) =>
        r.requestId === action.requestId
          ? {
              ...r,
              assignedVolunteerName: assigneeName,
              status: r.status === "Queued" ? ("Dispatched" as ReliefRequestStatus) : r.status
            }
          : r
      );

      const updatedVolunteers = state.volunteers.map((v) =>
        v.volunteerCode === action.volunteerCode
          ? { ...v, dutyState: "Assigned" as VolunteerDutyState, recommendedCaseCode: req.trackingCode }
          : v
      );

      const log = createAuditEntry(
        "VolunteerAssignment",
        req.districtName,
        "continuity-operator",
        req.trackingCode,
        `Assigned ${assigneeName} (${action.volunteerCode}) to ${req.trackingCode}.`
      );

      return {
        ...state,
        requests: updatedRequests,
        volunteers: updatedVolunteers,
        auditLogs: [log, ...state.auditLogs],
        bannerMessage: `Assigned ${assigneeName} to ${req.trackingCode}.`
      };
    }

    case "REBALANCE_SHELTER": {
      const shelter = state.shelters.find((s) => s.shelterId === action.shelterId);
      if (!shelter) return state;

      const transferQty = shelter.recommendedTransferCount || 25;
      const updatedShelters = state.shelters.map((s) => {
        if (s.shelterId !== action.shelterId) return s;
        const nextOccupants = Math.max(0, s.currentOccupants - transferQty);
        return {
          ...s,
          currentOccupants: nextOccupants,
          occupancyBand: classifyShelterBand(s.capacity, nextOccupants),
          recommendedTransferCount: 0,
          recommendedRebalanceTarget: null
        };
      });

      const log = createAuditEntry(
        "ShelterAllocation",
        shelter.districtName,
        "continuity-operator",
        shelter.shelterName,
        `Rebalanced ${transferQty} occupants from ${shelter.shelterName}.`
      );

      return {
        ...state,
        shelters: updatedShelters,
        auditLogs: [log, ...state.auditLogs],
        bannerMessage: `Rebalanced ${transferQty} occupants from ${shelter.shelterName}.`
      };
    }

    case "DISPATCH_SUPPLY_TRANSFER": {
      const depot = state.supplies.find((d) => d.depotId === action.depotId);
      if (!depot) return state;

      const qty = depot.suggestedTransferQty || 100;
      const updatedSupplies = state.supplies.map((d) => {
        if (d.depotId !== action.depotId) return d;
        const nextStock = d.currentStock + qty;
        const nextDays =
          d.dailyBurnRate > 0 ? Number((nextStock / d.dailyBurnRate).toFixed(1)) : d.daysOfCover;
        return {
          ...d,
          currentStock: nextStock,
          daysOfCover: nextDays,
          stockStatus: classifySupplyStatus(nextDays),
          suggestedTransferQty: 0,
          suggestedTransferDepot: null
        };
      });

      const log = createAuditEntry(
        "SupplyDispatch",
        depot.districtName,
        "continuity-operator",
        depot.itemCode,
        `Dispatched ${qty} ${depot.unitLabel} of ${depot.itemName} to ${depot.depotName}.`
      );

      return {
        ...state,
        supplies: updatedSupplies,
        auditLogs: [log, ...state.auditLogs],
        bannerMessage: `Replenished ${qty} ${depot.unitLabel} for ${depot.depotName}.`
      };
    }

    case "TOGGLE_VOLUNTEER_ROTATION": {
      const vol = state.volunteers.find((v) => v.volunteerId === action.volunteerId);
      if (!vol) return state;

      const nextState: VolunteerDutyState =
        vol.dutyState === "RestRotation" ? "Available" : "RestRotation";

      const updatedVolunteers = state.volunteers.map((v) =>
        v.volunteerId === action.volunteerId
          ? {
              ...v,
              dutyState: nextState,
              fatigueFlag: nextState === "RestRotation" ? false : v.fatigueFlag
            }
          : v
      );

      const log = createAuditEntry(
        "VolunteerAssignment",
        vol.districtName,
        "continuity-operator",
        vol.volunteerCode,
        `Updated volunteer ${vol.fullName} (${vol.volunteerCode}) duty state to ${nextState}.`
      );

      return {
        ...state,
        volunteers: updatedVolunteers,
        auditLogs: [log, ...state.auditLogs],
        bannerMessage: `${vol.fullName} set to ${nextState}.`
      };
    }

    case "ACKNOWLEDGE_ESCALATION": {
      const updated = state.escalations.map((e) =>
        e.dispatchId === action.dispatchId ? { ...e, acknowledged: true } : e
      );
      return {
        ...state,
        escalations: updated,
        bannerMessage: "Agency escalation dispatch acknowledged."
      };
    }

    case "ACKNOWLEDGE_ALERT": {
      const updated = state.alerts.map((a) =>
        a.alertId === action.alertId ? { ...a, acknowledged: true } : a
      );
      return {
        ...state,
        alerts: updated,
        bannerMessage: "Continuity alert acknowledged."
      };
    }

    case "RECORD_CUSTOM_CONTINUITY_ACTION": {
      const log = createAuditEntry(
        "SystemAlert",
        action.districtName,
        "continuity-operator",
        `OPS-${Date.now().toString().slice(-5)}`,
        action.summary
      );
      return {
        ...state,
        auditLogs: [log, ...state.auditLogs],
        bannerMessage: "Continuity action recorded in audit trail."
      };
    }

    default:
      return state;
  }
}

export interface ReliefContinuityProps {
  defaultDistrict?: string;
  operatorLabel?: string;
}

export const ReliefContinuity: React.FC<ReliefContinuityProps> = ({
  defaultDistrict = "All",
  operatorLabel = "continuity-desk-01"
}) => {
  const [state, dispatch] = useReducer(continuityReducer, undefined, () => ({
    ...createSeedContinuityState(),
    selectedDistrict: defaultDistrict
  }));

  const [customDistrict, setCustomDistrict] = useState<string>("Colombo");
  const [customSummary, setCustomSummary] = useState<string>("");

  const districtNames = useMemo(() => {
    const set = new Set<string>(["All"]);
    state.districts.forEach((d) => set.add(d.districtName));
    Object.keys(DISTRICT_REFERENCE_MAP).forEach((d) => set.add(d));
    return Array.from(set);
  }, [state.districts]);

  const filteredRequests = useMemo(() => {
    return state.requests.filter((req) => {
      const matchesDistrict =
        state.selectedDistrict === "All" ||
        req.districtName.toLowerCase() === state.selectedDistrict.toLowerCase();
      const matchesPriority =
        state.priorityFilter === "All" || req.priority === state.priorityFilter;
      const q = state.searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        req.trackingCode.toLowerCase().includes(q) ||
        req.needCategory.toLowerCase().includes(q) ||
        req.sectorLabel.toLowerCase().includes(q) ||
        req.districtName.toLowerCase().includes(q);
      return matchesDistrict && matchesPriority && matchesSearch;
    });
  }, [state.requests, state.selectedDistrict, state.priorityFilter, state.searchTerm]);

  const filteredShelters = useMemo(() => {
    return state.shelters.filter((s) => {
      const matchesDistrict =
        state.selectedDistrict === "All" ||
        s.districtName.toLowerCase() === state.selectedDistrict.toLowerCase();
      const q = state.searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        s.shelterName.toLowerCase().includes(q) ||
        s.wardOrDivision.toLowerCase().includes(q) ||
        s.districtName.toLowerCase().includes(q);
      return matchesDistrict && matchesSearch;
    });
  }, [state.shelters, state.selectedDistrict, state.searchTerm]);

  const filteredSupplies = useMemo(() => {
    return state.supplies.filter((item) => {
      const matchesDistrict =
        state.selectedDistrict === "All" ||
        item.districtName.toLowerCase() === state.selectedDistrict.toLowerCase();
      const q = state.searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.itemName.toLowerCase().includes(q) ||
        item.itemCode.toLowerCase().includes(q) ||
        item.depotName.toLowerCase().includes(q);
      return matchesDistrict && matchesSearch;
    });
  }, [state.supplies, state.selectedDistrict, state.searchTerm]);

  const filteredVolunteers = useMemo(() => {
    return state.volunteers.filter((vol) => {
      const matchesDistrict =
        state.selectedDistrict === "All" ||
        vol.districtName.toLowerCase() === state.selectedDistrict.toLowerCase();
      const q = state.searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        vol.fullName.toLowerCase().includes(q) ||
        vol.volunteerCode.toLowerCase().includes(q) ||
        vol.specialization.toLowerCase().includes(q);
      return matchesDistrict && matchesSearch;
    });
  }, [state.volunteers, state.selectedDistrict, state.searchTerm]);

  const filteredAuditLogs = useMemo(() => {
    return state.auditLogs.filter((log) => {
      const matchesDistrict =
        state.selectedDistrict === "All" ||
        log.districtName.toLowerCase() === state.selectedDistrict.toLowerCase() ||
        log.districtName === "National";
      const q = state.searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        log.referenceCode.toLowerCase().includes(q) ||
        log.detail.toLowerCase().includes(q) ||
        log.category.toLowerCase().includes(q);
      return matchesDistrict && matchesSearch;
    });
  }, [state.auditLogs, state.selectedDistrict, state.searchTerm]);

  const summaryMetrics = useMemo(() => {
    const activeCount = filteredRequests.length;
    const breachedCount = filteredRequests.filter((r) => r.remainingMinutes < 0).length;
    const totalCap = filteredShelters.reduce((acc, s) => acc + s.capacity, 0);
    const totalOcc = filteredShelters.reduce((acc, s) => acc + s.currentOccupants, 0);
    const shelterPct = totalCap > 0 ? Math.round((totalOcc / totalCap) * 100) : 0;
    const availableVols = filteredVolunteers.filter((v) => v.dutyState === "Available").length;
    const unackedAlerts = state.alerts.filter((a) => !a.acknowledged).length;

    return {
      activeCount,
      breachedCount,
      shelterPct,
      availableVols,
      unackedAlerts
    };
  }, [filteredRequests, filteredShelters, filteredVolunteers, state.alerts]);

  const handleRecordCustomAction = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const trimmed = customSummary.trim();
      if (!trimmed) return;
      dispatch({
        type: "RECORD_CUSTOM_CONTINUITY_ACTION",
        districtName: customDistrict,
        summary: `${trimmed} (by ${operatorLabel})`
      });
      setCustomSummary("");
    },
    [customDistrict, customSummary, operatorLabel]
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6 text-slate-900">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Relief Continuity &amp; Response Coordination
            </h1>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
              Mode: {state.mode}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            End-to-end SLA tracking, agency escalations, shelter capacity balancing, supply
            replenishment, and volunteer duty continuity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Operating Mode"
            value={state.mode}
            onChange={(e) =>
              dispatch({ type: "SET_MODE", mode: e.target.value as ReliefContinuityMode })
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
          >
            <option value="Standard">Standard</option>
            <option value="SurgeResponse">SurgeResponse</option>
            <option value="DistrictFailover">DistrictFailover</option>
            <option value="ContinuityHold">ContinuityHold</option>
          </select>

          <select
            aria-label="District Filter"
            value={state.selectedDistrict}
            onChange={(e) => dispatch({ type: "SET_DISTRICT", district: e.target.value })}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
          >
            {districtNames.map((name) => (
              <option key={name} value={name}>
                {name === "All" ? "All Districts" : name}
              </option>
            ))}
          </select>

          <select
            aria-label="Priority Filter"
            value={state.priorityFilter}
            onChange={(e) => dispatch({ type: "SET_PRIORITY", priority: e.target.value })}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
          >
            <option value="All">All Priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <input
            type="search"
            value={state.searchTerm}
            onChange={(e) => dispatch({ type: "SET_SEARCH", term: e.target.value })}
            placeholder="Search tracking code, shelter, item..."
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
          />
        </div>
      </div>

      {state.bannerMessage && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <span>{state.bannerMessage}</span>
          <button
            type="button"
            onClick={() => dispatch({ type: "CLEAR_BANNER" })}
            className="text-xs font-semibold text-emerald-800 underline"
          >
            Close
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase text-slate-500">Tracked Requests</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{summaryMetrics.activeCount}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase text-slate-500">SLA Breaches</div>
          <div className="mt-1 text-2xl font-bold text-red-700">
            {summaryMetrics.breachedCount}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase text-slate-500">Shelter Occupancy</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{summaryMetrics.shelterPct}%</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase text-slate-500">Available Volunteers</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {summaryMetrics.availableVols}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase text-slate-500">Active Alerts</div>
          <div className="mt-1 text-2xl font-bold text-amber-700">
            {summaryMetrics.unackedAlerts}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            ["dashboard", "District Continuity"],
            ["requests", `Relief & SLA (${filteredRequests.length})`],
            ["shelters", `Shelters (${filteredShelters.length})`],
            ["supplies", `Supplies (${filteredSupplies.length})`],
            ["volunteers", `Volunteers (${filteredVolunteers.length})`],
            ["escalations", `Agency Escalations (${state.escalations.length})`],
            ["audit", `Audit & Alerts (${filteredAuditLogs.length})`]
          ] as Array<[ContinuityViewTab, string]>
        ).map(([tabKey, label]) => (
          <button
            key={tabKey}
            type="button"
            onClick={() => dispatch({ type: "SET_TAB", tab: tabKey })}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              state.activeTab === tabKey
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {state.activeTab === "dashboard" && (
        <div className="space-y-6">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-900">
                District Continuity Scores &amp; Capacity Overview
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">District</th>
                    <th className="px-4 py-3">DMC Code</th>
                    <th className="px-4 py-3">Requests (Crit)</th>
                    <th className="px-4 py-3">SLA Breach / Warn</th>
                    <th className="px-4 py-3">Shelters</th>
                    <th className="px-4 py-3">Supply Readiness</th>
                    <th className="px-4 py-3">Continuity Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {state.districts
                    .filter(
                      (d) =>
                        state.selectedDistrict === "All" ||
                        d.districtName.toLowerCase() === state.selectedDistrict.toLowerCase()
                    )
                    .map((district) => {
                      const score = calculateDistrictContinuityScore(district);
                      return (
                        <tr key={district.districtId} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-medium text-slate-900">
                            {district.districtName} ({district.provinceName})
                          </td>
                          <td className="px-4 py-3 font-mono text-xs">{district.dmcCode}</td>
                          <td className="px-4 py-3">
                            {district.activeRequests} ({district.criticalRequests})
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-semibold text-red-700">
                              {district.breachedSlaCount}
                            </span>{" "}
                            / <span className="text-amber-700">{district.warningSlaCount}</span>
                          </td>
                          <td className="px-4 py-3">
                            {district.shelterOccupiedTotal}/{district.shelterCapacityTotal}
                          </td>
                          <td className="px-4 py-3">{district.supplyReadinessPct}%</td>
                          <td className="px-4 py-3 font-bold text-slate-900">{score}/100</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>

          <form
            onSubmit={handleRecordCustomAction}
            className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-end"
          >
            <div className="w-full sm:w-48">
              <label className="block text-xs font-semibold text-slate-600">District</label>
              <select
                value={customDistrict}
                onChange={(e) => setCustomDistrict(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {Object.keys(DISTRICT_REFERENCE_MAP).map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-600">
                Continuity Checkpoint Note
              </label>
              <input
                type="text"
                value={customSummary}
                onChange={(e) => setCustomSummary(e.target.value)}
                placeholder="Record field coordination update or continuity check..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Log Checkpoint
            </button>
          </form>
        </div>
      )}

      {state.activeTab === "requests" && (
        <div className="space-y-4">
          {filteredRequests.map((req) => {
            const isOverdue = req.remainingMinutes < 0;
            return (
              <div
                key={req.requestId}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900">{req.trackingCode}</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {req.districtName} - {req.sectorLabel}
                    </span>
                    <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-900">
                      {req.priority}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        isOverdue ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {isOverdue
                        ? `SLA Overdue by ${Math.abs(req.remainingMinutes)}m`
                        : `${req.remainingMinutes}m remaining (Limit ${req.slaLimitMinutes}m)`}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-800">
                    {req.needCategory} &bull; Status: {req.status} &bull; Level:{" "}
                    {req.escalationLevel}
                  </p>
                  <p className="text-xs text-slate-600">{req.notes}</p>
                  <p className="text-xs text-slate-500">
                    Agency: {req.assignedAgency} ({req.hotlineNumber}) | Volunteer:{" "}
                    {req.assignedVolunteerName ?? "Unassigned"}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: "EXTEND_REQUEST_SLA",
                        requestId: req.requestId,
                        extraMinutes: 30
                      })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    +30m SLA
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: "ASSIGN_VOLUNTEER_TO_REQUEST",
                        requestId: req.requestId,
                        volunteerCode: "VOL-118"
                      })
                    }
                    className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Assign VOL-118
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: "ESCALATE_REQUEST",
                        requestId: req.requestId,
                        level: "NationalCenter"
                      })
                    }
                    className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Escalate National
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {state.activeTab === "shelters" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredShelters.map((shelter) => (
            <div
              key={shelter.shelterId}
              className="flex flex-col justify-between space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    {shelter.districtName} &bull; {shelter.wardOrDivision}
                  </span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                    {shelter.occupancyBand}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{shelter.shelterName}</h3>
                <p className="text-sm text-slate-700">
                  Occupants: <strong>{shelter.currentOccupants}</strong> / {shelter.capacity} (
                  {shelter.vulnerableCount} vulnerable)
                </p>
                <p className="text-xs text-slate-500">
                  Water cover: {shelter.waterReserveDays} days | Medical kits:{" "}
                  {shelter.medicalKitCount}
                </p>
                {shelter.recommendedTransferCount > 0 && (
                  <p className="rounded-md bg-slate-50 p-2 text-xs text-slate-700">
                    Suggested transfer of <strong>{shelter.recommendedTransferCount}</strong>{" "}
                    occupants to {shelter.recommendedRebalanceTarget}.
                  </p>
                )}
              </div>

              {shelter.recommendedTransferCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    dispatch({ type: "REBALANCE_SHELTER", shelterId: shelter.shelterId })
                  }
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Execute Rebalance
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {state.activeTab === "supplies" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredSupplies.map((depot) => (
            <div
              key={depot.depotId}
              className="flex flex-col justify-between space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-slate-500">{depot.itemCode}</span>
                  <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-900">
                    {depot.stockStatus}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{depot.itemName}</h3>
                <p className="text-sm text-slate-700">
                  Depot: {depot.depotName} ({depot.districtName})
                </p>
                <p className="text-xs text-slate-600">
                  Stock: <strong>{depot.currentStock}</strong> {depot.unitLabel} | Burn:{" "}
                  {depot.dailyBurnRate}/day | Cover: <strong>{depot.daysOfCover} days</strong>
                </p>
                {depot.suggestedTransferQty > 0 && (
                  <p className="rounded-md bg-slate-50 p-2 text-xs text-slate-700">
                    Transfer <strong>{depot.suggestedTransferQty}</strong> {depot.unitLabel} from{" "}
                    {depot.suggestedTransferDepot}.
                  </p>
                )}
              </div>

              {depot.suggestedTransferQty > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    dispatch({ type: "DISPATCH_SUPPLY_TRANSFER", depotId: depot.depotId })
                  }
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Dispatch Replenishment
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {state.activeTab === "volunteers" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredVolunteers.map((vol) => (
            <div
              key={vol.volunteerId}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900">
                    {vol.fullName} ({vol.volunteerCode})
                  </span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {vol.dutyState}
                  </span>
                  {vol.fatigueFlag && (
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                      Fatigue Flag
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-700">
                  {vol.districtName} &bull; {vol.specialization}
                </p>
                <p className="text-xs text-slate-500">
                  24h Duty: {vol.hoursWorked24h}h | 7d Tasks: {vol.tasksCompleted7d} | Match:{" "}
                  {vol.matchConfidencePct}% {vol.recommendedCaseCode ? `(${vol.recommendedCaseCode})` : ""}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  dispatch({ type: "TOGGLE_VOLUNTEER_ROTATION", volunteerId: vol.volunteerId })
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                {vol.dutyState === "RestRotation" ? "Return to Duty" : "Set Rest Rotation"}
              </button>
            </div>
          ))}
        </div>
      )}

      {state.activeTab === "escalations" && (
        <div className="space-y-3">
          {state.escalations.map((esc) => (
            <div
              key={esc.dispatchId}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900">{esc.trackingCode}</span>
                  <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">
                    {esc.escalationLevel}
                  </span>
                  <span className="text-xs text-slate-500">
                    {esc.districtName} &bull; {esc.agencyName} ({esc.hotlineNumber})
                  </span>
                </div>
                <p className="text-sm text-slate-700">{esc.summaryMessage}</p>
              </div>

              {!esc.acknowledged ? (
                <button
                  type="button"
                  onClick={() =>
                    dispatch({ type: "ACKNOWLEDGE_ESCALATION", dispatchId: esc.dispatchId })
                  }
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Acknowledge
                </button>
              ) : (
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                  Acknowledged
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {state.activeTab === "audit" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Active Continuity Alerts</h2>
            {state.alerts.map((alert) => (
              <div
                key={alert.alertId}
                className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                      {alert.severity}
                    </span>
                    <span className="text-sm font-bold text-slate-900">{alert.title}</span>
                  </div>
                  <p className="text-xs text-slate-700">{alert.body}</p>
                </div>
                {!alert.acknowledged && (
                  <button
                    type="button"
                    onClick={() => dispatch({ type: "ACKNOWLEDGE_ALERT", alertId: alert.alertId })}
                    className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Ack
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Continuity Audit Trail</h2>
            {filteredAuditLogs.map((entry) => (
              <div key={entry.logId} className="rounded-lg border border-slate-200 p-4 text-xs">
                <div className="flex items-center justify-between font-mono text-slate-500">
                  <span>
                    {entry.category} &bull; {entry.referenceCode}
                  </span>
                  <span>#{entry.checksum}</span>
                </div>
                <p className="mt-1 text-sm text-slate-800">{entry.detail}</p>
                <p className="mt-1 text-slate-500">
                  {entry.districtName} &bull; {entry.actorName}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ReliefContinuity;
"use client";

import React, { useCallback, useEffect, useMemo, useReducer, useState } from "react";

export type ContinuityOperationalState =
  | "Nominal"
  | "Elevated"
  | "Degraded"
  | "FailoverActive"
  | "RecoveryVerification";

export type EscalationTier =
  | "DistrictCoordinator"
  | "ProvincialCommand"
  | "NationalEmergencyCenter"
  | "InterAgencyTaskForce";

export type AgencyChannelType =
  | "DisasterManagementCenter"
  | "SuwaSeriyaAmbulance"
  | "SriLankaPolice"
  | "IrrigationHydrology"
  | "LandslideResearchOrganization"
  | "DistrictSecretariat";

export type HydrologyAlertGrade =
  | "Normal"
  | "AlertLevel"
  | "MinorFlood"
  | "MajorFlood"
  | "CriticalOverflow";

export type AdministrativeActionCategory =
  | "SlaOverride"
  | "ShelterCapacityRebalance"
  | "StockRedistribution"
  | "VolunteerReassignment"
  | "DonationHoldRelease"
  | "AlertBroadcastApproval"
  | "AiPolicyThresholdAdjustment"
  | "AgencyDispatchRouting";

export type DirectiveExecutionStatus =
  | "Queued"
  | "Validating"
  | "Applied"
  | "Deferred"
  | "RolledBack";

export type RecommendationReviewOutcome =
  | "Pending"
  | "ApprovedAsSuggested"
  | "ModifiedAndApproved"
  | "Rejected"
  | "Expired";

export type AuditEventSeverity =
  | "Informational"
  | "Notice"
  | "Warning"
  | "High"
  | "Critical";

export type NotificationReadState =
  | "Unread"
  | "Acknowledged"
  | "Dismissed"
  | "Actioned";

export interface DistrictOperationalSnapshot {
  districtCode: string;
  districtName: string;
  provinceName: string;
  activeCriticalRequests: number;
  activeHighRequests: number;
  overdueSlaCount: number;
  totalShelterCapacity: number;
  occupiedShelterSpaces: number;
  availableVolunteers: number;
  assignedVolunteers: number;
  resourceReserveRatio: number;
  hydrologyGrade: HydrologyAlertGrade;
  compositeRiskIndex: number;
  capturedAtUtc: string;
}

export interface SlaBreachEvaluation {
  requestId: string;
  referenceCode: string;
  districtName: string;
  category: string;
  urgencyLevel: string;
  elapsedMinutes: number;
  remainingMinutes: number;
  isWarningZone: boolean;
  isBreached: boolean;
  recommendedTier: EscalationTier;
  recommendedAgency: AgencyChannelType;
  recommendedAction: string;
}

export interface ShelterRebalanceCandidate {
  sourceShelterId: string;
  sourceShelterName: string;
  targetShelterId: string;
  targetShelterName: string;
  districtName: string;
  recommendedTransferCount: number;
  distanceKm: number;
  estimatedTransferMinutes: number;
  postTransferSourceOccupancyRate: number;
  postTransferTargetOccupancyRate: number;
}

export interface ResourceContinuityTransfer {
  sourceDepotId: string;
  sourceDepotName: string;
  targetDepotId: string;
  targetDepotName: string;
  itemSku: string;
  itemName: string;
  transferQuantity: number;
  priorityScore: number;
  justification: string;
}

export interface VolunteerFatigueAssessment {
  volunteerId: string;
  volunteerCode: string;
  fullName: string;
  districtName: string;
  activeHoursLast24H: number;
  completedTasksLast7D: number;
  readinessScore: number;
  requiresRotation: boolean;
  rotationRecommendation: string;
}

export interface DonationComplianceReviewItem {
  donationId: string;
  campaignCode: string;
  donorReference: string;
  amountLkr: number;
  currency: string;
  submissionsInWindow: number;
  riskScore: number;
  triggeredRules: string[];
  recommendedDisposition: string;
}

export interface AiVolunteerRecommendationItem {
  recommendationId: string;
  caseId: string;
  caseNumber: string;
  districtName: string;
  recommendedVolunteerId: string;
  volunteerCode: string;
  volunteerName: string;
  matchScore: number;
  proximityScore: number;
  skillAlignmentScore: number;
  workloadBalanceScore: number;
  estimatedTravelMinutes: number;
  modelVersion: string;
  rationaleSummary: string;
  matchedFactors: string[];
  riskNotes: string[];
  reviewOutcome: RecommendationReviewOutcome;
  reviewedByUserId: string | null;
  generatedAtUtc: string;
}

export interface AiGovernanceTelemetry {
  activeProviderName: string;
  fallbackProviderName: string;
  totalRecommendationsEvaluated: number;
  approvedWithoutChangesCount: number;
  modifiedByCoordinatorCount: number;
  rejectedCount: number;
  averageConfidenceScore: number;
  approvalRate: number;
  fallbackModeEngaged: boolean;
  windowStartUtc: string;
  windowEndUtc: string;
}

export interface AdministrativeDirective {
  directiveId: string;
  correlationId: string;
  category: AdministrativeActionCategory;
  targetEntityCode: string;
  districtName: string;
  initiatedByCoordinatorId: string;
  summary: string;
  parameters: Record<string, string>;
  createdAtUtc: string;
}

export interface DirectiveExecutionReceipt {
  directiveId: string;
  status: DirectiveExecutionStatus;
  outcomeSummary: string;
  affectedRecords: string[];
  processedAtUtc: string;
}

export interface AgencyRoutingEnvelope {
  routingId: string;
  agency: AgencyChannelType;
  hotlineCode: string;
  districtName: string;
  subjectLine: string;
  payloadDigest: string;
  priorityRank: number;
  requiresAcknowledgment: boolean;
  dispatchedAtUtc: string;
}

export interface ContinuityAuditEntry {
  auditId: string;
  sequenceCode: string;
  occurredAtUtc: string;
  severity: AuditEventSeverity;
  actorRole: string;
  actorId: string;
  actionType: string;
  entityType: string;
  entityId: string;
  districtName: string;
  summary: string;
  entryHash: string;
}

export interface ContinuitySystemNotification {
  notificationId: string;
  notificationCode: string;
  createdAtUtc: string;
  severity: AuditEventSeverity;
  channel: string;
  readState: NotificationReadState;
  districtName: string;
  title: string;
  message: string;
  requiresAction: boolean;
}

export interface AdminContinuityWorkspacePayload {
  systemState: ContinuityOperationalState;
  generatedAtUtc: string;
  totalActiveIncidents: number;
  totalPendingRequests: number;
  totalOverdueSlaRequests: number;
  nationalShelterOccupancyRate: number;
  nationalResourceReadinessRate: number;
  activeFieldVolunteers: number;
  pendingDonationReviews: number;
  aiGovernance: AiGovernanceTelemetry;
  districtSummaries: DistrictOperationalSnapshot[];
  urgentSlaEvaluations: SlaBreachEvaluation[];
  shelterRebalanceSuggestions: ShelterRebalanceCandidate[];
  resourceTransferSuggestions: ResourceContinuityTransfer[];
  volunteerRotationAlerts: VolunteerFatigueAssessment[];
  flaggedDonations: DonationComplianceReviewItem[];
  volunteerRecommendations: AiVolunteerRecommendationItem[];
  recentAgencyDispatches: AgencyRoutingEnvelope[];
  recentAuditEntries: ContinuityAuditEntry[];
  systemNotifications: ContinuitySystemNotification[];
}

export type WorkspaceTabKey =
  | "overview"
  | "sla"
  | "logistics"
  | "volunteers"
  | "donations"
  | "audit"
  | "notifications";

interface DistrictGeoEntry {
  code: string;
  name: string;
  province: string;
  dmcDeskCode: string;
}

const SRI_LANKA_DISTRICT_REGISTRY: Record<string, DistrictGeoEntry> = {
  Colombo: { code: "LK-11", name: "Colombo", province: "Western", dmcDeskCode: "DMC-WP-CMB" },
  Gampaha: { code: "LK-12", name: "Gampaha", province: "Western", dmcDeskCode: "DMC-WP-GMP" },
  Kalutara: { code: "LK-13", name: "Kalutara", province: "Western", dmcDeskCode: "DMC-WP-KLT" },
  Kandy: { code: "LK-21", name: "Kandy", province: "Central", dmcDeskCode: "DMC-CP-KND" },
  Matale: { code: "LK-22", name: "Matale", province: "Central", dmcDeskCode: "DMC-CP-MTL" },
  "Nuwara Eliya": { code: "LK-23", name: "Nuwara Eliya", province: "Central", dmcDeskCode: "DMC-CP-NWE" },
  Galle: { code: "LK-31", name: "Galle", province: "Southern", dmcDeskCode: "DMC-SP-GLL" },
  Matara: { code: "LK-32", name: "Matara", province: "Southern", dmcDeskCode: "DMC-SP-MTR" },
  Hambantota: { code: "LK-33", name: "Hambantota", province: "Southern", dmcDeskCode: "DMC-SP-HMB" },
  Jaffna: { code: "LK-41", name: "Jaffna", province: "Northern", dmcDeskCode: "DMC-NP-JFN" },
  Kilinochchi: { code: "LK-42", name: "Kilinochchi", province: "Northern", dmcDeskCode: "DMC-NP-KLN" },
  Mannar: { code: "LK-43", name: "Mannar", province: "Northern", dmcDeskCode: "DMC-NP-MNR" },
  Vavuniya: { code: "LK-44", name: "Vavuniya", province: "Northern", dmcDeskCode: "DMC-NP-VVN" },
  Mullaitivu: { code: "LK-45", name: "Mullaitivu", province: "Northern", dmcDeskCode: "DMC-NP-MLT" },
  Batticaloa: { code: "LK-51", name: "Batticaloa", province: "Eastern", dmcDeskCode: "DMC-EP-BTC" },
  Ampara: { code: "LK-52", name: "Ampara", province: "Eastern", dmcDeskCode: "DMC-EP-AMP" },
  Trincomalee: { code: "LK-53", name: "Trincomalee", province: "Eastern", dmcDeskCode: "DMC-EP-TRC" },
  Kurunegala: { code: "LK-61", name: "Kurunegala", province: "North Western", dmcDeskCode: "DMC-NW-KRG" },
  Puttalam: { code: "LK-62", name: "Puttalam", province: "North Western", dmcDeskCode: "DMC-NW-PTL" },
  Anuradhapura: { code: "LK-71", name: "Anuradhapura", province: "North Central", dmcDeskCode: "DMC-NC-ADP" },
  Polonnaruwa: { code: "LK-72", name: "Polonnaruwa", province: "North Central", dmcDeskCode: "DMC-NC-PLN" },
  Badulla: { code: "LK-81", name: "Badulla", province: "Uva", dmcDeskCode: "DMC-UV-BDL" },
  Monaragala: { code: "LK-82", name: "Monaragala", province: "Uva", dmcDeskCode: "DMC-UV-MNR" },
  Ratnapura: { code: "LK-91", name: "Ratnapura", province: "Sabaragamuwa", dmcDeskCode: "DMC-SG-RTP" },
  Kegalle: { code: "LK-92", name: "Kegalle", province: "Sabaragamuwa", dmcDeskCode: "DMC-SG-KGL" }
};

export function resolveAgencyHotline(agency: AgencyChannelType): string {
  switch (agency) {
    case "DisasterManagementCenter": return "117";
    case "SuwaSeriyaAmbulance": return "1990";
    case "SriLankaPolice": return "119";
    case "IrrigationHydrology": return "011-2581162";
    case "LandslideResearchOrganization": return "011-2588946";
    case "DistrictSecretariat": return "1919";
    default: return "117";
  }
}

export function resolveDistrictMeta(districtName: string): DistrictGeoEntry {
  const trimmed = districtName.trim();
  const direct = SRI_LANKA_DISTRICT_REGISTRY[trimmed];
  if (direct) return direct;
  const matchedKey = Object.keys(SRI_LANKA_DISTRICT_REGISTRY).find(
    (key) => key.toLowerCase() === trimmed.toLowerCase()
  );
  if (matchedKey) return SRI_LANKA_DISTRICT_REGISTRY[matchedKey];
  return { code: "LK-00", name: trimmed || "National", province: "National", dmcDeskCode: "DMC-HQ-117" };
}

export function computeDistrictReadinessIndex(snapshot: DistrictOperationalSnapshot): number {
  const shelterOccupancy =
    snapshot.totalShelterCapacity <= 0 ? 0 : snapshot.occupiedShelterSpaces / snapshot.totalShelterCapacity;
  const shelterHeadroom = Math.max(0, Math.min(1, 1 - shelterOccupancy));
  const totalVolunteers = snapshot.availableVolunteers + snapshot.assignedVolunteers;
  const volunteerBuffer =
    totalVolunteers <= 0 ? 0 : Math.max(0, Math.min(1, snapshot.availableVolunteers / totalVolunteers));
  const stockScore = Math.max(0, Math.min(1, snapshot.resourceReserveRatio));
  const backlogPenalty = Math.min(0.45, snapshot.overdueSlaCount * 0.03 + snapshot.activeCriticalRequests * 0.015);
  const hydrologyPenaltyMap: Record<HydrologyAlertGrade, number> = {
    Normal: 0, AlertLevel: 0.04, MinorFlood: 0.1, MajorFlood: 0.18, CriticalOverflow: 0.25
  };
  const weighted =
    shelterHeadroom * 0.3 + volunteerBuffer * 0.25 + stockScore * 0.45 -
    backlogPenalty - hydrologyPenaltyMap[snapshot.hydrologyGrade];
  return Number(Math.max(0, Math.min(1, weighted)).toFixed(4));
}

export function evaluateSystemContinuityState(
  snapshots: DistrictOperationalSnapshot[],
  slaEvaluations: SlaBreachEvaluation[],
  aiGovernance: AiGovernanceTelemetry
): ContinuityOperationalState {
  const breachedCount = slaEvaluations.filter((item) => item.isBreached).length;
  const criticalHydrologyCount = snapshots.filter(
    (item) => item.hydrologyGrade === "MajorFlood" || item.hydrologyGrade === "CriticalOverflow"
  ).length;
  const highRiskCount = snapshots.filter((item) => item.compositeRiskIndex >= 0.75).length;

  if (aiGovernance.fallbackModeEngaged && (breachedCount >= 10 || criticalHydrologyCount >= 2)) {
    return "FailoverActive";
  }
  if (aiGovernance.fallbackModeEngaged || breachedCount >= 8 || criticalHydrologyCount >= 2) {
    return "Degraded";
  }
  if (breachedCount >= 3 || highRiskCount >= 2 || snapshots.some((item) => item.hydrologyGrade !== "Normal")) {
    return "Elevated";
  }
  return "Nominal";
}

function createInitialWorkspacePayload(): AdminContinuityWorkspacePayload {
  const nowIso = new Date().toISOString();
  const windowStartIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  return {
    systemState: "Elevated",
    generatedAtUtc: nowIso,
    totalActiveIncidents: 4,
    totalPendingRequests: 29,
    totalOverdueSlaRequests: 3,
    nationalShelterOccupancyRate: 0.742,
    nationalResourceReadinessRate: 0.815,
    activeFieldVolunteers: 64,
    pendingDonationReviews: 2,
    aiGovernance: {
      activeProviderName: "Gemini-Primary-Triage",
      fallbackProviderName: "Deterministic-Rule-Engine",
      totalRecommendationsEvaluated: 142,
      approvedWithoutChangesCount: 109,
      modifiedByCoordinatorCount: 21,
      rejectedCount: 12,
      averageConfidenceScore: 0.864,
      approvalRate: 0.915,
      fallbackModeEngaged: false,
      windowStartUtc: windowStartIso,
      windowEndUtc: nowIso
    },
    districtSummaries: [
      {
        districtCode: "LK-11", districtName: "Colombo", provinceName: "Western",
        activeCriticalRequests: 5, activeHighRequests: 8, overdueSlaCount: 2,
        totalShelterCapacity: 1200, occupiedShelterSpaces: 980,
        availableVolunteers: 18, assignedVolunteers: 26,
        resourceReserveRatio: 0.76, hydrologyGrade: "MinorFlood",
        compositeRiskIndex: 0.68, capturedAtUtc: nowIso
      },
      {
        districtCode: "LK-91", districtName: "Ratnapura", provinceName: "Sabaragamuwa",
        activeCriticalRequests: 4, activeHighRequests: 6, overdueSlaCount: 1,
        totalShelterCapacity: 900, occupiedShelterSpaces: 740,
        availableVolunteers: 11, assignedVolunteers: 19,
        resourceReserveRatio: 0.71, hydrologyGrade: "MajorFlood",
        compositeRiskIndex: 0.78, capturedAtUtc: nowIso
      },
      {
        districtCode: "LK-21", districtName: "Kandy", provinceName: "Central",
        activeCriticalRequests: 2, activeHighRequests: 4, overdueSlaCount: 0,
        totalShelterCapacity: 750, occupiedShelterSpaces: 410,
        availableVolunteers: 15, assignedVolunteers: 12,
        resourceReserveRatio: 0.88, hydrologyGrade: "AlertLevel",
        compositeRiskIndex: 0.42, capturedAtUtc: nowIso
      },
      {
        districtCode: "LK-31", districtName: "Galle", provinceName: "Southern",
        activeCriticalRequests: 0, activeHighRequests: 0, overdueSlaCount: 0,
        totalShelterCapacity: 650, occupiedShelterSpaces: 280,
        availableVolunteers: 14, assignedVolunteers: 7,
        resourceReserveRatio: 0.91, hydrologyGrade: "Normal",
        compositeRiskIndex: 0.24, capturedAtUtc: nowIso
      }
    ],
    urgentSlaEvaluations: [
      {
        requestId: "req-901", referenceCode: "REQ-CMB-2026-441", districtName: "Colombo",
        category: "Rescue", urgencyLevel: "Critical", elapsedMinutes: 46, remainingMinutes: -6,
        isWarningZone: false, isBreached: true, recommendedTier: "NationalEmergencyCenter",
        recommendedAgency: "DisasterManagementCenter",
        recommendedAction: "Immediate escalation to NationalEmergencyCenter and dispatch via DisasterManagementCenter"
      },
      {
        requestId: "req-902", referenceCode: "REQ-RTP-2026-318", districtName: "Ratnapura",
        category: "Medical", urgencyLevel: "Critical", elapsedMinutes: 22, remainingMinutes: 8,
        isWarningZone: true, isBreached: false, recommendedTier: "NationalEmergencyCenter",
        recommendedAgency: "SuwaSeriyaAmbulance",
        recommendedAction: "Pre-breach alert issued to NationalEmergencyCenter; verify active responder assignment"
      },
      {
        requestId: "req-903", referenceCode: "REQ-KND-2026-209", districtName: "Kandy",
        category: "Infrastructure", urgencyLevel: "High", elapsedMinutes: 105, remainingMinutes: 75,
        isWarningZone: true, isBreached: false, recommendedTier: "ProvincialCommand",
        recommendedAgency: "LandslideResearchOrganization",
        recommendedAction: "Pre-breach alert issued to ProvincialCommand; verify active responder assignment"
      }
    ],
    shelterRebalanceSuggestions: [
      {
        sourceShelterId: "shl-cmb-01", sourceShelterName: "Kolonnawa Maha Vidyalaya Center",
        targetShelterId: "shl-cmb-04", targetShelterName: "Rajagiriya Community Hall",
        districtName: "Colombo", recommendedTransferCount: 85, distanceKm: 6.4,
        estimatedTransferMinutes: 24, postTransferSourceOccupancyRate: 0.81, postTransferTargetOccupancyRate: 0.72
      },
      {
        sourceShelterId: "shl-rtp-02", sourceShelterName: "Mudduwa Primary Relief Camp",
        targetShelterId: "shl-rtp-05", targetShelterName: "New Town Auditorium Shelter",
        districtName: "Ratnapura", recommendedTransferCount: 60, distanceKm: 4.8,
        estimatedTransferMinutes: 19, postTransferSourceOccupancyRate: 0.79, postTransferTargetOccupancyRate: 0.68
      }
    ],
    resourceTransferSuggestions: [
      {
        sourceDepotId: "dep-knd-01", sourceDepotName: "Kandy Regional Warehouse",
        targetDepotId: "dep-rtp-01", targetDepotName: "Ratnapura District Depot",
        itemSku: "SKU-WASH-500", itemName: "Drinking Water Purification Kits",
        transferQuantity: 240, priorityScore: 92,
        justification: "MajorFlood hydrology grade in Ratnapura with reserve ratio at 71%."
      },
      {
        sourceDepotId: "dep-gle-01", sourceDepotName: "Galle Southern Supply Hub",
        targetDepotId: "dep-cmb-02", targetDepotName: "Colombo East Relief Store",
        itemSku: "SKU-MED-110", itemName: "Emergency Trauma & First Aid Packs",
        transferQuantity: 120, priorityScore: 86,
        justification: "High critical request volume in Colombo requires reserve replenishment."
      }
    ],
    volunteerRotationAlerts: [
      {
        volunteerId: "vol-101", volunteerCode: "VOL-CMB-101", fullName: "Kasun Bandara",
        districtName: "Colombo", activeHoursLast24H: 15, completedTasksLast7D: 19,
        readinessScore: 0.41, requiresRotation: true,
        rotationRecommendation: "Schedule mandatory 8-hour rest rotation in Colombo; assign standby relief volunteer"
      },
      {
        volunteerId: "vol-108", volunteerCode: "VOL-RTP-108", fullName: "Dinesh Kumara",
        districtName: "Ratnapura", activeHoursLast24H: 14, completedTasksLast7D: 16,
        readinessScore: 0.44, requiresRotation: true,
        rotationRecommendation: "Schedule mandatory 8-hour rest rotation in Ratnapura; assign standby relief volunteer"
      }
    ],
    flaggedDonations: [
      {
        donationId: "DON-2026-8841", campaignCode: "CMP-FLOOD-WEST", donorReference: "DNR-CORP-449",
        amountLkr: 750000, currency: "LKR", submissionsInWindow: 3, riskScore: 0.84,
        triggeredRules: ["HIGH_VALUE_THRESHOLD", "RAPID_VELOCITY_WINDOW"],
        recommendedDisposition: "Hold settlement and request coordinator KYC verification"
      },
      {
        donationId: "DON-2026-8859", campaignCode: "CMP-MED-SABARA", donorReference: "DNR-INTL-112",
        amountLkr: 320000, currency: "LKR", submissionsInWindow: 1, riskScore: 0.58,
        triggeredRules: ["HIGH_VALUE_THRESHOLD"],
        recommendedDisposition: "Secondary coordinator review prior to campaign disbursement"
      }
    ],
    volunteerRecommendations: [
      {
        recommendationId: "rec-701", caseId: "req-901", caseNumber: "REQ-CMB-2026-441",
        districtName: "Colombo", recommendedVolunteerId: "vol-205", volunteerCode: "VOL-CMB-205",
        volunteerName: "Tharindu Jayawardena", matchScore: 0.93, proximityScore: 0.91,
        skillAlignmentScore: 0.96, workloadBalanceScore: 0.9, estimatedTravelMinutes: 14,
        modelVersion: "relief-matcher-v2.4",
        rationaleSummary: "Flood rescue certified volunteer with 4x4 vehicle 3.2 km from incident coordinates.",
        matchedFactors: ["Same district (Colombo)", "SearchAndRescue certified", "Low current load (0/2)"],
        riskNotes: [], reviewOutcome: "Pending", reviewedByUserId: null, generatedAtUtc: nowIso
      },
      {
        recommendationId: "rec-702", caseId: "req-902", caseNumber: "REQ-RTP-2026-318",
        districtName: "Ratnapura", recommendedVolunteerId: "vol-209", volunteerCode: "VOL-RTP-209",
        volunteerName: "Ishara Madushani", matchScore: 0.89, proximityScore: 0.86,
        skillAlignmentScore: 0.94, workloadBalanceScore: 0.85, estimatedTravelMinutes: 18,
        modelVersion: "relief-matcher-v2.4",
        rationaleSummary: "Emergency medical responder stationed in Ratnapura town with BLS certification.",
        matchedFactors: ["Same district (Ratnapura)", "EmergencyMedical BLS", "High reliability (0.96)"],
        riskNotes: [], reviewOutcome: "Pending", reviewedByUserId: null, generatedAtUtc: nowIso
      }
    ],
    recentAgencyDispatches: [
      {
        routingId: "rte-501", agency: "DisasterManagementCenter", hotlineCode: "117",
        districtName: "Colombo", subjectLine: "[DMC-WP-CMB] SLA Escalation REQ-CMB-2026-441 (Rescue/Critical)",
        payloadDigest: "Req=req-901;District=Colombo;Elapsed=46m;Tier=NationalEmergencyCenter",
        priorityRank: 1, requiresAcknowledgment: true, dispatchedAtUtc: nowIso
      }
    ],
    recentAuditEntries: [
      {
        auditId: "aud-1001", sequenceCode: "AUD-20261128-000141", occurredAtUtc: nowIso,
        severity: "High", actorRole: "DistrictCoordinator", actorId: "coord-cmb-01",
        actionType: "SLA_ESCALATION_DISPATCHED", entityType: "ReliefRequest",
        entityId: "REQ-CMB-2026-441", districtName: "Colombo",
        summary: "Dispatched SLA escalation envelope to DisasterManagementCenter (117).",
        entryHash: "9F82C1D4E7B3A901"
      },
      {
        auditId: "aud-1002", sequenceCode: "AUD-20261128-000142", occurredAtUtc: nowIso,
        severity: "Notice", actorRole: "AiMatchingEngine", actorId: "relief-matcher-v2.4",
        actionType: "VOLUNTEER_RECOMMENDATIONS_GENERATED", entityType: "ReliefCase",
        entityId: "REQ-RTP-2026-318", districtName: "Ratnapura",
        summary: "Generated verified volunteer match recommendation VOL-RTP-209 (Score 89%).",
        entryHash: "4A71E09B2D5C8812"
      }
    ],
    systemNotifications: [
      {
        notificationId: "ntf-301", notificationCode: "NTF-20261128-00412", createdAtUtc: nowIso,
        severity: "Critical", channel: "CoordinatorAlertFeed", readState: "Unread",
        districtName: "Colombo", title: "SLA Breach: REQ-CMB-2026-441",
        message: "Critical rescue request in Colombo exceeded 40-minute SLA target.", requiresAction: true
      },
      {
        notificationId: "ntf-302", notificationCode: "NTF-20261128-00413", createdAtUtc: nowIso,
        severity: "High", channel: "CaseManagerInbox", readState: "Unread",
        districtName: "Ratnapura", title: "MajorFlood Hydrology Advisory",
        message: "Kalu Ganga basin gauge reached MajorFlood grade; verify shelter capacities.", requiresAction: true
      }
    ]
  };
}

interface WorkspaceReducerState {
  payload: AdminContinuityWorkspacePayload;
  activeTab: WorkspaceTabKey;
  selectedDistrict: string;
  searchQuery: string;
  receipts: DirectiveExecutionReceipt[];
  statusBanner: string | null;
}

type WorkspaceAction =
  | { type: "SET_TAB"; tab: WorkspaceTabKey }
  | { type: "SET_DISTRICT"; district: string }
  | { type: "SET_SEARCH"; query: string }
  | { type: "APPLY_DIRECTIVE"; directive: AdministrativeDirective; receipt: DirectiveExecutionReceipt }
  | { type: "REVIEW_RECOMMENDATION"; recommendationId: string; outcome: RecommendationReviewOutcome; reviewerId: string }
  | { type: "ACKNOWLEDGE_NOTIFICATION"; notificationId: string }
  | { type: "DISPATCH_DISTRICT_ESCALATION"; districtName: string; envelopes: AgencyRoutingEnvelope[] }
  | { type: "CLEAR_BANNER" };

function workspaceReducer(state: WorkspaceReducerState, action: WorkspaceAction): WorkspaceReducerState {
  switch (action.type) {
    case "SET_TAB":
      return { ...state, activeTab: action.tab };
    case "SET_DISTRICT":
      return { ...state, selectedDistrict: action.district };
    case "SET_SEARCH":
      return { ...state, searchQuery: action.query };
    case "CLEAR_BANNER":
      return { ...state, statusBanner: null };
    case "APPLY_DIRECTIVE": {
      const nowIso = new Date().toISOString();
      const newAudit: ContinuityAuditEntry = {
        auditId: `aud-${Date.now()}`,
        sequenceCode: `AUD-${nowIso.slice(0, 10).replace(/-/g, "")}-${Math.floor(100000 + Math.random() * 900000)}`,
        occurredAtUtc: nowIso, severity: "Notice", actorRole: "SystemAdministrator",
        actorId: action.directive.initiatedByCoordinatorId,
        actionType: action.directive.category.toUpperCase(), entityType: "Directive",
        entityId: action.directive.targetEntityCode, districtName: action.directive.districtName,
        summary: action.receipt.outcomeSummary,
        entryHash: Math.random().toString(16).substring(2, 18).toUpperCase()
      };
      const updatedDonations =
        action.directive.category === "DonationHoldRelease"
          ? state.payload.flaggedDonations.filter((item) => item.donationId !== action.directive.targetEntityCode)
          : state.payload.flaggedDonations;
      const updatedShelters =
        action.directive.category === "ShelterCapacityRebalance"
          ? state.payload.shelterRebalanceSuggestions.filter((item) => item.sourceShelterId !== action.directive.targetEntityCode)
          : state.payload.shelterRebalanceSuggestions;
      const updatedTransfers =
        action.directive.category === "StockRedistribution"
          ? state.payload.resourceTransferSuggestions.filter((item) => item.itemSku !== action.directive.targetEntityCode)
          : state.payload.resourceTransferSuggestions;
      const updatedRotations =
        action.directive.category === "VolunteerReassignment"
          ? state.payload.volunteerRotationAlerts.filter((item) => item.volunteerCode !== action.directive.targetEntityCode)
          : state.payload.volunteerRotationAlerts;

      return {
        ...state,
        receipts: [action.receipt, ...state.receipts].slice(0, 30),
        statusBanner: action.receipt.outcomeSummary,
        payload: {
          ...state.payload,
          generatedAtUtc: nowIso,
          pendingDonationReviews: updatedDonations.length,
          flaggedDonations: updatedDonations,
          shelterRebalanceSuggestions: updatedShelters,
          resourceTransferSuggestions: updatedTransfers,
          volunteerRotationAlerts: updatedRotations,
          recentAuditEntries: [newAudit, ...state.payload.recentAuditEntries].slice(0, 50)
        }
      };
    }
    case "REVIEW_RECOMMENDATION": {
      const nowIso = new Date().toISOString();
      const target = state.payload.volunteerRecommendations.find((item) => item.recommendationId === action.recommendationId);
      if (!target) return state;
      const updatedRecommendations = state.payload.volunteerRecommendations.map((item) =>
        item.recommendationId === action.recommendationId
          ? { ...item, reviewOutcome: action.outcome, reviewedByUserId: action.reviewerId }
          : item
      );
      const newAudit: ContinuityAuditEntry = {
        auditId: `aud-${Date.now()}`,
        sequenceCode: `AUD-${nowIso.slice(0, 10).replace(/-/g, "")}-${Math.floor(100000 + Math.random() * 900000)}`,
        occurredAtUtc: nowIso, severity: action.outcome === "Rejected" ? "Warning" : "Notice",
        actorRole: "CaseManager", actorId: action.reviewerId,
        actionType: `AI_MATCH_${action.outcome.toUpperCase()}`, entityType: "AiVolunteerRecommendation",
        entityId: target.caseNumber, districtName: target.districtName,
        summary: `Marked AI recommendation ${target.volunteerCode} for case ${target.caseNumber} as ${action.outcome}.`,
        entryHash: Math.random().toString(16).substring(2, 18).toUpperCase()
      };
      return {
        ...state,
        statusBanner: `Recommendation for ${target.caseNumber} (${target.volunteerName}) marked as ${action.outcome}.`,
        payload: {
          ...state.payload,
          generatedAtUtc: nowIso,
          volunteerRecommendations: updatedRecommendations,
          recentAuditEntries: [newAudit, ...state.payload.recentAuditEntries].slice(0, 50)
        }
      };
    }
    case "ACKNOWLEDGE_NOTIFICATION": {
      const nowIso = new Date().toISOString();
      const updatedNotifications = state.payload.systemNotifications.map((item) =>
        item.notificationId === action.notificationId
          ? { ...item, readState: "Acknowledged" as NotificationReadState }
          : item
      );
      return {
        ...state,
        statusBanner: "System notification acknowledged.",
        payload: { ...state.payload, generatedAtUtc: nowIso, systemNotifications: updatedNotifications }
      };
    }
    case "DISPATCH_DISTRICT_ESCALATION": {
      const nowIso = new Date().toISOString();
      const newAudit: ContinuityAuditEntry = {
        auditId: `aud-${Date.now()}`,
        sequenceCode: `AUD-${nowIso.slice(0, 10).replace(/-/g, "")}-${Math.floor(100000 + Math.random() * 900000)}`,
        occurredAtUtc: nowIso, severity: "High", actorRole: "DistrictCoordinator",
        actorId: "admin-console", actionType: "DISTRICT_AGENCY_DISPATCH",
        entityType: "District", entityId: action.districtName, districtName: action.districtName,
        summary: `Dispatched ${action.envelopes.length} inter-agency routing envelope(s) for ${action.districtName}.`,
        entryHash: Math.random().toString(16).substring(2, 18).toUpperCase()
      };
      return {
        ...state,
        statusBanner: `Dispatched ${action.envelopes.length} escalation envelope(s) for ${action.districtName}.`,
        payload: {
          ...state.payload,
          generatedAtUtc: nowIso,
          recentAgencyDispatches: [...action.envelopes, ...state.payload.recentAgencyDispatches].slice(0, 40),
          recentAuditEntries: [newAudit, ...state.payload.recentAuditEntries].slice(0, 50)
        }
      };
    }
    default:
      return state;
  }
}

export interface AdminContinuityProps {
  coordinatorId?: string;
  initialDistrict?: string;
  onDirectiveExecuted?: (directive: AdministrativeDirective, receipt: DirectiveExecutionReceipt) => void;
}

export const AdminContinuity: React.FC<AdminContinuityProps> = ({
  coordinatorId = "coord-national-01",
  initialDistrict = "All",
  onDirectiveExecuted
}) => {
  const [state, dispatch] = useReducer(workspaceReducer, undefined, () => ({
    payload: createInitialWorkspacePayload(),
    activeTab: "overview",
    selectedDistrict: initialDistrict,
    searchQuery: "",
    receipts: [],
    statusBanner: null
  }));

  const [directiveCategory, setDirectiveCategory] = useState<AdministrativeActionCategory>("SlaOverride");
  const [directiveTargetCode, setDirectiveTargetCode] = useState<string>("REQ-CMB-2026-441");
  const [directiveDistrict, setDirectiveDistrict] = useState<string>("Colombo");
  const [directiveParamValue, setDirectiveParamValue] = useState<string>("30");
  const [directiveNotes, setDirectiveNotes] = useState<string>(
    "Authorized continuity extension while field team is en route."
  );

  useEffect(() => {
    if (!state.statusBanner) return;
    const timer = window.setTimeout(() => dispatch({ type: "CLEAR_BANNER" }), 6000);
    return () => window.clearTimeout(timer);
  }, [state.statusBanner]);

  const computedSystemState = useMemo(
    () =>
      evaluateSystemContinuityState(
        state.payload.districtSummaries,
        state.payload.urgentSlaEvaluations,
        state.payload.aiGovernance
      ),
    [state.payload.districtSummaries, state.payload.urgentSlaEvaluations, state.payload.aiGovernance]
  );

  const availableDistrictOptions = useMemo(() => {
    const names = new Set<string>(["All"]);
    state.payload.districtSummaries.forEach((d) => names.add(d.districtName));
    Object.keys(SRI_LANKA_DISTRICT_REGISTRY).forEach((name) => names.add(name));
    return Array.from(names);
  }, [state.payload.districtSummaries]);

  const filteredDistricts = useMemo(
    () =>
      state.payload.districtSummaries.filter((item) => {
        const matchesDistrict =
          state.selectedDistrict === "All" ||
          item.districtName.toLowerCase() === state.selectedDistrict.toLowerCase();
        const matchesSearch =
          !state.searchQuery.trim() ||
          item.districtName.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
          item.provinceName.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
          item.districtCode.toLowerCase().includes(state.searchQuery.toLowerCase());
        return matchesDistrict && matchesSearch;
      }),
    [state.payload.districtSummaries, state.selectedDistrict, state.searchQuery]
  );

  const filteredSlas = useMemo(
    () =>
      state.payload.urgentSlaEvaluations.filter((item) => {
        const matchesDistrict =
          state.selectedDistrict === "All" ||
          item.districtName.toLowerCase() === state.selectedDistrict.toLowerCase();
        const matchesSearch =
          !state.searchQuery.trim() ||
          item.referenceCode.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
          item.category.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
          item.districtName.toLowerCase().includes(state.searchQuery.toLowerCase());
        return matchesDistrict && matchesSearch;
      }),
    [state.payload.urgentSlaEvaluations, state.selectedDistrict, state.searchQuery]
  );

  const filteredRecommendations = useMemo(
    () =>
      state.payload.volunteerRecommendations.filter((item) => {
        const matchesDistrict =
          state.selectedDistrict === "All" ||
          item.districtName.toLowerCase() === state.selectedDistrict.toLowerCase();
        const matchesSearch =
          !state.searchQuery.trim() ||
          item.caseNumber.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
          item.volunteerName.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
          item.volunteerCode.toLowerCase().includes(state.searchQuery.toLowerCase());
        return matchesDistrict && matchesSearch;
      }),
    [state.payload.volunteerRecommendations, state.selectedDistrict, state.searchQuery]
  );

  const filteredAuditEntries = useMemo(
    () =>
      state.payload.recentAuditEntries.filter((item) => {
        const matchesDistrict =
          state.selectedDistrict === "All" ||
          item.districtName.toLowerCase() === state.selectedDistrict.toLowerCase();
        const matchesSearch =
          !state.searchQuery.trim() ||
          item.actionType.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
          item.summary.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
          item.actorId.toLowerCase().includes(state.searchQuery.toLowerCase());
        return matchesDistrict && matchesSearch;
      }),
    [state.payload.recentAuditEntries, state.selectedDistrict, state.searchQuery]
  );

  const unreadNotificationCount = useMemo(
    () => state.payload.systemNotifications.filter((n) => n.readState === "Unread").length,
    [state.payload.systemNotifications]
  );

  const pendingRecommendationCount = useMemo(
    () => state.payload.volunteerRecommendations.filter((r) => r.reviewOutcome === "Pending").length,
    [state.payload.volunteerRecommendations]
  );

  const executeDirective = useCallback(
    (
      category: AdministrativeActionCategory,
      targetEntityCode: string,
      districtName: string,
      summary: string,
      parameters: Record<string, string>
    ) => {
      const nowIso = new Date().toISOString();
      const directiveId = `dir-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const directive: AdministrativeDirective = {
        directiveId, correlationId: `CORR-${Date.now()}`, category, targetEntityCode,
        districtName, initiatedByCoordinatorId: coordinatorId, summary, parameters, createdAtUtc: nowIso
      };
      const receipt: DirectiveExecutionReceipt = {
        directiveId, status: "Applied",
        outcomeSummary: `Applied ${category} on ${targetEntityCode} (${districtName}): ${summary}`,
        affectedRecords: [targetEntityCode], processedAtUtc: nowIso
      };
      dispatch({ type: "APPLY_DIRECTIVE", directive, receipt });
      if (onDirectiveExecuted) onDirectiveExecuted(directive, receipt);
    },
    [coordinatorId, onDirectiveExecuted]
  );

  const handleDispatchDistrictEscalation = useCallback(
    (districtName: string) => {
      const meta = resolveDistrictMeta(districtName);
      const nowIso = new Date().toISOString();
      const districtBreaches = state.payload.urgentSlaEvaluations.filter(
        (item) => item.districtName.toLowerCase() === districtName.toLowerCase()
      );
      const envelopes: AgencyRoutingEnvelope[] =
        districtBreaches.length > 0
          ? districtBreaches.map((breach) => ({
              routingId: `rte-${Date.now()}-${breach.requestId}`,
              agency: breach.recommendedAgency,
              hotlineCode: resolveAgencyHotline(breach.recommendedAgency),
              districtName: breach.districtName,
              subjectLine: `[${meta.dmcDeskCode}] SLA Escalation ${breach.referenceCode} (${breach.category}/${breach.urgencyLevel})`,
              payloadDigest: `Req=${breach.requestId};Elapsed=${breach.elapsedMinutes}m;Tier=${breach.recommendedTier}`,
              priorityRank: breach.isBreached ? 1 : 2,
              requiresAcknowledgment: breach.isBreached,
              dispatchedAtUtc: nowIso
            }))
          : [
              {
                routingId: `rte-${Date.now()}`, agency: "DisasterManagementCenter",
                hotlineCode: "117", districtName,
                subjectLine: `[${meta.dmcDeskCode}] Operational Readiness Sync - ${districtName}`,
                payloadDigest: `District=${meta.code};Coordinator=${coordinatorId}`,
                priorityRank: 2, requiresAcknowledgment: false, dispatchedAtUtc: nowIso
              }
            ];
      dispatch({ type: "DISPATCH_DISTRICT_ESCALATION", districtName, envelopes });
    },
    [coordinatorId, state.payload.urgentSlaEvaluations]
  );

  const handleCustomDirectiveSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!directiveTargetCode.trim()) return;
    executeDirective(
      directiveCategory, directiveTargetCode.trim(), directiveDistrict,
      directiveNotes.trim() || `Executed ${directiveCategory}`,
      { value: directiveParamValue.trim() || "1", coordinatorId }
    );
  };

  const stateBadgeStyle = (opState: ContinuityOperationalState): string => {
    switch (opState) {
      case "Nominal": return "bg-emerald-100 text-emerald-800 border-emerald-300";
      case "Elevated": return "bg-amber-100 text-amber-800 border-amber-300";
      case "Degraded": return "bg-orange-100 text-orange-800 border-orange-300";
      case "FailoverActive": return "bg-red-100 text-red-800 border-red-300";
      default: return "bg-slate-100 text-slate-800 border-slate-300";
    }
  };

  const hydrologyBadgeStyle = (grade: HydrologyAlertGrade): string => {
    switch (grade) {
      case "CriticalOverflow":
      case "MajorFlood": return "bg-red-100 text-red-800";
      case "MinorFlood": return "bg-orange-100 text-orange-800";
      case "AlertLevel": return "bg-amber-100 text-amber-800";
      default: return "bg-emerald-100 text-emerald-800";
    }
  };

  return (
    <section className="mx-auto max-w-7xl space-y-6 p-6 text-slate-900">
      <header className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Administrative Continuity &amp; Operations Command
            </h1>
            <span className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${stateBadgeStyle(computedSystemState)}`}>
              State: {computedSystemState}
            </span>
          </div>
          <p className="text-sm text-slate-600">
            District readiness, SLA breach escalation, shelter &amp; supply rebalancing, AI volunteer
            match governance, and compliance audit oversight.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by district"
            value={state.selectedDistrict}
            onChange={(e) => dispatch({ type: "SET_DISTRICT", district: e.target.value })}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
          >
            {availableDistrictOptions.map((district) => (
              <option key={district} value={district}>
                {district === "All" ? "All Districts (25)" : district}
              </option>
            ))}
          </select>

          <input
            type="search"
            value={state.searchQuery}
            onChange={(e) => dispatch({ type: "SET_SEARCH", query: e.target.value })}
            placeholder="Search case, code, volunteer..."
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </header>

      {state.statusBanner && (
        <div role="status" className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          <span>{state.statusBanner}</span>
          <button type="button" onClick={() => dispatch({ type: "CLEAR_BANNER" })} className="ml-4 text-xs font-semibold text-blue-700 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Active Incidents</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{state.payload.totalActiveIncidents}</p>
          <p className="mt-1 text-xs text-slate-600">{state.payload.totalPendingRequests} pending field requests</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Overdue SLAs</p>
          <p className="mt-1 text-2xl font-bold text-red-700">{state.payload.totalOverdueSlaRequests}</p>
          <p className="mt-1 text-xs text-slate-600">{state.payload.urgentSlaEvaluations.length} in active escalation queue</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Shelter Occupancy</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{(state.payload.nationalShelterOccupancyRate * 100).toFixed(1)}%</p>
          <p className="mt-1 text-xs text-slate-600">Resource readiness {(state.payload.nationalResourceReadinessRate * 100).toFixed(1)}%</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Field Volunteers</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{state.payload.activeFieldVolunteers}</p>
          <p className="mt-1 text-xs text-slate-600">{pendingRecommendationCount} AI match reviews pending</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">AI Governance</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{(state.payload.aiGovernance.approvalRate * 100).toFixed(1)}%</p>
          <p className="mt-1 text-xs text-slate-600">Provider: {state.payload.aiGovernance.activeProviderName}</p>
        </div>
      </div>

      <nav className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            ["overview", "District Readiness"],
            ["sla", `SLA Escalations (${filteredSlas.length})`],
            ["logistics", "Shelters & Stock"],
            ["volunteers", `AI Volunteer Review (${pendingRecommendationCount})`],
            ["donations", `Donation Compliance (${state.payload.flaggedDonations.length})`],
            ["audit", `Audit Trail (${filteredAuditEntries.length})`],
            ["notifications", `Notifications (${unreadNotificationCount})`]
          ] as Array<[WorkspaceTabKey, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => dispatch({ type: "SET_TAB", tab: key })}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              state.activeTab === key ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {state.activeTab === "overview" && (
        <div className="space-y-6">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-900">District Operational Continuity Matrix</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">District</th>
                    <th className="px-4 py-3">Hydrology</th>
                    <th className="px-4 py-3">Critical / High</th>
                    <th className="px-4 py-3">Overdue SLA</th>
                    <th className="px-4 py-3">Shelter Load</th>
                    <th className="px-4 py-3">Volunteers</th>
                    <th className="px-4 py-3">Readiness</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredDistricts.map((district) => {
                    const readiness = computeDistrictReadinessIndex(district);
                    const occupancyPct =
                      district.totalShelterCapacity > 0
                        ? Math.round((district.occupiedShelterSpaces / district.totalShelterCapacity) * 100)
                        : 0;
                    return (
                      <tr key={district.districtCode} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {district.districtName}{" "}
                          <span className="text-xs text-slate-500">({district.districtCode})</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${hydrologyBadgeStyle(district.hydrologyGrade)}`}>
                            {district.hydrologyGrade}
                          </span>
                        </td>
                        <td className="px-4 py-3">{district.activeCriticalRequests} / {district.activeHighRequests}</td>
                        <td className="px-4 py-3 font-semibold text-red-700">{district.overdueSlaCount}</td>
                        <td className="px-4 py-3">{district.occupiedShelterSpaces}/{district.totalShelterCapacity} ({occupancyPct}%)</td>
                        <td className="px-4 py-3">{district.availableVolunteers} avail / {district.assignedVolunteers} active</td>
                        <td className="px-4 py-3 font-medium">{(readiness * 100).toFixed(0)}%</td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleDispatchDistrictEscalation(district.districtName)}
                            className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                          >
                            Dispatch DMC Sync
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <form onSubmit={handleCustomDirectiveSubmit} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-semibold text-slate-900">Issue Administrative Continuity Directive</h3>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-slate-600">Directive Category</label>
                <select
                  value={directiveCategory}
                  onChange={(e) => setDirectiveCategory(e.target.value as AdministrativeActionCategory)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="SlaOverride">SLA Window Override</option>
                  <option value="ShelterCapacityRebalance">Shelter Rebalance</option>
                  <option value="StockRedistribution">Stock Redistribution</option>
                  <option value="VolunteerReassignment">Volunteer Reassignment</option>
                  <option value="DonationHoldRelease">Donation Hold Release</option>
                  <option value="AlertBroadcastApproval">Alert Broadcast Approval</option>
                  <option value="AiPolicyThresholdAdjustment">AI Policy Threshold</option>
                  <option value="AgencyDispatchRouting">Agency Dispatch Routing</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Target Entity Code</label>
                <input
                  type="text"
                  value={directiveTargetCode}
                  onChange={(e) => setDirectiveTargetCode(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">District</label>
                <select
                  value={directiveDistrict}
                  onChange={(e) => setDirectiveDistrict(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {Object.keys(SRI_LANKA_DISTRICT_REGISTRY).map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Parameter Value</label>
                <input
                  type="text"
                  value={directiveParamValue}
                  onChange={(e) => setDirectiveParamValue(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                type="text"
                value={directiveNotes}
                onChange={(e) => setDirectiveNotes(e.target.value)}
                placeholder="Operational justification..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button type="submit" className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800">
                Execute Directive
              </button>
            </div>
          </form>
        </div>
      )}

      {state.activeTab === "sla" && (
        <div className="space-y-4">
          {filteredSlas.map((sla) => (
            <div key={sla.requestId} className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-900">{sla.referenceCode}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{sla.districtName}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${sla.isBreached ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>
                    {sla.isBreached ? `Breached (${Math.abs(sla.remainingMinutes)}m overdue)` : `Warning (${sla.remainingMinutes}m left)`}
                  </span>
                </div>
                <p className="text-sm text-slate-700">{sla.recommendedAction}</p>
                <p className="text-xs text-slate-500">
                  Target Agency: {sla.recommendedAgency} (Hotline {resolveAgencyHotline(sla.recommendedAgency)}) | Tier: {sla.recommendedTier}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => executeDirective("SlaOverride", sla.referenceCode, sla.districtName, "Extended SLA window by 30 minutes under active dispatch.", { ExtensionMinutes: "30" })}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Extend +30m
                </button>
                <button
                  type="button"
                  onClick={() => handleDispatchDistrictEscalation(sla.districtName)}
                  className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Escalate to {sla.recommendedAgency}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {state.activeTab === "logistics" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Shelter Capacity Rebalance Proposals</h2>
            {state.payload.shelterRebalanceSuggestions.length === 0 ? (
              <p className="text-sm text-slate-500">No pending shelter transfers.</p>
            ) : (
              state.payload.shelterRebalanceSuggestions.map((shelter) => (
                <div key={shelter.sourceShelterId} className="space-y-2 rounded-lg border border-slate-200 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">{shelter.districtName}</span>
                    <span className="text-xs text-slate-500">{shelter.distanceKm} km (~{shelter.estimatedTransferMinutes} min)</span>
                  </div>
                  <p className="text-sm text-slate-700">
                    Move <strong>{shelter.recommendedTransferCount}</strong> occupants from {shelter.sourceShelterName} to {shelter.targetShelterName}.
                  </p>
                  <button
                    type="button"
                    onClick={() => executeDirective("ShelterCapacityRebalance", shelter.sourceShelterId, shelter.districtName, `Transfer ${shelter.recommendedTransferCount} occupants to ${shelter.targetShelterName}.`, { TransferCount: String(shelter.recommendedTransferCount), TargetShelterCode: shelter.targetShelterId })}
                    className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Approve Rebalance
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Inter-Depot Stock Continuity Transfers</h2>
            {state.payload.resourceTransferSuggestions.length === 0 ? (
              <p className="text-sm text-slate-500">No pending stock transfers.</p>
            ) : (
              state.payload.resourceTransferSuggestions.map((transfer) => (
                <div key={transfer.itemSku} className="space-y-2 rounded-lg border border-slate-200 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">{transfer.itemName} ({transfer.itemSku})</span>
                    <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">Priority {transfer.priorityScore}</span>
                  </div>
                  <p className="text-sm text-slate-700">
                    Dispatch <strong>{transfer.transferQuantity}</strong> units: {transfer.sourceDepotName} &rarr; {transfer.targetDepotName}
                  </p>
                  <p className="text-xs text-slate-500">{transfer.justification}</p>
                  <button
                    type="button"
                    onClick={() => executeDirective("StockRedistribution", transfer.itemSku, "National", `Transfer ${transfer.transferQuantity} units of ${transfer.itemName}.`, { Quantity: String(transfer.transferQuantity), DestinationDepotCode: transfer.targetDepotId })}
                    className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Authorize Convoy
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {state.activeTab === "volunteers" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <h2 className="text-lg font-semibold text-slate-900">AI Volunteer Matching Recommendations</h2>
            {filteredRecommendations.map((rec) => (
              <div key={rec.recommendationId} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-sm font-bold text-slate-900">
                      {rec.caseNumber} &rarr; {rec.volunteerName} ({rec.volunteerCode})
                    </span>
                    <p className="text-xs text-slate-500">
                      {rec.districtName} | Match {(rec.matchScore * 100).toFixed(0)}% | ETA {rec.estimatedTravelMinutes} min | Model {rec.modelVersion}
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800">{rec.reviewOutcome}</span>
                </div>
                <p className="text-sm text-slate-700">{rec.rationaleSummary}</p>
                <div className="flex flex-wrap gap-2">
                  {rec.matchedFactors.map((factor) => (
                    <span key={factor} className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs text-emerald-800">{factor}</span>
                  ))}
                </div>
                {rec.reviewOutcome === "Pending" && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => dispatch({ type: "REVIEW_RECOMMENDATION", recommendationId: rec.recommendationId, outcome: "ApprovedAsSuggested", reviewerId: coordinatorId })}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Approve &amp; Assign Volunteer
                    </button>
                    <button
                      type="button"
                      onClick={() => dispatch({ type: "REVIEW_RECOMMENDATION", recommendationId: rec.recommendationId, outcome: "Rejected", reviewerId: coordinatorId })}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Reject Match
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">Duty Fatigue Rotation Alerts</h2>
            {state.payload.volunteerRotationAlerts.map((alert) => (
              <div key={alert.volunteerId} className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-slate-900">{alert.fullName} ({alert.volunteerCode})</p>
                <p className="text-xs text-slate-700">
                  {alert.districtName} | {alert.activeHoursLast24H}h active in last 24h | Readiness {(alert.readinessScore * 100).toFixed(0)}%
                </p>
                <p className="text-xs text-amber-900">{alert.rotationRecommendation}</p>
                <button
                  type="button"
                  onClick={() => executeDirective("VolunteerReassignment", alert.volunteerCode, alert.districtName, "Scheduled mandatory rest rotation and assigned standby relief volunteer.", { TargetTaskCode: "REST-ROTATION" })}
                  className="rounded-md bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                >
                  Apply Rest Rotation
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {state.activeTab === "donations" && (
        <div className="space-y-4">
          {state.payload.flaggedDonations.map((donation) => (
            <div key={donation.donationId} className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900">{donation.donationId}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700">{donation.campaignCode}</span>
                  <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">Risk {(donation.riskScore * 100).toFixed(0)}%</span>
                </div>
                <p className="text-sm text-slate-800">
                  Amount: <strong>{donation.amountLkr.toLocaleString()} {donation.currency}</strong> | Donor Ref: {donation.donorReference}
                </p>
                <p className="text-xs text-slate-600">{donation.recommendedDisposition}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => executeDirective("DonationHoldRelease", donation.donationId, "National", "Verified donor KYC and released campaign disbursement hold.", { Decision: "Approved" })}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Approve Release
                </button>
                <button
                  type="button"
                  onClick={() => executeDirective("DonationHoldRelease", donation.donationId, "National", "Retained compliance hold pending documentation.", { Decision: "HoldRetained" })}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Retain Hold
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {state.activeTab === "audit" && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-lg font-semibold text-slate-900">Tamper-Evident Operational Audit Trail</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Sequence</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">District</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Summary</th>
                  <th className="px-4 py-3">Digest</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredAuditEntries.map((entry) => (
                  <tr key={entry.auditId} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">{entry.sequenceCode}</td>
                    <td className="px-4 py-3 text-xs font-semibold">{entry.severity}</td>
                    <td className="px-4 py-3 text-xs">{entry.actorRole} ({entry.actorId})</td>
                    <td className="px-4 py-3 text-xs">{entry.districtName}</td>
                    <td className="px-4 py-3 font-mono text-xs">{entry.actionType}</td>
                    <td className="px-4 py-3 text-xs text-slate-700">{entry.summary}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{entry.entryHash}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {state.activeTab === "notifications" && (
        <div className="space-y-3">
          {state.payload.systemNotifications.map((notif) => (
            <div key={notif.notificationId} className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">{notif.severity}</span>
                  <span className="text-sm font-bold text-slate-900">{notif.title}</span>
                  <span className="text-xs text-slate-500">[{notif.districtName} &bull; {notif.readState}]</span>
                </div>
                <p className="text-sm text-slate-700">{notif.message}</p>
              </div>
              {notif.readState === "Unread" && (
                <button
                  type="button"
                  onClick={() => dispatch({ type: "ACKNOWLEDGE_NOTIFICATION", notificationId: notif.notificationId })}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Acknowledge
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default AdminContinuity;
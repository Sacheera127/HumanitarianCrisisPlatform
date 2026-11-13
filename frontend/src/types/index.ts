export type Role = "admin" | "responder" | "citizen";

export interface User {
  id: number;
  fullName: string;
  email: string;
  phoneNumber?: string;
  role: Role;
  organization?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Crisis {
  id: number;
  title: string;
  description: string;
  crisisType: string;
  severity: "Low" | "Medium" | "High" | "Critical";
  status: "Active" | "UnderControl" | "Resolved";
  locationName: string;
  latitude: number;
  longitude: number;
  startDate: string;
  endDate?: string;
  createdAt: string;
}

export interface AssistanceRequest {
  id: number;
  title: string;
  description: string;
  urgencyLevel: number;
  category?: string;
  status?: "Pending" | "Assigned" | "InProgress" | "Fulfilled" | "Cancelled";
  requesterName?: string;
  requesterPhone?: string;
  peopleCount?: number;
  address?: string;
  latitude?: number;
  longitude?: number;
  crisisId?: number;
  assignedResponderId?: number;
  createdAt: string;
  updatedAt?: string;
}

export type CreateAssistanceRequest = Pick<AssistanceRequest, "title" | "description" | "urgencyLevel"> &
  Partial<Pick<AssistanceRequest, "category" | "requesterName" | "requesterPhone" | "peopleCount" | "address" | "latitude" | "longitude" | "crisisId">>;

export interface Shelter {
  id: number;
  name: string;
  address: string;
  district: string;
  latitude: number;
  longitude: number;
  capacity: number;
  currentOccupancy: number;
  contactPerson: string;
  contactPhone: string;
  status: "Open" | "Full" | "Closed";
  crisisId?: number;
  createdAt: string;
  supplies?: Supply[];
}

export interface Supply {
  id: number;
  itemName: string;
  category: string;
  quantity: number;
  unit: string;
  shelterId?: number;
  lastUpdated: string;
}

export interface AidDispatch {
  id: number;
  assistanceRequestId: number;
  supplyId: number;
  quantity: number;
  dispatchedAt: string;
  dispatchedByUserId?: number;
  status: "Dispatched" | "Delivered" | "Cancelled";
  notes?: string;
}

export interface EmergencyAlert {
  id: number;
  title: string;
  message: string;
  severity: "Info" | "Warning" | "Severe" | "Extreme";
  targetArea: string;
  issuedAt: string;
  expiresAt?: string;
  isActive: boolean;
  crisisId?: number;
}

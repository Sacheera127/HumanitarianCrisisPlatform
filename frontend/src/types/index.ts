export interface AssistanceRequest {
  id: number;
  title: string;
  description: string;
  urgencyLevel: number;
  createdAt: string;
}

export type CreateAssistanceRequest = Pick<AssistanceRequest, "title" | "description" | "urgencyLevel">;

export type Role = "admin" | "responder" | "citizen";

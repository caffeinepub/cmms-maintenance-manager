export type Role = "admin" | "technician" | "production";

export interface User {
  id: string;
  username: string;
  password: string;
  name: string;
  role: Role;
}

export interface Machine {
  id: string;
  name: string;
  isCritical: boolean;
  createdAt: number;
}

export type PMFrequency =
  | "daily"
  | "weekly"
  | "monthly"
  | "quarterly"
  | "yearly";
export type PMStatus = "pending" | "accepted" | "completed";

export interface PMSchedule {
  id: string;
  machineId: string;
  frequency: PMFrequency;
  assignedTechnicianId: string;
  dueDate: number;
  status: PMStatus;
  acceptedAt?: number;
  completedAt?: number;
  notes?: string;
}

export type BreakdownStatus = "open" | "attending" | "closed";

export interface BreakdownReport {
  id: string;
  machineId: string;
  reportedByUserId: string;
  intimationTime: number;
  attendingTime?: number;
  finishTime?: number;
  problem?: string;
  correctiveAction?: string;
  status: BreakdownStatus;
  attendedByUserId?: string;
  description: string;
}

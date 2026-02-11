export type ActivityState = "idea" | "active" | "completed" | "archived";

export type ObjectiveStatus = "open" | "completed" | "archived";

export type TouchpointSource = "manual" | "mva" | "agent";

export interface Activity {
  id: string;
  userId: string;
  name: string;
  category?: string;
  state: ActivityState;
  lastTouchedAt?: string;
  gentleIntervalDays?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Objective {
  id: string;
  activityId: string;
  userId: string;
  label: string;
  status: ObjectiveStatus;
  createdAt: string;
  completedAt?: string;
  archivedAt?: string;
}

export interface Touchpoint {
  id: string;
  activityId: string;
  userId: string;
  timestamp: string;
  note?: string;
  source: TouchpointSource;
}

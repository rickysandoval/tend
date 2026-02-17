export type ActivityState = "idea" | "active" | "completed" | "archived";

export type ObjectiveStatus = "open" | "completed" | "archived";

export type TouchpointSource = "manual" | "mva" | "agent" | "fitbit" | "objective";

export interface Activity {
  id: string;
  userId: string;
  name: string;
  /** @deprecated Use lifeAreaId instead. Kept for backward compatibility during transition. */
  category?: string;
  /** References a LifeArea entity. Null/undefined means uncategorized ("Other"). */
  lifeAreaId?: string;
  state: ActivityState;
  lastTouchedAt?: string;
  gentleIntervalDays?: number;
  createdAt: string;
  updatedAt: string;
}

export interface LifeArea {
  id: string;
  userId: string;
  name: string;
  /** Palette key for consistent color rendering. */
  color?: string;
  /** Optional sort order for manual reordering. */
  sortOrder?: number;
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
  /** External system identifier for deduplication (e.g., Fitbit workout log ID). Immutable post-creation. */
  externalId?: string;
  /** Set when touchpoint was auto-created by marking an objective complete. Cleared when objective is deleted. */
  objectiveId?: string;
}

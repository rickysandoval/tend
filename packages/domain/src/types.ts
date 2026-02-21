export type ThreadState = "idea" | "active" | "completed" | "archived";

export type ObjectiveStatus = "open" | "completed" | "archived";

export type TouchpointSource = "manual" | "mva" | "agent" | "fitbit" | "objective";

export interface Thread {
  id: string;
  userId: string;
  name: string;
  /** References a LifeArea entity. Null/undefined means uncategorized ("Other"). */
  lifeAreaId?: string;
  state: ThreadState;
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
  threadId: string;
  userId: string;
  label: string;
  status: ObjectiveStatus;
  /** Optional user-defined target (e.g. "by end of month"). */
  target?: string;
  /** Manual reorder within a thread; lower = higher in list. */
  sortOrder?: number;
  createdAt: string;
  completedAt?: string;
  archivedAt?: string;
}

export interface Touchpoint {
  id: string;
  threadId: string;
  userId: string;
  timestamp: string;
  note?: string;
  source: TouchpointSource;
  /** External system identifier for deduplication (e.g., Fitbit workout log ID). Immutable post-creation. */
  externalId?: string;
  /** Set when touchpoint was auto-created by marking an objective complete. Cleared when objective is deleted. */
  objectiveId?: string;
}

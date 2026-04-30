/**
 * API response envelope types — mirrors the OpenAPI contract schemas.
 * Entity types are imported from @tldr/domain.
 */
import type {
  Thread,
  LifeArea,
  Objective,
  Touchpoint,
  ThreadState,
  ObjectiveStatus,
  TouchpointSource,
} from "@tldr/domain";

// Re-export domain types for convenience
export type {
  Thread,
  LifeArea,
  Objective,
  Touchpoint,
  ThreadState,
  ObjectiveStatus,
  TouchpointSource,
};

// --- Pagination ---

export interface PageMeta {
  limit: number;
  offset: number;
  total: number;
}

// --- Response envelopes ---

export interface ThreadListResponse {
  data: Thread[];
  meta: PageMeta;
}

export interface ThreadResponse {
  data: Thread;
}

export interface ObjectiveListResponse {
  data: Objective[];
  meta: PageMeta;
}

export interface ObjectiveResponse {
  data: Objective;
}

export interface TouchpointListResponse {
  data: Touchpoint[];
  meta: PageMeta;
}

export interface TouchpointResponse {
  data: Touchpoint;
}

// --- Request payloads ---

export interface CreateThreadRequest {
  name: string;
  lifeAreaId?: string;
  state: ThreadState;
  gentleIntervalDays?: number;
}

export interface UpdateThreadRequest {
  name?: string;
  lifeAreaId?: string | null;
  gentleIntervalDays?: number;
}

// --- Life Area types ---

export interface LifeAreaListResponse {
  data: LifeArea[];
  meta: PageMeta;
}

export interface LifeAreaResponse {
  data: LifeArea;
}

export interface CreateLifeAreaRequest {
  name: string;
  color?: string;
}

export interface UpdateLifeAreaRequest {
  name?: string;
  color?: string;
}

export interface TransitionThreadRequest {
  toState: ThreadState;
}

export interface MergeThreadsRequest {
  sourceThreadIds: string[];
}

export interface CreateObjectiveRequest {
  threadId: string;
  label: string;
  status?: ObjectiveStatus;
  target?: string;
  sortOrder?: number;
}

export interface UpdateObjectiveRequest {
  label?: string;
  status?: ObjectiveStatus;
  target?: string;
  sortOrder?: number;
}

export interface CreateTouchpointRequest {
  threadId: string;
  timestamp: string;
  note?: string;
  source: TouchpointSource;
}

export interface UpdateTouchpointRequest {
  timestamp?: string;
  note?: string;
}

// --- Error envelope ---

export interface ErrorBody {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ErrorResponse {
  error: ErrorBody;
}

// --- Calendar types ---

export interface CalendarEvent {
  id: string;
  summary: string;
  start: string;
  end: string;
  allDay: boolean;
}

export interface CalendarEventsResponse {
  data: CalendarEvent[];
  connected: boolean;
}

export interface CalendarStatusResponse {
  connected: boolean;
  connectedAt?: string;
}

export interface CalendarConsentUrlResponse {
  url: string;
}

// --- Query params ---

export interface ListThreadsParams {
  state?: ThreadState;
  lifeAreaId?: string;
  limit?: number;
  offset?: number;
}

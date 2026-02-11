/**
 * API response envelope types — mirrors the OpenAPI contract schemas.
 * Entity types are imported from @tldr/domain.
 */
import type {
  Activity,
  Objective,
  Touchpoint,
  ActivityState,
  ObjectiveStatus,
  TouchpointSource,
} from "@tldr/domain";

// Re-export domain types for convenience
export type {
  Activity,
  Objective,
  Touchpoint,
  ActivityState,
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

export interface ActivityListResponse {
  data: Activity[];
  meta: PageMeta;
}

export interface ActivityResponse {
  data: Activity;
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

export interface CreateActivityRequest {
  name: string;
  category?: string;
  state: ActivityState;
  gentleIntervalDays?: number;
}

export interface UpdateActivityRequest {
  name?: string;
  category?: string;
  gentleIntervalDays?: number;
}

export interface TransitionActivityRequest {
  toState: ActivityState;
}

export interface CreateObjectiveRequest {
  activityId: string;
  label: string;
  status?: ObjectiveStatus;
}

export interface UpdateObjectiveRequest {
  label?: string;
  status?: ObjectiveStatus;
}

export interface CreateTouchpointRequest {
  activityId: string;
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

export interface ListActivitiesParams {
  state?: ActivityState;
  limit?: number;
  offset?: number;
}

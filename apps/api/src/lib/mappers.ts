import type { Thread, Objective, Touchpoint, LifeArea } from "@tldr/domain";

// ────────────────────────────────────────────
// DB row types (snake_case, from Supabase)
// ────────────────────────────────────────────

export interface ThreadRow {
  id: string;
  user_id: string;
  name: string;
  category: string | null;
  life_area_id: string | null;
  state: string;
  last_touched_at: string | null;
  gentle_interval_days: number | null;
  created_at: string;
  updated_at: string;
}

export interface LifeAreaRow {
  id: string;
  user_id: string;
  name: string;
  color: string | null;
  sort_order: number | null;
  created_at: string;
  updated_at: string;
}

export interface ObjectiveRow {
  id: string;
  thread_id: string;
  user_id: string;
  label: string;
  status: string;
  target: string | null;
  sort_order: number | null;
  created_at: string;
  completed_at: string | null;
  archived_at: string | null;
}

export interface TouchpointRow {
  id: string;
  thread_id: string;
  user_id: string;
  timestamp: string;
  note: string | null;
  source: string;
  external_id: string | null;
  objective_id: string | null;
}

// ────────────────────────────────────────────
// Row → API mappers
// ────────────────────────────────────────────

export function mapThread(row: ThreadRow): Thread {
  const result: Thread = {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    state: row.state as Thread["state"],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (row.life_area_id != null) result.lifeAreaId = row.life_area_id;
  if (row.last_touched_at != null) result.lastTouchedAt = row.last_touched_at;
  if (row.gentle_interval_days != null) result.gentleIntervalDays = row.gentle_interval_days;
  return result;
}

export function mapLifeArea(row: LifeAreaRow): LifeArea {
  const result: LifeArea = {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (row.color != null) result.color = row.color;
  if (row.sort_order != null) result.sortOrder = row.sort_order;
  return result;
}

export function mapObjective(row: ObjectiveRow): Objective {
  const result: Objective = {
    id: row.id,
    threadId: row.thread_id,
    userId: row.user_id,
    label: row.label,
    status: row.status as Objective["status"],
    createdAt: row.created_at,
  };
  if (row.target != null && row.target !== "") result.target = row.target;
  if (row.sort_order != null) result.sortOrder = row.sort_order;
  if (row.completed_at != null) result.completedAt = row.completed_at;
  if (row.archived_at != null) result.archivedAt = row.archived_at;
  return result;
}

export function mapTouchpoint(row: TouchpointRow): Touchpoint {
  const result: Touchpoint = {
    id: row.id,
    threadId: row.thread_id,
    userId: row.user_id,
    timestamp: new Date(row.timestamp).toISOString(),
    source: row.source as Touchpoint["source"],
  };
  if (row.note != null) result.note = row.note;
  if (row.external_id != null) result.externalId = row.external_id;
  if (row.objective_id != null) result.objectiveId = row.objective_id;
  return result;
}

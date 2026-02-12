import type { ActivityState, ObjectiveStatus } from "./types.js";

const ACTIVITY_TRANSITIONS: Readonly<Record<ActivityState, ReadonlySet<ActivityState>>> = {
  idea: new Set<ActivityState>(["active", "archived"]),
  active: new Set<ActivityState>(["idea", "completed", "archived"]),
  completed: new Set<ActivityState>(["active", "archived"]),
  archived: new Set<ActivityState>(["idea", "active"])
};

const OBJECTIVE_TRANSITIONS: Readonly<Record<ObjectiveStatus, ReadonlySet<ObjectiveStatus>>> = {
  open: new Set<ObjectiveStatus>(["completed", "archived"]),
  completed: new Set<ObjectiveStatus>(["open", "archived"]),
  archived: new Set<ObjectiveStatus>(["open"])
};

export class DomainTransitionError extends Error {
  readonly code = "INVALID_TRANSITION";

  constructor(message: string) {
    super(message);
    this.name = "DomainTransitionError";
  }
}

export function canTransitionActivityState(from: ActivityState, to: ActivityState): boolean {
  if (from === to) {
    return false;
  }

  const allowed = ACTIVITY_TRANSITIONS[from];
  return allowed !== undefined && allowed.has(to);
}

export function assertValidActivityTransition(from: ActivityState, to: ActivityState): void {
  if (!canTransitionActivityState(from, to)) {
    throw new DomainTransitionError(`Invalid activity transition: ${from} -> ${to}`);
  }
}

export function canTransitionObjectiveStatus(from: ObjectiveStatus, to: ObjectiveStatus): boolean {
  if (from === to) {
    return false;
  }

  const allowed = OBJECTIVE_TRANSITIONS[from];
  return allowed !== undefined && allowed.has(to);
}

export function assertValidObjectiveTransition(from: ObjectiveStatus, to: ObjectiveStatus): void {
  if (!canTransitionObjectiveStatus(from, to)) {
    throw new DomainTransitionError(`Invalid objective transition: ${from} -> ${to}`);
  }
}

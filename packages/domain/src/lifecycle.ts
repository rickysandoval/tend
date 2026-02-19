import type { ThreadState, ObjectiveStatus } from "./types.js";

const THREAD_TRANSITIONS: Readonly<Record<ThreadState, ReadonlySet<ThreadState>>> = {
  idea: new Set<ThreadState>(["active", "archived"]),
  active: new Set<ThreadState>(["idea", "completed", "archived"]),
  completed: new Set<ThreadState>(["active", "archived"]),
  archived: new Set<ThreadState>(["idea", "active"])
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

export function canTransitionThreadState(from: ThreadState, to: ThreadState): boolean {
  if (from === to) {
    return false;
  }

  const allowed = THREAD_TRANSITIONS[from];
  return allowed !== undefined && allowed.has(to);
}

export function assertValidThreadTransition(from: ThreadState, to: ThreadState): void {
  if (!canTransitionThreadState(from, to)) {
    throw new DomainTransitionError(`Invalid thread transition: ${from} -> ${to}`);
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

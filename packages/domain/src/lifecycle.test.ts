import { describe, expect, it } from "vitest";
import {
  DomainTransitionError,
  assertValidActivityTransition,
  assertValidObjectiveTransition,
  canTransitionActivityState,
  canTransitionObjectiveStatus
} from "./lifecycle.js";

describe("activity lifecycle transitions", () => {
  it("allows expected happy-path transitions", () => {
    expect(canTransitionActivityState("idea", "active")).toBe(true);
    expect(canTransitionActivityState("active", "completed")).toBe(true);
    expect(canTransitionActivityState("completed", "archived")).toBe(true);
    expect(canTransitionActivityState("archived", "active")).toBe(true);
  });

  it("rejects invalid transitions", () => {
    expect(canTransitionActivityState("idea", "completed")).toBe(false);
    expect(canTransitionActivityState("completed", "idea")).toBe(false);
    expect(canTransitionActivityState("active", "active")).toBe(false);
  });

  it("throws on invalid transition assertion", () => {
    expect(() => assertValidActivityTransition("idea", "completed")).toThrow(DomainTransitionError);
  });
});

describe("objective status transitions", () => {
  it("allows valid objective transitions", () => {
    expect(canTransitionObjectiveStatus("open", "completed")).toBe(true);
    expect(canTransitionObjectiveStatus("completed", "archived")).toBe(true);
    expect(canTransitionObjectiveStatus("archived", "open")).toBe(true);
  });

  it("rejects invalid objective transitions", () => {
    expect(canTransitionObjectiveStatus("open", "open")).toBe(false);
    expect(canTransitionObjectiveStatus("archived", "completed")).toBe(false);
  });

  it("throws on invalid objective transition assertion", () => {
    expect(() => assertValidObjectiveTransition("archived", "completed")).toThrow(DomainTransitionError);
  });
});

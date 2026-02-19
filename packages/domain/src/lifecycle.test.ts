import { describe, expect, it } from "vitest";
import {
  DomainTransitionError,
  assertValidThreadTransition,
  assertValidObjectiveTransition,
  canTransitionThreadState,
  canTransitionObjectiveStatus
} from "./lifecycle.js";

describe("thread lifecycle transitions", () => {
  it("allows expected happy-path transitions", () => {
    expect(canTransitionThreadState("idea", "active")).toBe(true);
    expect(canTransitionThreadState("active", "completed")).toBe(true);
    expect(canTransitionThreadState("completed", "archived")).toBe(true);
    expect(canTransitionThreadState("archived", "active")).toBe(true);
  });

  it("rejects invalid transitions", () => {
    expect(canTransitionThreadState("idea", "completed")).toBe(false);
    expect(canTransitionThreadState("completed", "idea")).toBe(false);
    expect(canTransitionThreadState("active", "active")).toBe(false);
  });

  it("throws on invalid transition assertion", () => {
    expect(() => assertValidThreadTransition("idea", "completed")).toThrow(DomainTransitionError);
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

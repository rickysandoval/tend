import { describe, expect, it } from "vitest";
import {
  formatFitbitWorkoutNote,
  getFitbitDisplayActivityName,
  FITBIT_ACTIVITY_TYPE_RUN,
} from "./fitbit.js";

describe("getFitbitDisplayActivityName", () => {
  it('returns "Run" when activityName is "Structured Workout" and activityTypeId is Run', () => {
    expect(
      getFitbitDisplayActivityName("Structured Workout", FITBIT_ACTIVITY_TYPE_RUN)
    ).toBe("Run");
  });

  it("returns original name when activityTypeId is Run but name is not Structured Workout", () => {
    expect(getFitbitDisplayActivityName("Run", FITBIT_ACTIVITY_TYPE_RUN)).toBe(
      "Run"
    );
    expect(getFitbitDisplayActivityName("Jog", FITBIT_ACTIVITY_TYPE_RUN)).toBe(
      "Jog"
    );
  });

  it("returns original name when activityName is Structured Workout but type is not Run", () => {
    expect(getFitbitDisplayActivityName("Structured Workout", 123)).toBe(
      "Structured Workout"
    );
    expect(
      getFitbitDisplayActivityName("Structured Workout", undefined)
    ).toBe("Structured Workout");
  });

  it("is case-insensitive for Structured Workout", () => {
    expect(
      getFitbitDisplayActivityName("STRUCTURED WORKOUT", FITBIT_ACTIVITY_TYPE_RUN)
    ).toBe("Run");
  });
});

describe("formatFitbitWorkoutNote", () => {
  it("formats short durations in minutes", () => {
    expect(formatFitbitWorkoutNote(35, "Run")).toBe("35 min Run");
  });

  it("formats zero minutes", () => {
    expect(formatFitbitWorkoutNote(0, "Yoga")).toBe("0 min Yoga");
  });

  it("formats exactly 60 minutes as 1h", () => {
    expect(formatFitbitWorkoutNote(60, "Bike Ride")).toBe("1h Bike Ride");
  });

  it("formats 90 minutes as 1h 30 min", () => {
    expect(formatFitbitWorkoutNote(90, "Hike")).toBe("1h 30 min Hike");
  });

  it("formats 75 minutes as 1h 15 min", () => {
    expect(formatFitbitWorkoutNote(75, "Swim")).toBe("1h 15 min Swim");
  });

  it("formats 120 minutes as 2h", () => {
    expect(formatFitbitWorkoutNote(120, "Bike Ride")).toBe("2h Bike Ride");
  });

  it("formats 20 minutes", () => {
    expect(formatFitbitWorkoutNote(20, "Yoga")).toBe("20 min Yoga");
  });
});

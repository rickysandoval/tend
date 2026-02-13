import { describe, expect, it } from "vitest";
import { formatFitbitWorkoutNote } from "./fitbit.js";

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

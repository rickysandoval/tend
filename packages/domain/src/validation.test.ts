import { describe, it, expect } from "vitest";
import {
  LIMITS,
  validateActivityName,
  validateCategory,
  validateObjectiveLabel,
  validateTouchpointNote,
  validateLifeAreaName,
  validateLifeAreaColor,
  validateFeedbackMessage,
  validateFeedbackScreenContext,
} from "./validation.js";

describe("validation", () => {
  describe("validateActivityName", () => {
    it("accepts non-empty trimmed name within limit", () => {
      expect(validateActivityName("  Run  ")).toEqual({ ok: true, value: "Run" });
      expect(validateActivityName("a".repeat(LIMITS.activityName.max))).toEqual({
        ok: true,
        value: "a".repeat(LIMITS.activityName.max),
      });
    });
    it("rejects empty or whitespace-only", () => {
      expect(validateActivityName("")).toEqual({ ok: false, error: "name must not be empty after trimming." });
      expect(validateActivityName("   ")).toEqual({ ok: false, error: "name must not be empty after trimming." });
    });
    it("rejects over max length", () => {
      const result = validateActivityName("a".repeat(LIMITS.activityName.max + 1));
      expect(result.ok).toBe(false);
      expect((result as { error: string }).error).toContain("500");
    });
  });

  describe("validateCategory", () => {
    it("accepts undefined or empty", () => {
      expect(validateCategory(undefined)).toEqual({ ok: true, value: "" });
      expect(validateCategory("")).toEqual({ ok: true, value: "" });
    });
    it("accepts within max and trims", () => {
      expect(validateCategory("  Health  ")).toEqual({ ok: true, value: "Health" });
    });
    it("rejects over max", () => {
      const result = validateCategory("a".repeat(LIMITS.category.max + 1));
      expect(result.ok).toBe(false);
    });
  });

  describe("validateObjectiveLabel", () => {
    it("accepts non-empty within limit", () => {
      expect(validateObjectiveLabel("  Ship MVP  ")).toEqual({ ok: true, value: "Ship MVP" });
    });
    it("rejects empty after trim", () => {
      expect(validateObjectiveLabel("   ")).toEqual({ ok: false, error: "label must not be empty after trimming." });
    });
    it("rejects over max", () => {
      const result = validateObjectiveLabel("a".repeat(LIMITS.objectiveLabel.max + 1));
      expect(result.ok).toBe(false);
    });
  });

  describe("validateTouchpointNote", () => {
    it("accepts undefined or empty", () => {
      expect(validateTouchpointNote(undefined)).toEqual({ ok: true, value: "" });
      expect(validateTouchpointNote("")).toEqual({ ok: true, value: "" });
    });
    it("accepts within max and trims", () => {
      expect(validateTouchpointNote("  Did 5k  ")).toEqual({ ok: true, value: "Did 5k" });
    });
    it("rejects over max", () => {
      const result = validateTouchpointNote("a".repeat(LIMITS.touchpointNote.max + 1));
      expect(result.ok).toBe(false);
    });
  });

  describe("validateLifeAreaName", () => {
    it("accepts non-empty within limit", () => {
      expect(validateLifeAreaName("  Fitness  ")).toEqual({ ok: true, value: "Fitness" });
    });
    it("rejects empty after trim", () => {
      expect(validateLifeAreaName("")).toEqual({ ok: false, error: "name must not be empty after trimming." });
    });
  });

  describe("validateLifeAreaColor", () => {
    it("accepts undefined or within max", () => {
      expect(validateLifeAreaColor(undefined)).toEqual({ ok: true, value: "" });
      expect(validateLifeAreaColor("sage")).toEqual({ ok: true, value: "sage" });
    });
  });

  describe("validateFeedbackMessage", () => {
    it("accepts non-empty within limit", () => {
      expect(validateFeedbackMessage("  Bug on shelf  ")).toEqual({ ok: true, value: "Bug on shelf" });
    });
    it("rejects empty after trim", () => {
      expect(validateFeedbackMessage("   ")).toEqual({ ok: false, error: "message must not be empty after trimming." });
    });
  });

  describe("validateFeedbackScreenContext", () => {
    it("accepts undefined or within max", () => {
      expect(validateFeedbackScreenContext(undefined)).toEqual({ ok: true, value: "" });
    });
  });
});

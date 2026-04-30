import { describe, it, expect } from "vitest";
import {
  LIMITS,
  validateThreadName,
  validateObjectiveLabel,
  validateObjectiveTarget,
  validateTouchpointNote,
  validateLifeAreaName,
  validateLifeAreaColor,
  validateFeedbackMessage,
  validateFeedbackScreenContext,
  validateThreadMerge,
} from "./validation.js";

describe("validation", () => {
  describe("validateThreadName", () => {
    it("accepts non-empty trimmed name within limit", () => {
      expect(validateThreadName("  Run  ")).toEqual({ ok: true, value: "Run" });
      expect(validateThreadName("a".repeat(LIMITS.threadName.max))).toEqual({
        ok: true,
        value: "a".repeat(LIMITS.threadName.max),
      });
    });
    it("rejects empty or whitespace-only", () => {
      expect(validateThreadName("")).toEqual({ ok: false, error: "name must not be empty after trimming." });
      expect(validateThreadName("   ")).toEqual({ ok: false, error: "name must not be empty after trimming." });
    });
    it("rejects over max length", () => {
      const result = validateThreadName("a".repeat(LIMITS.threadName.max + 1));
      expect(result.ok).toBe(false);
      expect((result as { error: string }).error).toContain("500");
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

  describe("validateObjectiveTarget", () => {
    it("accepts undefined or empty", () => {
      expect(validateObjectiveTarget(undefined)).toEqual({ ok: true, value: "" });
      expect(validateObjectiveTarget("")).toEqual({ ok: true, value: "" });
    });
    it("accepts within max and trims", () => {
      expect(validateObjectiveTarget("  by end of month  ")).toEqual({ ok: true, value: "by end of month" });
    });
    it("rejects over max", () => {
      const result = validateObjectiveTarget("a".repeat(LIMITS.objectiveTarget.max + 1));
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
    it("accepts undefined or empty", () => {
      expect(validateLifeAreaColor(undefined)).toEqual({ ok: true, value: "" });
      expect(validateLifeAreaColor("")).toEqual({ ok: true, value: "" });
    });
    it("accepts valid palette names (case-sensitive)", () => {
      expect(validateLifeAreaColor("terra")).toEqual({ ok: true, value: "terra" });
      expect(validateLifeAreaColor("sage")).toEqual({ ok: true, value: "sage" });
      expect(validateLifeAreaColor("slate")).toEqual({ ok: true, value: "slate" });
    });
    it("accepts valid hex (#RRGGBB and #RGB)", () => {
      expect(validateLifeAreaColor("#FF0000")).toEqual({ ok: true, value: "#FF0000" });
      expect(validateLifeAreaColor("#abc")).toEqual({ ok: true, value: "#abc" });
      expect(validateLifeAreaColor("#AbCdEf")).toEqual({ ok: true, value: "#AbCdEf" });
    });
    it("rejects invalid color format", () => {
      expect(validateLifeAreaColor("unknown")).toEqual({ ok: false, error: expect.stringContaining("palette name") });
      expect(validateLifeAreaColor("Terra")).toEqual({ ok: false, error: expect.stringContaining("palette name") });
      expect(validateLifeAreaColor("#gggggg")).toEqual({ ok: false, error: expect.stringContaining("palette name") });
      expect(validateLifeAreaColor("#12")).toEqual({ ok: false, error: expect.stringContaining("palette name") });
      expect(validateLifeAreaColor("FF0000")).toEqual({ ok: false, error: expect.stringContaining("palette name") });
    });
    it("rejects over max length", () => {
      const result = validateLifeAreaColor("a".repeat(LIMITS.lifeAreaColor.max + 1));
      expect(result.ok).toBe(false);
      expect((result as { error: string }).error).toContain("50");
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

  describe("validateThreadMerge", () => {
    it("accepts valid non-empty, non-duplicate sources not equal to target", () => {
      expect(validateThreadMerge("thr_1", ["thr_2", "thr_3"])).toEqual({ ok: true, value: "thr_1" });
      expect(validateThreadMerge("thr_1", ["thr_2"])).toEqual({ ok: true, value: "thr_1" });
    });
    it("rejects empty sourceIds", () => {
      expect(validateThreadMerge("thr_1", [])).toEqual({ ok: false, error: "sourceThreadIds must not be empty." });
    });
    it("rejects sourceId equal to targetId", () => {
      expect(validateThreadMerge("thr_1", ["thr_1", "thr_2"])).toEqual({
        ok: false,
        error: "sourceThreadIds must not include the target thread ID.",
      });
    });
    it("rejects duplicate sourceIds", () => {
      expect(validateThreadMerge("thr_1", ["thr_2", "thr_2"])).toEqual({
        ok: false,
        error: "sourceThreadIds must not contain duplicate IDs.",
      });
    });
  });
});

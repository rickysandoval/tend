/**
 * User input validation: length limits and trim for unbounded/junk data.
 * Single source of truth for API and contract (OpenAPI maxLength/minLength).
 */

export const LIMITS = {
  threadName: { min: 1, max: 500 },
  objectiveLabel: { min: 1, max: 500 },
  objectiveTarget: { max: 500 },
  touchpointNote: { max: 2000 },
  lifeAreaName: { min: 1, max: 200 },
  lifeAreaColor: { max: 50 },
  feedbackMessage: { min: 1, max: 5000 },
  feedbackScreenContext: { max: 500 },
  feedbackAppVersion: { max: 50 },
  feedbackPlatform: { max: 20 },
} as const;

/** Life area palette names in assignment order (first unused is chosen on create). Must match mobile LifeAreaColors. */
export const LIFE_AREA_PALETTE_NAMES = [
  "terra",
  "amber",
  "sage",
  "rose",
  "ocean",
  "lavender",
  "teal",
  "plum",
  "forest",
  "slate",
] as const;

const HEX_FULL = /^#[0-9A-Fa-f]{6}$/;
const HEX_SHORT = /^#[0-9A-Fa-f]{3}$/;

function isHex(value: string): boolean {
  return HEX_FULL.test(value) || HEX_SHORT.test(value);
}

export type ValidationOk = { ok: true; value: string };
export type ValidationErr = { ok: false; error: string };
export type ValidationResult = ValidationOk | ValidationErr;

function trim(s: string): string {
  return s.trim();
}

function resultOk(value: string): ValidationOk {
  return { ok: true, value };
}

function resultErr(error: string): ValidationErr {
  return { ok: false, error };
}

/** Required non-empty string (e.g. thread name). Trimmed; must have length in [min, max]. */
export function validateThreadName(raw: string): ValidationResult {
  const value = trim(raw);
  if (value.length < LIMITS.threadName.min) {
    return resultErr("name must not be empty after trimming.");
  }
  if (value.length > LIMITS.threadName.max) {
    return resultErr(`name must be at most ${LIMITS.threadName.max} characters.`);
  }
  return resultOk(value);
}

/** Required non-empty objective label. */
export function validateObjectiveLabel(raw: string): ValidationResult {
  const value = trim(raw);
  if (value.length < LIMITS.objectiveLabel.min) {
    return resultErr("label must not be empty after trimming.");
  }
  if (value.length > LIMITS.objectiveLabel.max) {
    return resultErr(`label must be at most ${LIMITS.objectiveLabel.max} characters.`);
  }
  return resultOk(value);
}

/** Optional objective target (free text). Trimmed; max length only; empty string treated as omit. */
export function validateObjectiveTarget(raw: string | undefined): ValidationResult {
  if (raw === undefined || raw === null) return resultOk("");
  const value = trim(raw);
  if (value.length > LIMITS.objectiveTarget.max) {
    return resultErr(`target must be at most ${LIMITS.objectiveTarget.max} characters.`);
  }
  return resultOk(value);
}

/** Optional touchpoint note. Trimmed; max length only. */
export function validateTouchpointNote(raw: string | undefined): ValidationResult {
  if (raw === undefined || raw === null) return resultOk("");
  const value = trim(raw);
  if (value.length > LIMITS.touchpointNote.max) {
    return resultErr(`note must be at most ${LIMITS.touchpointNote.max} characters.`);
  }
  return resultOk(value);
}

/** Required life area name. */
export function validateLifeAreaName(raw: string): ValidationResult {
  const value = trim(raw);
  if (value.length < LIMITS.lifeAreaName.min) {
    return resultErr("name must not be empty after trimming.");
  }
  if (value.length > LIMITS.lifeAreaName.max) {
    return resultErr(`name must be at most ${LIMITS.lifeAreaName.max} characters.`);
  }
  return resultOk(value);
}

/** Optional life area color: palette name (one of LIFE_AREA_PALETTE_NAMES) or hex (#RRGGBB or #RGB). */
export function validateLifeAreaColor(raw: string | undefined): ValidationResult {
  if (raw === undefined || raw === null) return resultOk("");
  const value = trim(raw);
  if (value.length === 0) return resultOk("");
  if (value.length > LIMITS.lifeAreaColor.max) {
    return resultErr(`color must be at most ${LIMITS.lifeAreaColor.max} characters.`);
  }
  if (isHex(value)) return resultOk(value);
  const paletteSet = new Set(LIFE_AREA_PALETTE_NAMES);
  if (paletteSet.has(value as (typeof LIFE_AREA_PALETTE_NAMES)[number])) return resultOk(value);
  return resultErr(
    "color must be a palette name (terra, amber, sage, rose, ocean, lavender, teal, plum, forest, slate) or a hex string (#RRGGBB or #RGB)."
  );
}

/**
 * Validate thread merge inputs.
 * Returns ok when sourceThreadIds is non-empty, has no duplicates, and no entry equals targetId.
 */
export function validateThreadMerge(
  targetId: string,
  sourceIds: string[]
): ValidationResult {
  if (sourceIds.length === 0) {
    return resultErr("sourceThreadIds must not be empty.");
  }
  if (sourceIds.includes(targetId)) {
    return resultErr("sourceThreadIds must not include the target thread ID.");
  }
  if (new Set(sourceIds).size !== sourceIds.length) {
    return resultErr("sourceThreadIds must not contain duplicate IDs.");
  }
  return resultOk(targetId);
}

/** Required feedback message. */
export function validateFeedbackMessage(raw: string): ValidationResult {
  const value = trim(raw);
  if (value.length < LIMITS.feedbackMessage.min) {
    return resultErr("message must not be empty after trimming.");
  }
  if (value.length > LIMITS.feedbackMessage.max) {
    return resultErr(`message must be at most ${LIMITS.feedbackMessage.max} characters.`);
  }
  return resultOk(value);
}

/** Optional feedback metadata. */
export function validateFeedbackScreenContext(raw: string | undefined): ValidationResult {
  if (raw === undefined || raw === null) return resultOk("");
  const value = trim(raw);
  if (value.length > LIMITS.feedbackScreenContext.max) {
    return resultErr(`screenContext must be at most ${LIMITS.feedbackScreenContext.max} characters.`);
  }
  return resultOk(value);
}

export function validateFeedbackAppVersion(raw: string | undefined): ValidationResult {
  if (raw === undefined || raw === null) return resultOk("");
  const value = trim(raw);
  if (value.length > LIMITS.feedbackAppVersion.max) {
    return resultErr(`appVersion must be at most ${LIMITS.feedbackAppVersion.max} characters.`);
  }
  return resultOk(value);
}

export function validateFeedbackPlatform(raw: string | undefined): ValidationResult {
  if (raw === undefined || raw === null) return resultOk("");
  const value = trim(raw);
  if (value.length > LIMITS.feedbackPlatform.max) {
    return resultErr(`platform must be at most ${LIMITS.feedbackPlatform.max} characters.`);
  }
  return resultOk(value);
}

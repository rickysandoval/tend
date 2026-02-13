import { describe, expect, it } from "vitest";
import { createFitbitOAuthState, verifyFitbitOAuthState } from "./fitbit.js";

describe("fitbit oauth state", () => {
  it("creates a verifiable state for the same user", () => {
    const userId = "11111111-1111-1111-1111-111111111111";
    const redirectUri = "tend://fitbit-callback";
    const state = createFitbitOAuthState(userId, redirectUri);
    expect(verifyFitbitOAuthState(userId, state, redirectUri)).toBe(true);
  });

  it("rejects state for a different user", () => {
    const redirectUri = "tend://fitbit-callback";
    const state = createFitbitOAuthState("11111111-1111-1111-1111-111111111111", redirectUri);
    expect(
      verifyFitbitOAuthState("22222222-2222-2222-2222-222222222222", state, redirectUri)
    ).toBe(false);
  });

  it("rejects state for the wrong redirect uri", () => {
    const userId = "11111111-1111-1111-1111-111111111111";
    const state = createFitbitOAuthState(userId, "tend://fitbit-callback");
    expect(verifyFitbitOAuthState(userId, state, "http://localhost:8081/fitbit-callback")).toBe(false);
  });

  it("rejects malformed state", () => {
    expect(verifyFitbitOAuthState("user", "not-a-valid-state", "tend://fitbit-callback")).toBe(false);
  });
});

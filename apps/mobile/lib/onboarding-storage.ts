/**
 * Persist "onboarding completed or skipped" so the app does not redirect
 * back to onboarding when the user lands on Overview with zero threads
 * (e.g. after completing onboarding or skipping, or while data is still loading).
 */

import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const STORAGE_KEY = "tldr:onboardingCompleted";

export async function getOnboardingCompleted(): Promise<boolean> {
  try {
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      return localStorage.getItem(STORAGE_KEY) === "true";
    }
    return (await SecureStore.getItemAsync(STORAGE_KEY)) === "true";
  } catch {
    return false;
  }
}

export async function setOnboardingCompleted(): Promise<void> {
  try {
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_KEY, "true");
      return;
    }
    await SecureStore.setItemAsync(STORAGE_KEY, "true");
  } catch {
    // Ignore persistence errors
  }
}

export async function clearOnboardingCompleted(): Promise<void> {
  try {
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      localStorage.removeItem(STORAGE_KEY);
      return;
    }
    await SecureStore.deleteItemAsync(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

// --- First-run tour (Phase 24) ---

const FIRST_RUN_TOUR_DISMISSED_KEY = "tldr:firstRunTourDismissed";
const FIRST_RUN_THREAD_HINT_DISMISSED_KEY = "tldr:firstRunThreadHintDismissed";
const FIRST_TOUCH_RECORDED_KEY = "tldr:firstTouchRecorded";

async function getFirstRunKey(key: string): Promise<boolean> {
  try {
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      return localStorage.getItem(key) === "true";
    }
    return (await SecureStore.getItemAsync(key)) === "true";
  } catch {
    return false;
  }
}

async function setFirstRunKey(key: string, value: boolean): Promise<void> {
  try {
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      if (value) localStorage.setItem(key, "true");
      else localStorage.removeItem(key);
      return;
    }
    if (value) await SecureStore.setItemAsync(key, "true");
    else await SecureStore.deleteItemAsync(key);
  } catch {
    // Ignore
  }
}

export async function getFirstRunTourDismissed(): Promise<boolean> {
  return getFirstRunKey(FIRST_RUN_TOUR_DISMISSED_KEY);
}

export async function setFirstRunTourDismissed(): Promise<void> {
  return setFirstRunKey(FIRST_RUN_TOUR_DISMISSED_KEY, true);
}

export async function getFirstRunThreadHintDismissed(): Promise<boolean> {
  return getFirstRunKey(FIRST_RUN_THREAD_HINT_DISMISSED_KEY);
}

export async function setFirstRunThreadHintDismissed(): Promise<void> {
  return setFirstRunKey(FIRST_RUN_THREAD_HINT_DISMISSED_KEY, true);
}

export async function getFirstTouchRecorded(): Promise<boolean> {
  return getFirstRunKey(FIRST_TOUCH_RECORDED_KEY);
}

export async function setFirstTouchRecorded(): Promise<void> {
  return setFirstRunKey(FIRST_TOUCH_RECORDED_KEY, true);
}

/** Clear first-run tour state so testers see the nudge/hint again (e.g. after Reset for onboarding test). */
export async function clearFirstRunTourState(): Promise<void> {
  try {
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      localStorage.removeItem(FIRST_RUN_TOUR_DISMISSED_KEY);
      localStorage.removeItem(FIRST_RUN_THREAD_HINT_DISMISSED_KEY);
      localStorage.removeItem(FIRST_TOUCH_RECORDED_KEY);
      return;
    }
    await SecureStore.deleteItemAsync(FIRST_RUN_TOUR_DISMISSED_KEY);
    await SecureStore.deleteItemAsync(FIRST_RUN_THREAD_HINT_DISMISSED_KEY);
    await SecureStore.deleteItemAsync(FIRST_TOUCH_RECORDED_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Persist objectives screen filter (excluded thread IDs) across app restarts.
 * Same pattern as chart filter: excluded list stored; included = not in list.
 * Web: localStorage. Native (Android/iOS): AsyncStorage (SecureStore on Android
 * was unreliable for this use case and is not needed for non-sensitive prefs).
 */

import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "tldr:objectivesFilterExcluded";

function parseStored(raw: string | null): string[] {
  if (raw == null) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) && parsed.every((x) => typeof x === "string")
      ? parsed
      : [];
  } catch {
    return [];
  }
}

export async function getObjectivesFilterExcluded(): Promise<string[]> {
  try {
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      return parseStored(localStorage.getItem(STORAGE_KEY));
    }
    const value = await AsyncStorage.getItem(STORAGE_KEY);
    return parseStored(value);
  } catch {
    return [];
  }
}

export async function setObjectivesFilterExcluded(threadIds: string[]): Promise<void> {
  try {
    const value = JSON.stringify(threadIds);
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_KEY, value);
      return;
    }
    await AsyncStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Ignore persistence errors
  }
}

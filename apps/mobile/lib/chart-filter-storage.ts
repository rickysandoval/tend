/**
 * Persist life area chart filter (excluded IDs) across app restarts.
 * Uses expo-secure-store on native, localStorage on web.
 */

import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const STORAGE_KEY = "tldr:chartFilterExcluded";

export async function getChartFilterExcluded(): Promise<string[]> {
  try {
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw == null) return [];
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) && parsed.every((x) => typeof x === "string")
        ? parsed
        : [];
    }
    const value = await SecureStore.getItemAsync(STORAGE_KEY);
    if (value == null) return [];
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) && parsed.every((x) => typeof x === "string")
      ? parsed
      : [];
  } catch {
    return [];
  }
}

export async function setChartFilterExcluded(keys: string[]): Promise<void> {
  try {
    const value = JSON.stringify(keys);
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_KEY, value);
      return;
    }
    await SecureStore.setItemAsync(STORAGE_KEY, value);
  } catch {
    // Ignore persistence errors
  }
}

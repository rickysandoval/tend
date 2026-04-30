/**
 * Persist the user's activity baseline reset date across app restarts.
 * Non-sensitive preference; uses AsyncStorage on native, localStorage on web.
 *
 * The reset date is an ISO date string (YYYY-MM-DD). When set, all "time since
 * last touch" calculations treat touches before this date as non-existent, so
 * threads not touched after the reset date surface as needing attention.
 */

import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "tldr:resetDate";

export async function getResetDate(): Promise<string | null> {
  try {
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      return localStorage.getItem(STORAGE_KEY);
    }
    return await AsyncStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export async function setResetDate(date: string): Promise<void> {
  try {
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_KEY, date);
      return;
    }
    await AsyncStorage.setItem(STORAGE_KEY, date);
  } catch {
    // Ignore persistence errors
  }
}

export async function clearResetDate(): Promise<void> {
  try {
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      localStorage.removeItem(STORAGE_KEY);
      return;
    }
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

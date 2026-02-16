/**
 * Supabase client for the Tend mobile app.
 *
 * - Uses expo-secure-store for session persistence (native)
 *   with chunking to handle the 2048-byte iOS Keychain limit.
 * - Falls back to localStorage for web.
 * - Uses PKCE flow for secure OAuth (prevents redirect interception).
 * - Configured via app.config.js extra block.
 */

import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";
import { Platform } from "react-native";

import { resolveLocalhostUrl } from "./dev-host";

// --- Config from app.config.js extra block ---

const extra = Constants.expoConfig?.extra as
  | Record<string, string>
  | undefined;

const SUPABASE_URL =
  resolveLocalhostUrl(extra?.supabaseUrl || "http://127.0.0.1:54321");

// In dev mode without env vars, provide a placeholder so createClient doesn't
// throw. The Supabase client is unused in dev (useDevAuth handles auth).
const SUPABASE_ANON_KEY =
  extra?.supabaseAnonKey || (__DEV__ ? "dev-placeholder-key" : "");

// --- Chunked SecureStore adapter ---
// expo-secure-store has a 2048-byte per-value limit on iOS Keychain.
// Supabase session JSON (two JWTs + metadata) can exceed this.
// This adapter splits large values into 2048-byte chunks transparently.

const CHUNK_SIZE = 2048;

async function secureStoreGet(key: string): Promise<string | null> {
  // Try single-value read first (most common case)
  const value = await SecureStore.getItemAsync(key);
  if (value !== null) return value;

  // Check for chunked storage
  const chunks: string[] = [];
  let i = 0;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const chunk = await SecureStore.getItemAsync(`${key}_chunk_${i}`);
    if (chunk === null) break;
    chunks.push(chunk);
    i++;
  }
  return chunks.length > 0 ? chunks.join("") : null;
}

async function secureStoreSet(key: string, value: string): Promise<void> {
  if (value.length <= CHUNK_SIZE) {
    await SecureStore.setItemAsync(key, value);
    // Clean up any old chunks from a previous larger value
    await secureStoreRemoveChunks(key);
  } else {
    // Remove any previous single-key value
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      // Ignore — key may not exist
    }
    // Write chunks
    const chunks = value.match(new RegExp(`.{1,${CHUNK_SIZE}}`, "g")) || [];
    for (let i = 0; i < chunks.length; i++) {
      await SecureStore.setItemAsync(`${key}_chunk_${i}`, chunks[i]);
    }
    // Clean up any extra chunks from a previous even-larger value
    let j = chunks.length;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const old = await SecureStore.getItemAsync(`${key}_chunk_${j}`);
      if (old === null) break;
      await SecureStore.deleteItemAsync(`${key}_chunk_${j}`);
      j++;
    }
  }
}

async function secureStoreRemove(key: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // Ignore
  }
  await secureStoreRemoveChunks(key);
}

async function secureStoreRemoveChunks(key: string): Promise<void> {
  let i = 0;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const chunkKey = `${key}_chunk_${i}`;
    const exists = await SecureStore.getItemAsync(chunkKey);
    if (exists === null) break;
    await SecureStore.deleteItemAsync(chunkKey);
    i++;
  }
}

// --- Platform-aware storage adapter ---

const hasLocalStorage =
  Platform.OS === "web" && typeof localStorage !== "undefined";

const ExpoSecureStoreAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    if (hasLocalStorage) {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    }
    if (Platform.OS !== "web") {
      return secureStoreGet(key);
    }
    return null;
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (hasLocalStorage) {
      try {
        localStorage.setItem(key, value);
      } catch {
        // Ignore
      }
      return;
    }
    if (Platform.OS !== "web") {
      await secureStoreSet(key, value);
    }
  },
  removeItem: async (key: string): Promise<void> => {
    if (hasLocalStorage) {
      try {
        localStorage.removeItem(key);
      } catch {
        // Ignore
      }
      return;
    }
    if (Platform.OS !== "web") {
      await secureStoreRemove(key);
    }
  },
};

// --- Supabase client singleton ---

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: "pkce",
  },
});

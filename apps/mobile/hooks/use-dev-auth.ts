/**
 * DEV-ONLY hook: auto-authenticates against the local API.
 * Returns { ready } — wait for it before rendering data-dependent UI.
 */
import { useEffect, useState } from "react";
import Constants from "expo-constants";
import { setAuthToken } from "@/lib/api-client";

const API_URL =
  (Constants.expoConfig?.extra as Record<string, string> | undefined)?.apiUrl ||
  "http://localhost:3001";

export function useDevAuth() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function bootstrapDevAuth() {
      try {
        const response = await fetch(`${API_URL}/dev/auth`, { method: "POST" });
        const data = await response.json();

        if (!response.ok || !data?.token) {
          const message =
            data?.error?.message ??
            `HTTP ${response.status}: failed to get dev auth token`;
          throw new Error(message);
        }

        if (!cancelled) {
          setAuthToken(data.token);
          setReady(true);
          console.log("[dev-auth] Authenticated as", data.email);
        }
      } catch (err) {
        if (!cancelled) {
          setAuthToken(null);
          console.error("[dev-auth] Failed to auto-authenticate:", err);
          setReady(true); // still mark ready so UI renders (with errors)
        }
      }
    }

    if (__DEV__) {
      bootstrapDevAuth();
    } else {
      setReady(true);
    }

    return () => {
      cancelled = true;
    };
  }, []);

  return { ready };
}

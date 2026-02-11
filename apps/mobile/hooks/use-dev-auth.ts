/**
 * DEV-ONLY hook: auto-authenticates against the local API.
 * Returns { ready } — wait for it before rendering data-dependent UI.
 */
import { useEffect, useState } from "react";
import { setAuthToken } from "@/lib/api-client";

const API_URL = "http://localhost:3001";

export function useDevAuth() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (__DEV__) {
      fetch(`${API_URL}/dev/auth`, { method: "POST" })
        .then((res) => res.json())
        .then((data) => {
          setAuthToken(data.token);
          setReady(true);
          console.log("[dev-auth] Authenticated as", data.email);
        })
        .catch((err) => {
          console.error("[dev-auth] Failed to auto-authenticate:", err);
          setReady(true); // still mark ready so UI renders (with errors)
        });
    } else {
      setReady(true);
    }
  }, []);

  return { ready };
}

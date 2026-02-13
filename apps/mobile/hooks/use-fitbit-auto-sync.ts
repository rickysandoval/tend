/**
 * useFitbitAutoSync — silently syncs Fitbit workouts on app open/foreground.
 *
 * - Fires at most once per 15 minutes
 * - Only runs if Fitbit is connected and an integration target is configured
 * - Failures are completely silent (no error banners, no toasts)
 * - Invalidates touchpoint and activity caches after sync
 */

import { useEffect, useRef } from "react";
import { AppState, type AppStateStatus } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { getFitbitStatus, syncFitbit } from "@/lib/api/fitbit";

const MIN_SYNC_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes

export function useFitbitAutoSync() {
  const queryClient = useQueryClient();
  const lastSyncAttempt = useRef<number>(0);
  const isSyncing = useRef(false);

  useEffect(() => {
    async function attemptSync() {
      // Throttle: at most once per 15 minutes
      const now = Date.now();
      if (now - lastSyncAttempt.current < MIN_SYNC_INTERVAL_MS) return;
      if (isSyncing.current) return;

      isSyncing.current = true;
      lastSyncAttempt.current = now;

      try {
        // Check if Fitbit is connected and configured
        const status = await getFitbitStatus();
        if (!status.connected || !status.targetActivityId) return;

        // Trigger sync silently
        await syncFitbit();

        // Invalidate caches so UI picks up new touchpoints
        queryClient.invalidateQueries({ queryKey: ["touchpoints"] });
        queryClient.invalidateQueries({ queryKey: ["activities"] });
        queryClient.invalidateQueries({ queryKey: ["fitbit", "status"] });
        queryClient.invalidateQueries({ queryKey: ["fitbit", "integration"] });
      } catch {
        // Completely silent — failures are swallowed
      } finally {
        isSyncing.current = false;
      }
    }

    // Sync on mount (app open)
    attemptSync();

    // Sync on foreground resume
    function handleAppStateChange(nextState: AppStateStatus) {
      if (nextState === "active") {
        attemptSync();
      }
    }

    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange
    );

    return () => {
      subscription.remove();
    };
  }, [queryClient]);
}

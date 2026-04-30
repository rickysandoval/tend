import { useState, useEffect, useCallback } from "react";
import { useFocusEffect } from "expo-router";
import { getResetDate } from "@/lib/reset-storage";

/** Read the user's activity baseline reset date from storage. Re-reads on focus. */
export function useResetDate(): string | null {
  const [resetDate, setResetDate] = useState<string | null>(null);

  useEffect(() => {
    getResetDate().then(setResetDate);
  }, []);

  useFocusEffect(
    useCallback(() => {
      getResetDate().then(setResetDate);
    }, [])
  );

  return resetDate;
}

/**
 * Fitbit integration hooks — TanStack Query wrappers for Fitbit API.
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getFitbitStatus,
  getFitbitConsentUrl,
  submitFitbitCallback,
  disconnectFitbit,
  getFitbitIntegration,
  updateFitbitIntegration,
  syncFitbit,
  type FitbitOAuthPlatform,
  type FitbitStatusResponse,
  type FitbitIntegrationResponse,
  type FitbitSyncResponse,
} from "@/lib/api/fitbit";

// --- Query keys ---

export const fitbitKeys = {
  status: ["fitbit", "status"] as const,
  integration: ["fitbit", "integration"] as const,
  consentUrl: ["fitbit", "consent-url"] as const,
};

// --- Queries ---

export function useFitbitStatus() {
  return useQuery<FitbitStatusResponse>({
    queryKey: fitbitKeys.status,
    queryFn: getFitbitStatus,
    staleTime: 30_000,
    retry: 1,
  });
}

export function useFitbitIntegration(enabled = true) {
  return useQuery<FitbitIntegrationResponse>({
    queryKey: fitbitKeys.integration,
    queryFn: getFitbitIntegration,
    enabled,
    staleTime: 30_000,
    retry: false,
  });
}

// --- Mutations ---

export function useConnectFitbit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      code,
      state,
      platform,
    }: {
      code: string;
      state: string;
      platform: FitbitOAuthPlatform;
    }) => submitFitbitCallback(code, state, platform),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fitbitKeys.status });
    },
  });
}

export function useDisconnectFitbit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: disconnectFitbit,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fitbitKeys.status });
      queryClient.invalidateQueries({ queryKey: fitbitKeys.integration });
    },
  });
}

export function useUpdateFitbitIntegration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (targetActivityId: string) =>
      updateFitbitIntegration(targetActivityId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fitbitKeys.integration });
      queryClient.invalidateQueries({ queryKey: fitbitKeys.status });
    },
  });
}

export function useFitbitSync() {
  const queryClient = useQueryClient();

  return useMutation<FitbitSyncResponse>({
    mutationFn: syncFitbit,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fitbitKeys.status });
      queryClient.invalidateQueries({ queryKey: fitbitKeys.integration });
      // Also invalidate touchpoints for the target activity
      queryClient.invalidateQueries({ queryKey: ["touchpoints"] });
      queryClient.invalidateQueries({ queryKey: ["activities"] });
    },
  });
}

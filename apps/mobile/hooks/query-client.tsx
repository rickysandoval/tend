/**
 * TanStack Query client setup + provider component.
 *
 * Default config:
 *  - staleTime: 30s (activities don't change super frequently)
 *  - retry: 1 (one retry on failure, avoid hammering API)
 *  - refetchOnWindowFocus: true (keep data fresh when app regains focus)
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000, // 30 seconds
      retry: 1,
      refetchOnWindowFocus: true,
    },
    mutations: {
      retry: 0,
    },
  },
});

export { queryClient };

export function AppQueryProvider({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

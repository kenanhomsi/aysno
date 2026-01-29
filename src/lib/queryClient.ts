import { QueryClient } from '@tanstack/react-query';

/**
 * QueryClient configuration for React Query
 * 
 * Default settings:
 * - staleTime: 60 seconds - data is considered fresh for 1 minute
 * - gcTime: 5 minutes - unused cache is kept for 5 minutes
 * - retry: 1 - retry failed requests once
 * - refetchOnWindowFocus: false - don't refetch on window focus (better for mobile)
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1 minute
      gcTime: 5 * 60 * 1000, // 5 minutes (formerly cacheTime)
      retry: 1,
      refetchOnWindowFocus: false,
      refetchOnMount: true,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 1,
    },
  },
});

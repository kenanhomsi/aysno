import { useQuery } from '@tanstack/react-query';
import { fetchDashboardStats } from '../../services/dashboard';
import { queryKeys } from '../../queryKeys';

/**
 * Hook to fetch dashboard statistics
 * Uses RPC function to get counts only (much more efficient)
 */
export function useDashboardStatsQuery() {
  return useQuery({
    queryKey: queryKeys.dashboard.stats(),
    queryFn: fetchDashboardStats,
    staleTime: 60 * 1000, // 1 minute - stats don't change frequently
  });
}

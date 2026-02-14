import { useQuery } from '@tanstack/react-query';
import { fetchDashboardStats } from '../../services/dashboard';
import { queryKeys } from '../../queryKeys';

export function useDashboardStatsQuery() {
  return useQuery({
    queryKey: queryKeys.dashboard.stats(),
    queryFn: fetchDashboardStats,
    staleTime: 60 * 1000,
  });
}

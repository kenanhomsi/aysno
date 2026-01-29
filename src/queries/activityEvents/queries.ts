import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchActivityEvents } from '../../services/activityEvents';
import { queryKeys } from '../../queryKeys';

/**
 * Hook to fetch activity events list with infinite scroll
 * Uses useInfiniteQuery for pagination
 */
export function useActivityEventsQuery() {
  return useInfiniteQuery({
    queryKey: queryKeys.activityEvents.list(),
    queryFn: async ({ pageParam = 0 }) => {
      const result = await fetchActivityEvents({ 
        offset: pageParam, 
        limit: 100
      });
      return {
        data: result.data,
        count: result.count,
        nextOffset: result.data.length < 100 ? undefined : pageParam + result.data.length,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextOffset,
    initialPageParam: 0,
    staleTime: 30 * 1000, // 30 seconds - activity events change frequently
  });
}

import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { fetchActivities, fetchActivityTypes } from '../../services/activities';
import { queryKeys } from '../../queryKeys';

const PAGE_SIZE = 20;

export function useActivitiesQuery() {
  return useInfiniteQuery({
    queryKey: queryKeys.activities.list(),
    queryFn: async ({ pageParam = 0 }) => {
      const result = await fetchActivities({
        offset: pageParam,
        limit: PAGE_SIZE,
      });
      return {
        data: result.data,
        count: result.count,
        nextOffset: result.data.length < PAGE_SIZE ? undefined : pageParam + result.data.length,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextOffset,
    initialPageParam: 0,
    staleTime: 60 * 1000,
  });
}

export function useActivityTypesQuery() {
  return useQuery({
    queryKey: queryKeys.activities.types(),
    queryFn: fetchActivityTypes,
    staleTime: 5 * 60 * 1000,
  });
}

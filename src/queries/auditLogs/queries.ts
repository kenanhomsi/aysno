import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchAuditLogs, AuditLogFilters } from '../../services/auditLogs';
import { queryKeys } from '../../queryKeys';

const PAGE_SIZE = 10;

export function useAuditLogsQuery(filters?: AuditLogFilters) {
  return useInfiniteQuery({
    queryKey: queryKeys.auditLogs.list(filters),
    queryFn: async ({ pageParam = 0 }) => {
      const result = await fetchAuditLogs({
        offset: pageParam,
        limit: PAGE_SIZE,
        filters,
      });
      return {
        data: result.data,
        count: result.count,
        nextOffset: result.data.length < PAGE_SIZE ? undefined : pageParam + result.data.length,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextOffset,
    initialPageParam: 0,
    staleTime: 30 * 1000,
  });
}

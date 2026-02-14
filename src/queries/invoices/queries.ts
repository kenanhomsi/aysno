import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchInvoices } from '../../services/invoices';
import { queryKeys } from '../../queryKeys';

export function useInvoicesQuery() {
  return useInfiniteQuery({
    queryKey: queryKeys.invoices.list(),
    queryFn: async ({ pageParam = 0 }) => {
      const result = await fetchInvoices({ offset: pageParam, limit: 100 });
      return {
        data: result.data,
        count: result.count,
        nextOffset: result.data.length < 100 ? undefined : pageParam + result.data.length,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextOffset,
    initialPageParam: 0,
    staleTime: 60 * 1000,
  });
}

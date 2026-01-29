import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { fetchQuotes, fetchQuote, fetchQuoteItems } from '../../services/quotes';
import { queryKeys } from '../../queryKeys';
import { QueryFilters } from '../../types/api';

/**
 * Hook to fetch quotes list with infinite scroll
 * Uses useInfiniteQuery for pagination
 */
export function useQuotesQuery(filters?: QueryFilters) {
  return useInfiniteQuery({
    queryKey: queryKeys.quotes.list(filters),
    queryFn: async ({ pageParam = 0 }) => {
      const result = await fetchQuotes({ 
        offset: pageParam, 
        limit: 100, 
        filters 
      });
      return {
        data: result.data,
        count: result.count,
        nextOffset: result.data.length < 100 ? undefined : pageParam + result.data.length,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextOffset,
    initialPageParam: 0,
    staleTime: 60 * 1000, // 1 minute
  });
}

/**
 * Hook to fetch a single quote by ID
 */
export function useQuoteQuery(id: string | null, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.quotes.detail(id || ''),
    queryFn: () => fetchQuote(id!),
    enabled: enabled && !!id,
    staleTime: 60 * 1000,
  });
}

/**
 * Hook to fetch quote items for a quote
 */
export function useQuoteItemsQuery(quoteId: string | null, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.quotes.items(quoteId || ''),
    queryFn: () => fetchQuoteItems(quoteId!),
    enabled: enabled && !!quoteId,
    staleTime: 60 * 1000,
  });
}

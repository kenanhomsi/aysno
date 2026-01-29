import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { fetchContacts, fetchContact } from '../../services/contacts';
import { queryKeys } from '../../queryKeys';
import { QueryFilters } from '../../types/api';

/**
 * Hook to fetch contacts list with infinite scroll
 * Uses useInfiniteQuery for pagination
 */
export function useContactsQuery(filters?: QueryFilters, companyId?: string) {
  return useInfiniteQuery({
    queryKey: companyId 
      ? queryKeys.contacts.byCompany(companyId)
      : queryKeys.contacts.list(filters),
    queryFn: async ({ pageParam = 0 }) => {
      const result = await fetchContacts({ 
        offset: pageParam, 
        limit: 100, 
        filters,
        companyId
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
 * Hook to fetch a single contact by ID
 */
export function useContactQuery(id: string | null, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.contacts.detail(id || ''),
    queryFn: () => fetchContact(id!),
    enabled: enabled && !!id,
    staleTime: 60 * 1000,
  });
}

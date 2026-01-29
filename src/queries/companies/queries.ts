import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { fetchCompanies, fetchCompany, fetchCompaniesForMap } from '../../services/companies';
import { queryKeys } from '../../queryKeys';
import { QueryFilters } from '../../types/api';
import { Company } from '../../types/database';

/**
 * Hook to fetch companies list with infinite scroll
 * Uses useInfiniteQuery for pagination
 */
export function useCompaniesQuery(filters?: QueryFilters) {
  return useInfiniteQuery({
    queryKey: queryKeys.companies.list(filters),
    queryFn: async ({ pageParam = 0 }) => {
      const result = await fetchCompanies({ 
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
 * Hook to fetch a single company by ID
 */
export function useCompanyQuery(id: string | null, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.companies.detail(id || ''),
    queryFn: () => fetchCompany(id!),
    enabled: enabled && !!id,
    staleTime: 60 * 1000,
  });
}

/**
 * Hook to fetch companies for map view (only location data)
 * Returns only id, name, latitude, longitude for better performance
 */
export function useCompaniesForMapQuery() {
  return useQuery({
    queryKey: queryKeys.companies.map(),
    queryFn: fetchCompaniesForMap,
    staleTime: 5 * 60 * 1000, // 5 minutes - map data doesn't change frequently
  });
}

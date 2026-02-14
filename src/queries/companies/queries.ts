import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { fetchCompanies, fetchCompany, fetchCompaniesForMap } from '../../services/companies';
import { queryKeys } from '../../queryKeys';
import { QueryFilters } from '../../types/api';
import { Company } from '../../types/database';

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
    staleTime: 60 * 1000,
  });
}

export function useCompanyQuery(id: string | null, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.companies.detail(id || ''),
    queryFn: () => fetchCompany(id!),
    enabled: enabled && !!id,
    staleTime: 60 * 1000,
  });
}

export function useCompaniesForMapQuery() {
  return useQuery({
    queryKey: queryKeys.companies.map(),
    queryFn: fetchCompaniesForMap,
    staleTime: 5 * 60 * 1000,
  });
}

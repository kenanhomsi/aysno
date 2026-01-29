import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { fetchProducts, fetchProduct, fetchProductCategories } from '../../services/products';
import { queryKeys } from '../../queryKeys';
import { QueryFilters } from '../../types/api';

/**
 * Hook to fetch products list with infinite scroll
 * Uses useInfiniteQuery for pagination
 */
export function useProductsQuery(filters?: QueryFilters) {
  return useInfiniteQuery({
    queryKey: queryKeys.products.list(filters),
    queryFn: async ({ pageParam = 0 }) => {
      const result = await fetchProducts({ 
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
 * Hook to fetch a single product by ID
 */
export function useProductQuery(id: string | null, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.products.detail(id || ''),
    queryFn: () => fetchProduct(id!),
    enabled: enabled && !!id,
    staleTime: 60 * 1000,
  });
}

/**
 * Hook to fetch product categories
 */
export function useProductCategoriesQuery() {
  return useQuery({
    queryKey: queryKeys.products.categories(),
    queryFn: fetchProductCategories,
    staleTime: 5 * 60 * 1000, // 5 minutes - categories don't change frequently
  });
}

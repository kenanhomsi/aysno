import { TableFilterState } from '../components/TableFilter';

/**
 * Paginated response from API
 */
export interface PaginatedResponse<T> {
  data: T[];
  count: number | null;
  error: any | null;
}

/**
 * Pagination parameters
 */
export interface PaginationParams {
  offset: number;
  limit: number;
}

/**
 * Query filters extending TableFilterState
 */
export type QueryFilters = Partial<TableFilterState> & {
  companyId?: string;
  [key: string]: any;
};

/**
 * Infinite query page
 */
export interface InfiniteQueryPage<T> {
  data: T[];
  count: number | null;
  hasMore: boolean;
}

/**
 * Mutation result
 */
export interface MutationResult<T> {
  data: T | null;
  error: Error | null;
}

/**
 * Query options
 */
export interface QueryOptions {
  enabled?: boolean;
  staleTime?: number;
  gcTime?: number;
  refetchOnMount?: boolean;
  refetchOnWindowFocus?: boolean;
}

import { TableFilterState } from '../components/TableFilter';

export interface PaginatedResponse<T> {
  data: T[];
  count: number | null;
  error: any | null;
}

export interface PaginationParams {
  offset: number;
  limit: number;
}

export type QueryFilters = Partial<TableFilterState> & {
  companyId?: string;
  [key: string]: any;
};

export interface InfiniteQueryPage<T> {
  data: T[];
  count: number | null;
  hasMore: boolean;
}

export interface MutationResult<T> {
  data: T | null;
  error: Error | null;
}

export interface QueryOptions {
  enabled?: boolean;
  staleTime?: number;
  gcTime?: number;
  refetchOnMount?: boolean;
  refetchOnWindowFocus?: boolean;
}

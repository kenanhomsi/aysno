import { QueryFilters } from '../types/api';

export function normalizeFilters(filters?: QueryFilters): string | undefined {
  if (!filters) {
    return undefined;
  }

  const normalized: {
    search?: string;
    fromDate?: string;
    toDate?: string;
    companyId?: string;
  } = {};

  if (filters.search?.trim()) {
    normalized.search = filters.search.trim();
  }

  if (filters.fromDate) {
    normalized.fromDate = filters.fromDate;
  }

  if (filters.toDate) {
    normalized.toDate = filters.toDate;
  }

  if (filters.companyId) {
    normalized.companyId = filters.companyId;
  }

  const hasAnyFilter = normalized.search || normalized.fromDate || normalized.toDate || normalized.companyId;
  if (!hasAnyFilter) {
    return undefined;
  }

  const keys = Object.keys(normalized).sort();
  const parts = keys.map(key => {
    const value = normalized[key as keyof typeof normalized];
    return `${key}:${value ?? ''}`;
  });
  return parts.join('|');
}

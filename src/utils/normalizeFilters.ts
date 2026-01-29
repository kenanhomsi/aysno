import { QueryFilters } from '../types/api';

/**
 * Normalizes filters into a stable, serializable format for use in query keys.
 * This ensures that query keys remain consistent even when filter objects are recreated.
 * 
 * @param filters - The filters to normalize
 * @returns A normalized filter object with consistent structure
 */
export function normalizeFilters(filters?: QueryFilters): string | undefined {
  if (!filters) {
    return undefined;
  }

  // Extract and normalize filter values
  const normalized: {
    search?: string;
    fromDate?: string;
    toDate?: string;
    companyId?: string;
  } = {};

  // Normalize search - trim and convert empty to undefined
  if (filters.search?.trim()) {
    normalized.search = filters.search.trim();
  }

  // Normalize dates - ensure they're strings (already should be, but be safe)
  if (filters.fromDate) {
    normalized.fromDate = filters.fromDate;
  }

  if (filters.toDate) {
    normalized.toDate = filters.toDate;
  }

  // Include companyId if present
  if (filters.companyId) {
    normalized.companyId = filters.companyId;
  }

  // If no filters are set, return undefined
  const hasAnyFilter = normalized.search || normalized.fromDate || normalized.toDate || normalized.companyId;
  if (!hasAnyFilter) {
    return undefined;
  }

  // Create a stable string representation by sorting keys and stringifying
  // This ensures consistent query keys regardless of object creation order
  const keys = Object.keys(normalized).sort();
  const parts = keys.map(key => {
    const value = normalized[key as keyof typeof normalized];
    return `${key}:${value ?? ''}`;
  });
  return parts.join('|');
}

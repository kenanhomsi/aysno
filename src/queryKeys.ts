import { QueryFilters } from './types/api';
import { normalizeFilters } from './utils/normalizeFilters';

/**
 * Centralized query key factory for React Query
 * Ensures consistent cache key structure across the app
 * 
 * Note: List query keys use normalized filters to ensure cache stability
 * even when filter objects are recreated with the same values.
 */
export const queryKeys = {
  // Companies
  companies: {
    all: ['companies'] as const,
    lists: () => [...queryKeys.companies.all, 'list'] as const,
    list: (filters?: QueryFilters) => {
      const normalized = normalizeFilters(filters);
      return normalized 
        ? [...queryKeys.companies.lists(), normalized] as const
        : queryKeys.companies.lists();
    },
    details: () => [...queryKeys.companies.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.companies.details(), id] as const,
    // For map view - only location data
    map: () => [...queryKeys.companies.all, 'map'] as const,
  },

  // Contacts
  contacts: {
    all: ['contacts'] as const,
    lists: () => [...queryKeys.contacts.all, 'list'] as const,
    list: (filters?: QueryFilters) => {
      const normalized = normalizeFilters(filters);
      return normalized 
        ? [...queryKeys.contacts.lists(), normalized] as const
        : queryKeys.contacts.lists();
    },
    details: () => [...queryKeys.contacts.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.contacts.details(), id] as const,
    byCompany: (companyId: string) => [...queryKeys.contacts.all, 'company', companyId] as const,
  },

  // Products
  products: {
    all: ['products'] as const,
    lists: () => [...queryKeys.products.all, 'list'] as const,
    list: (filters?: QueryFilters) => {
      const normalized = normalizeFilters(filters);
      return normalized 
        ? [...queryKeys.products.lists(), normalized] as const
        : queryKeys.products.lists();
    },
    details: () => [...queryKeys.products.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.products.details(), id] as const,
    categories: () => [...queryKeys.products.all, 'categories'] as const,
  },

  // Quotes
  quotes: {
    all: ['quotes'] as const,
    lists: () => [...queryKeys.quotes.all, 'list'] as const,
    list: (filters?: QueryFilters) => {
      const normalized = normalizeFilters(filters);
      return normalized 
        ? [...queryKeys.quotes.lists(), normalized] as const
        : queryKeys.quotes.lists();
    },
    details: () => [...queryKeys.quotes.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.quotes.details(), id] as const,
    items: (quoteId: string) => [...queryKeys.quotes.detail(quoteId), 'items'] as const,
  },

  // Users
  users: {
    all: ['users'] as const,
    lists: () => [...queryKeys.users.all, 'list'] as const,
    list: () => [...queryKeys.users.lists()] as const,
    details: () => [...queryKeys.users.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.users.details(), id] as const,
  },

  // Dashboard
  dashboard: {
    all: ['dashboard'] as const,
    stats: () => [...queryKeys.dashboard.all, 'stats'] as const,
  },

  // Activity Events
  activityEvents: {
    all: ['activityEvents'] as const,
    lists: () => [...queryKeys.activityEvents.all, 'list'] as const,
    list: () => queryKeys.activityEvents.lists(),
  },
};

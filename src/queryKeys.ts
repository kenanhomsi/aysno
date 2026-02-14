import { QueryFilters } from './types/api';
import { normalizeFilters } from './utils/normalizeFilters';

export const queryKeys = {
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
    map: () => [...queryKeys.companies.all, 'map'] as const,
  },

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

  invoices: {
    all: ['invoices'] as const,
    lists: () => [...queryKeys.invoices.all, 'list'] as const,
    list: () => queryKeys.invoices.lists(),
  },

  users: {
    all: ['users'] as const,
    lists: () => [...queryKeys.users.all, 'list'] as const,
    list: () => [...queryKeys.users.lists()] as const,
    details: () => [...queryKeys.users.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.users.details(), id] as const,
  },

  dashboard: {
    all: ['dashboard'] as const,
    stats: () => [...queryKeys.dashboard.all, 'stats'] as const,
  },

  activityEvents: {
    all: ['activityEvents'] as const,
    lists: () => [...queryKeys.activityEvents.all, 'list'] as const,
    list: () => queryKeys.activityEvents.lists(),
  },

  activities: {
    all: ['activities'] as const,
    lists: () => [...queryKeys.activities.all, 'list'] as const,
    list: () => queryKeys.activities.lists(),
    types: () => [...queryKeys.activities.all, 'types'] as const,
  },

  auditLogs: {
    all: ['auditLogs'] as const,
    lists: () => [...queryKeys.auditLogs.all, 'list'] as const,
    list: (filters?: Record<string, any>) => {
      return filters
        ? [...queryKeys.auditLogs.lists(), filters] as const
        : queryKeys.auditLogs.lists();
    },
  },
};

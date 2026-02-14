import { useQueryClient, QueryKey } from '@tanstack/react-query';
import {
  createQuote,
  updateQuote,
  deleteQuote,
  createQuoteItem,
  deleteQuoteItem,
} from '../../services/quotes';
import { queryKeys } from '../../queryKeys';
import { Quote, QuoteItem } from '../../types/database';
import { useMutationWithToast } from '../../hooks/useMutationWithToast';

type QuoteListPage = { data: Quote[]; count: number | null; nextOffset?: number };

export function useCreateQuote() {
  const queryClient = useQueryClient();

  return useMutationWithToast({
    mutationFn: (quote: Omit<Quote, 'id' | 'created_at' | 'updated_at'>) => createQuote(quote),
    successMessage: 'تم إنشاء العرض بنجاح',
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.lists() });
    },
  });
}

export function useUpdateQuote() {
  const queryClient = useQueryClient();

  return useMutationWithToast({
    mutationFn: ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<Omit<Quote, 'id' | 'created_at'>>;
    }) => updateQuote(id, updates),
    successMessage: 'تم تحديث العرض بنجاح',
    onMutate: async ({ id, updates }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.quotes.lists() });
      const listKey = queryKeys.quotes.lists();
      const snapshot = queryClient.getQueriesData<{ pages: QuoteListPage[]; pageParams: unknown[] }>({
        queryKey: listKey,
      });
      queryClient.setQueriesData<{ pages: QuoteListPage[]; pageParams: unknown[] }>(
        { queryKey: listKey },
        (old) => {
          if (!old?.pages) return old;
          return {
            ...old,
            pages: old.pages.map((p) => ({
              ...p,
              data: p.data.map((q) => (q.id === id ? ({ ...q, ...updates } as Quote) : q)),
            })),
          };
        }
      );
      return { snapshot };
    },
    onError: (_, __, context) => {
      (context?.snapshot ?? []).forEach(([key, data]) => {
        queryClient.setQueryData(key as QueryKey, data);
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.lists() });
    },
    onSuccess: (data) => {
      if (data.status === 'won' || data.status === 'approved') {
        queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
      }
      queryClient.setQueryData(queryKeys.quotes.detail(data.id), data);
    },
  });
}

export function useDeleteQuote() {
  const queryClient = useQueryClient();

  return useMutationWithToast({
    mutationFn: (id: string) => deleteQuote(id),
    successMessage: 'تم حذف العرض بنجاح',
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.quotes.lists() });
      const listKey = queryKeys.quotes.lists();
      const snapshot = queryClient.getQueriesData<{ pages: QuoteListPage[]; pageParams: unknown[] }>({
        queryKey: listKey,
      });
      queryClient.setQueriesData<{ pages: QuoteListPage[]; pageParams: unknown[] }>(
        { queryKey: listKey },
        (old) => {
          if (!old?.pages) return old;
          return {
            ...old,
            pages: old.pages.map((p) => ({
              ...p,
              data: p.data.filter((q) => q.id !== id),
              count: p.count != null ? Math.max(0, p.count - 1) : p.count,
            })),
          };
        }
      );
      return { snapshot };
    },
    onError: (_, __, context) => {
      (context?.snapshot ?? []).forEach(([key, data]) => {
        queryClient.setQueryData(key as QueryKey, data);
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.lists() });
    },
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.quotes.detail(id) });
    },
  });
}

export function useCreateQuoteItem() {
  const queryClient = useQueryClient();

  return useMutationWithToast({
    mutationFn: (item: Omit<QuoteItem, 'id'>) => createQuoteItem(item),
    successMessage: 'تم إضافة العنصر بنجاح',
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.items(data.quote_id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.detail(data.quote_id) });
    },
  });
}

export function useDeleteQuoteItem() {
  const queryClient = useQueryClient();

  return useMutationWithToast({
    mutationFn: ({ id, quoteId }: { id: string; quoteId: string }) => deleteQuoteItem(id),
    successMessage: 'تم حذف العنصر بنجاح',
    onSuccess: (_, { quoteId }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.items(quoteId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.detail(quoteId) });
    },
  });
}

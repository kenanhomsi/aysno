import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createQuote, updateQuote, deleteQuote, createQuoteItem, deleteQuoteItem } from '../../services/quotes';
import { queryKeys } from '../../queryKeys';
import { Quote, QuoteItem } from '../../types/database';
import { useToast } from '../../context/ToastContext';
import { isRetryableError, getErrorMessage } from '../../utils/api/errorHandling';

/**
 * Hook to create a new quote
 */
export function useCreateQuote() {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  
  return useMutation({
    mutationFn: (quote: Omit<Quote, 'id' | 'created_at' | 'updated_at'>) => 
      createQuote(quote),
    onSuccess: () => {
      // Invalidate all quote queries to refetch
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.all });
      showSuccess('تم إنشاء العرض بنجاح');
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      if (isRetryableError(error)) {
        showError('انقطع الاتصال، يرجى المحاولة مرة أخرى');
      } else {
        showError(message);
      }
    },
  });
}

/**
 * Hook to update an existing quote
 */
export function useUpdateQuote() {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Omit<Quote, 'id' | 'created_at'>> }) =>
      updateQuote(id, updates),
    onSuccess: (data) => {
      // Invalidate all quote queries
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.all });
      // Update the specific quote in cache
      queryClient.setQueryData(queryKeys.quotes.detail(data.id), data);
      showSuccess('تم تحديث العرض بنجاح');
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      if (isRetryableError(error)) {
        showError('انقطع الاتصال، يرجى المحاولة مرة أخرى');
      } else {
        showError(message);
      }
    },
  });
}

/**
 * Hook to delete a quote
 */
export function useDeleteQuote() {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  
  return useMutation({
    mutationFn: (id: string) => deleteQuote(id),
    onSuccess: (_, id) => {
      // Invalidate all quote queries
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.all });
      // Remove the specific quote from cache
      queryClient.removeQueries({ queryKey: queryKeys.quotes.detail(id) });
      showSuccess('تم حذف العرض بنجاح');
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      if (isRetryableError(error)) {
        showError('انقطع الاتصال، يرجى المحاولة مرة أخرى');
      } else {
        showError(message);
      }
    },
  });
}

/**
 * Hook to create a quote item
 */
export function useCreateQuoteItem() {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  
  return useMutation({
    mutationFn: (item: Omit<QuoteItem, 'id'>) => createQuoteItem(item),
    onSuccess: (data) => {
      // Invalidate quote items for this quote
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.items(data.quote_id) });
      // Also invalidate the quote itself
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.detail(data.quote_id) });
      showSuccess('تم إضافة العنصر بنجاح');
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      if (isRetryableError(error)) {
        showError('انقطع الاتصال، يرجى المحاولة مرة أخرى');
      } else {
        showError(message);
      }
    },
  });
}

/**
 * Hook to delete a quote item
 */
export function useDeleteQuoteItem() {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  
  return useMutation({
    mutationFn: ({ id, quoteId }: { id: string; quoteId: string }) => deleteQuoteItem(id),
    onSuccess: (_, { quoteId }) => {
      // Invalidate quote items for this quote
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.items(quoteId) });
      // Also invalidate the quote itself
      queryClient.invalidateQueries({ queryKey: queryKeys.quotes.detail(quoteId) });
      showSuccess('تم حذف العنصر بنجاح');
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      if (isRetryableError(error)) {
        showError('انقطع الاتصال، يرجى المحاولة مرة أخرى');
      } else {
        showError(message);
      }
    },
  });
}

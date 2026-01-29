import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { Quote, QuoteItem } from '../types/database';
import { PaginationParams, QueryFilters } from '../types/api';
import { dateToStartOfDay, dateToEndOfDay } from '../utils/dateHelpers';
import { retryWithSessionRefresh } from '../utils/api/sessionRefresh';
import { withTimeout } from '../utils/api/withTimeout';

/**
 * Paginated response type
 */
export interface PaginatedResponse<T> {
  data: T[];
  count: number | null;
  error: any | null;
}

/**
 * Fetch quotes with pagination and filters
 */
export async function fetchQuotes(
  params: PaginationParams & { filters?: QueryFilters }
): Promise<PaginatedResponse<Quote>> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { offset, limit, filters } = params;
    const hasFilters = filters?.search?.trim() || filters?.fromDate || filters?.toDate;

    if (hasFilters) {
      // Use paginated RPC functions for filtered searches (server-side pagination)
      const searchParams = {
        p_search: filters?.search?.trim() || null,
        p_from: filters?.fromDate ? dateToStartOfDay(filters.fromDate) : null,
        p_to: filters?.toDate ? dateToEndOfDay(filters.toDate) : null,
      };

      // Fetch count and data in parallel with timeout
      const executeCountRpc = async () => await supabase.rpc('search_quotes_count', searchParams);
      const executeDataRpc = async () => await supabase.rpc('search_quotes_page', {
        ...searchParams,
        p_offset: offset,
        p_limit: limit,
      });
      
      const [countResult, dataResult] = await Promise.all([
        withTimeout(
          executeCountRpc(),
          30_000,
          'Quotes count request timed out'
        ),
        withTimeout(
          executeDataRpc(),
          30_000,
          'Quotes search request timed out'
        ),
      ]) as Array<{ data: any; error: any }>;

      if (countResult.error) throw countResult.error;
      if (dataResult.error) throw dataResult.error;

      return {
        data: (dataResult.data || []) as Quote[],
        count: countResult.data as number,
        error: null,
      };
    } else {
      // No filters, use regular query with range
      const executeQuery = async () => await supabase
        .from('quote')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);
      
      const { data, error: fetchError, count } = await withTimeout(
        executeQuery(),
        30_000,
        'Quotes request timed out'
      );

      if (fetchError) throw fetchError;
      return { data: data || [], error: null, count };
    }
  });
}

/**
 * Fetch a single quote by ID
 */
export async function fetchQuote(id: string): Promise<Quote> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('quote')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    if (!data) throw new Error('Quote not found');
    return data;
  });
}

/**
 * Create a new quote
 */
export async function createQuote(
  quote: Omit<Quote, 'id' | 'created_at' | 'updated_at'>
): Promise<Quote> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('quote')
      .insert(quote)
      .select()
      .single();

    if (error) throw error;
    if (!data) throw new Error('Failed to create quote');
    return data;
  });
}

/**
 * Update an existing quote
 */
export async function updateQuote(
  id: string,
  updates: Partial<Omit<Quote, 'id' | 'created_at'>>
): Promise<Quote> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('quote')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    if (!data) throw new Error('Quote not found');
    return data;
  });
}

/**
 * Delete a quote
 */
export async function deleteQuote(id: string): Promise<void> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { error } = await supabase.from('quote').delete().eq('id', id);
    if (error) throw error;
  });
}

/**
 * Fetch quote items for a quote
 */
export async function fetchQuoteItems(quoteId: string): Promise<QuoteItem[]> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('quote_item')
      .select('*')
      .eq('quote_id', quoteId);

    if (error) throw error;
    return data || [];
  });
}

/**
 * Create a quote item
 */
export async function createQuoteItem(
  item: Omit<QuoteItem, 'id'>
): Promise<QuoteItem> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('quote_item')
      .insert(item)
      .select()
      .single();

    if (error) throw error;
    if (!data) throw new Error('Failed to create quote item');
    return data;
  });
}

/**
 * Delete a quote item
 */
export async function deleteQuoteItem(id: string): Promise<void> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { error } = await supabase.from('quote_item').delete().eq('id', id);
    if (error) throw error;
  });
}

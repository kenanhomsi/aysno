import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { Quote, QuoteItem } from '../types/database';
import { PaginatedResponse, PaginationParams, QueryFilters } from '../types/api';
import type {
  SearchQuotesCountRpcResponse,
  SearchQuotesPageRpcResponse,
} from '../types/rpc';
import { dateToStartOfDay, dateToEndOfDay } from '../utils/dateHelpers';
import { retryWithSessionRefresh } from '../utils/api/sessionRefresh';

export async function fetchQuotes(
  params: PaginationParams & { filters?: QueryFilters },
): Promise<PaginatedResponse<Quote>> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { offset, limit, filters } = params;
    const hasFilters = filters?.search?.trim() || filters?.fromDate || filters?.toDate;

    if (hasFilters) {
      const searchParams = {
        p_search: filters?.search?.trim() || null,
        p_from: filters?.fromDate ? dateToStartOfDay(filters.fromDate) : null,
        p_to: filters?.toDate ? dateToEndOfDay(filters.toDate) : null,
      };

      const [countResult, dataResult] = await Promise.all([
        supabase.rpc('search_quotes_count', searchParams),
        supabase.rpc('search_quotes_page', {
          ...searchParams,
          p_offset: offset,
          p_limit: limit,
        }),
      ]);

      if (countResult.error) throw countResult.error;
      if (dataResult.error) throw dataResult.error;

      return {
        data: (dataResult.data ?? []) as SearchQuotesPageRpcResponse,
        count: countResult.data as SearchQuotesCountRpcResponse,
        error: null,
      };
    }

    const { data, error, count } = await supabase
      .from('quote')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;
    return { data: data || [], error: null, count };
  });
}

export async function fetchQuote(id: string): Promise<Quote> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase.from('quote').select('*').eq('id', id).single();
    if (error) throw error;
    if (!data) throw new Error('Quote not found');
    return data;
  });
}

export async function createQuote(
  quote: Omit<Quote, 'id' | 'created_at' | 'updated_at'>,
): Promise<Quote> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase.from('quote').insert(quote).select().single();
    if (error) throw error;
    if (!data) throw new Error('Failed to create quote');
    return data;
  });
}

export async function updateQuote(
  id: string,
  updates: Partial<Omit<Quote, 'id' | 'created_at'>>,
): Promise<Quote> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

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

export async function deleteQuote(id: string): Promise<void> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { error } = await supabase.from('quote').delete().eq('id', id);
    if (error) throw error;
  });
}

export async function fetchQuoteItems(quoteId: string): Promise<QuoteItem[]> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('quote_item')
      .select('*')
      .eq('quote_id', quoteId);
    if (error) throw error;
    return data || [];
  });
}

export async function createQuoteItem(
  item: Omit<QuoteItem, 'id'>,
): Promise<QuoteItem> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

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

export async function deleteQuoteItem(id: string): Promise<void> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { error } = await supabase.from('quote_item').delete().eq('id', id);
    if (error) throw error;
  });
}

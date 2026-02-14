import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { Invoice, Quote } from '../types/database';
import { PaginatedResponse } from '../types/api';
import { retryWithSessionRefresh } from '../utils/api/sessionRefresh';

export interface InvoiceWithQuote extends Invoice {
  quote: Quote | null;
}

export async function fetchInvoices(params: {
  offset: number;
  limit: number;
}): Promise<PaginatedResponse<InvoiceWithQuote>> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { offset, limit } = params;

    const { data, error, count } = await supabase
      .from('invoice')
      .select('*, quote(*)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    const rows = (data || []).map((row: any) => ({
      ...row,
      quote: row.quote ?? null,
    })) as InvoiceWithQuote[];

    return { data: rows, error: null, count };
  });
}

import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { Contact } from '../types/database';
import { PaginatedResponse, PaginationParams, QueryFilters } from '../types/api';
import type {
  SearchContactsCountRpcResponse,
  SearchContactsPageRpcResponse,
} from '../types/rpc';
import { dateToStartOfDay, dateToEndOfDay } from '../utils/dateHelpers';
import { retryWithSessionRefresh } from '../utils/api/sessionRefresh';

export async function fetchContacts(
  params: PaginationParams & { filters?: QueryFilters; companyId?: string },
): Promise<PaginatedResponse<Contact>> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { offset, limit, filters, companyId } = params;
    const fromDate = filters?.fromDate ? dateToStartOfDay(filters.fromDate) : null;
    const toDate = filters?.toDate ? dateToEndOfDay(filters.toDate) : null;

    if (filters?.search?.trim()) {
      const searchParams = {
        p_search: filters.search.trim(),
        p_company_id: companyId || null,
        p_from_date: fromDate || null,
        p_to_date: toDate || null,
      };

      const [countResult, pageResult] = await Promise.all([
        supabase.rpc('search_contacts_count', searchParams),
        supabase.rpc('search_contacts_page', {
          ...searchParams,
          p_offset: offset,
          p_limit: limit,
        }),
      ]);

      if (countResult.error) throw countResult.error;
      if (pageResult.error) throw pageResult.error;

      return {
        data: (pageResult.data ?? []) as SearchContactsPageRpcResponse,
        count: countResult.data as SearchContactsCountRpcResponse,
        error: null,
      };
    }

    let query = supabase.from('contact').select('*', { count: 'exact' });
    if (companyId) query = query.eq('company_id', companyId);
    if (fromDate) query = query.gte('created_at', fromDate);
    if (toDate) query = query.lte('created_at', toDate);
    query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);

    const { data, error, count } = await query;
    if (error) throw error;
    return { data: data || [], error: null, count };
  });
}

export async function fetchContact(id: string): Promise<Contact> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('contact')
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    if (!data) throw new Error('Contact not found');
    return data;
  });
}

export async function createContact(
  contact: Omit<Contact, 'id' | 'created_at' | 'updated_at'>,
): Promise<Contact> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('contact')
      .insert(contact)
      .select()
      .single();
    if (error) throw error;
    if (!data) throw new Error('Failed to create contact');
    return data;
  });
}

export async function updateContact(
  id: string,
  updates: Partial<Omit<Contact, 'id' | 'created_at'>>,
): Promise<Contact> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('contact')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    if (!data) throw new Error('Contact not found');
    return data;
  });
}

export async function deleteContact(id: string): Promise<void> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { error } = await supabase.from('contact').delete().eq('id', id);
    if (error) throw error;
  });
}

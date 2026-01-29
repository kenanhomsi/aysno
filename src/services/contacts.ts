import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { Contact } from '../types/database';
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
 * Fetch contacts with pagination and filters
 */
export async function fetchContacts(
  params: PaginationParams & { filters?: QueryFilters; companyId?: string }
): Promise<PaginatedResponse<Contact>> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { offset, limit, filters, companyId } = params;

    let query = supabase.from('contact').select('*', { count: 'exact' });

    // Apply company filter if provided
    if (companyId) {
      query = query.eq('company_id', companyId);
    }

    // Apply search filter (broader search across multiple fields)
    if (filters?.search?.trim()) {
      const searchTerm = filters.search.trim().toLowerCase();
      query = query.or(
        `first_name.ilike.%${searchTerm}%,last_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%,mobile.ilike.%${searchTerm}%,whatsapp.ilike.%${searchTerm}%`
      );
    }

    // Apply date range filter on created_at
    if (filters?.fromDate) {
      const fromDate = dateToStartOfDay(filters.fromDate);
      if (fromDate) {
        query = query.gte('created_at', fromDate);
      }
    }

    if (filters?.toDate) {
      const toDate = dateToEndOfDay(filters.toDate);
      if (toDate) {
        query = query.lte('created_at', toDate);
      }
    }

    query = query.order('created_at', { ascending: false });
    query = query.range(offset, offset + limit - 1);

    const executeQuery = async () => await query;
    
    const { data, error: fetchError, count } = await withTimeout(
      executeQuery(),
      30_000,
      'Contacts request timed out'
    );

    if (fetchError) throw fetchError;
    return { data: data || [], error: null, count };
  });
}

/**
 * Fetch a single contact by ID
 */
export async function fetchContact(id: string): Promise<Contact> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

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

/**
 * Create a new contact
 */
export async function createContact(
  contact: Omit<Contact, 'id' | 'created_at' | 'updated_at'>
): Promise<Contact> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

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

/**
 * Update an existing contact
 */
export async function updateContact(
  id: string,
  updates: Partial<Omit<Contact, 'id' | 'created_at'>>
): Promise<Contact> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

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

/**
 * Delete a contact
 */
export async function deleteContact(id: string): Promise<void> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { error } = await supabase.from('contact').delete().eq('id', id);
    if (error) throw error;
  });
}

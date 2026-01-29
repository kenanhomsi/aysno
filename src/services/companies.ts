import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { Company } from '../types/database';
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
 * Fetch companies with pagination and filters
 */
export async function fetchCompanies(
  params: PaginationParams & { filters?: QueryFilters }
): Promise<PaginatedResponse<Company>> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { offset, limit, filters } = params;
    
    let query = supabase.from('company').select('*', { count: 'exact' });
    
    // Apply search filter
    if (filters?.search?.trim()) {
      query = query.ilike('name', `%${filters.search.trim()}%`);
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
      'Companies request timed out'
    );

    if (fetchError) throw fetchError;
    return { data: data || [], error: null, count };
  });
}

/**
 * Fetch companies for map view (only location data)
 * Returns only id, name, latitude, longitude, address, city, country for better performance
 */
export async function fetchCompaniesForMap(): Promise<Array<Pick<Company, 'id' | 'name' | 'latitude' | 'longitude' | 'address' | 'city' | 'country'>>> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const executeQuery = async () => await supabase
      .from('company')
      .select('id, name, latitude, longitude, address, city, country')
      .not('latitude', 'is', null)
      .not('longitude', 'is', null);
    
    const { data, error } = await withTimeout(
      executeQuery(),
      30_000,
      'Companies map request timed out'
    );

    if (error) throw error;
    return (data || []) as Array<Pick<Company, 'id' | 'name' | 'latitude' | 'longitude' | 'address' | 'city' | 'country'>>;
  });
}

/**
 * Fetch a single company by ID
 */
export async function fetchCompany(id: string): Promise<Company> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('company')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    if (!data) throw new Error('Company not found');
    return data;
  });
}

/**
 * Create a new company
 */
export async function createCompany(
  company: Omit<Company, 'id' | 'created_at' | 'updated_at'>
): Promise<Company> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('company')
      .insert(company)
      .select()
      .single();

    if (error) throw error;
    if (!data) throw new Error('Failed to create company');
    return data;
  });
}

/**
 * Update an existing company
 */
export async function updateCompany(
  id: string,
  updates: Partial<Omit<Company, 'id' | 'created_at'>>
): Promise<Company> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('company')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    if (!data) throw new Error('Company not found');
    return data;
  });
}

/**
 * Delete a company
 */
export async function deleteCompany(id: string): Promise<void> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { error } = await supabase.from('company').delete().eq('id', id);
    if (error) throw error;
  });
}

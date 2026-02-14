import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { Company } from '../types/database';
import { PaginatedResponse, PaginationParams, QueryFilters } from '../types/api';
import { dateToStartOfDay, dateToEndOfDay } from '../utils/dateHelpers';
import { retryWithSessionRefresh } from '../utils/api/sessionRefresh';

export async function fetchCompanies(
  params: PaginationParams & { filters?: QueryFilters },
): Promise<PaginatedResponse<Company>> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { offset, limit, filters } = params;

    let query = supabase.from('company').select('*', { count: 'exact' });

    if (filters?.search?.trim()) {
      query = query.ilike('name', `%${filters.search.trim()}%`);
    }
    if (filters?.fromDate) {
      const d = dateToStartOfDay(filters.fromDate);
      if (d) query = query.gte('created_at', d);
    }
    if (filters?.toDate) {
      const d = dateToEndOfDay(filters.toDate);
      if (d) query = query.lte('created_at', d);
    }

    query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);

    const { data, error, count } = await query;
    if (error) throw error;
    return { data: data || [], error: null, count };
  });
}

export async function fetchCompaniesForMap(): Promise<
  Array<Pick<Company, 'id' | 'name' | 'latitude' | 'longitude' | 'address' | 'city' | 'country'>>
> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('company')
      .select('id, name, latitude, longitude, address, city, country')
      .not('latitude', 'is', null)
      .not('longitude', 'is', null);
    if (error) throw error;
    return (data || []) as Array<
      Pick<Company, 'id' | 'name' | 'latitude' | 'longitude' | 'address' | 'city' | 'country'>
    >;
  });
}

export async function fetchCompany(id: string): Promise<Company> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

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

export async function createCompany(
  company: Omit<Company, 'id' | 'created_at' | 'updated_at'>,
): Promise<Company> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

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

export async function updateCompany(
  id: string,
  updates: Partial<Omit<Company, 'id' | 'created_at'>>,
): Promise<Company> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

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

export async function deleteCompany(id: string): Promise<void> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { error } = await supabase.from('company').delete().eq('id', id);
    if (error) throw error;
  });
}

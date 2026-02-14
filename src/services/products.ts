import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { Product, ProductCategory } from '../types/database';
import { PaginatedResponse, PaginationParams, QueryFilters } from '../types/api';
import { dateToStartOfDay, dateToEndOfDay } from '../utils/dateHelpers';
import { retryWithSessionRefresh } from '../utils/api/sessionRefresh';

export async function fetchProducts(
  params: PaginationParams & { filters?: QueryFilters },
): Promise<PaginatedResponse<Product>> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { offset, limit, filters } = params;

    let query = supabase.from('product').select('*', { count: 'exact' });

    if (filters?.includeInactive !== true) {
      query = query.eq('is_active', true);
    }

    if (filters?.search?.trim()) {
      const t = filters.search.trim().toLowerCase();
      query = query.or(`name.ilike.%${t}%,sku.ilike.%${t}%`);
    }
    if (filters?.categoryId) {
      query = query.eq('category_id', filters.categoryId);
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
    return { data: (data || []) as Product[], error: null, count };
  });
}

export async function fetchProduct(id: string): Promise<Product> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase.from('product').select('*').eq('id', id).single();
    if (error) throw error;
    if (!data) throw new Error('Product not found');
    return data as Product;
  });
}

export async function fetchProductCategories(): Promise<ProductCategory[]> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('product_category')
      .select('*')
      .order('name', { ascending: true });
    if (error) throw error;
    return (data || []) as ProductCategory[];
  });
}

export async function createProduct(
  product: Omit<Product, 'id' | 'created_at' | 'updated_at'>,
): Promise<Product> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase.from('product').insert(product).select().single();
    if (error) throw error;
    if (!data) throw new Error('Failed to create product');
    return data as Product;
  });
}

export async function updateProduct(
  id: string,
  updates: Partial<Omit<Product, 'id' | 'created_at'>>,
): Promise<Product> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('product')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    if (!data) throw new Error('Product not found');
    return data as Product;
  });
}

export async function deleteProduct(id: string): Promise<void> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { error } = await supabase.from('product').update({ is_active: false }).eq('id', id);
    if (error) throw error;
  });
}

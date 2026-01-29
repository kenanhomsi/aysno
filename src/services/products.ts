import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { Product, ProductCategory } from '../types/database';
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
 * Fetch products with pagination and filters
 */
export async function fetchProducts(
  params: PaginationParams & { filters?: QueryFilters }
): Promise<PaginatedResponse<Product>> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { offset, limit, filters } = params;

    let query = supabase.from('product').select('*', { count: 'exact' });

    // Default to active products only unless explicitly requested
    if (filters?.includeInactive !== true) {
      query = query.eq('is_active', true);
    }

    // Search by name or sku
    if (filters?.search?.trim()) {
      const searchTerm = filters.search.trim().toLowerCase();
      query = query.or(`name.ilike.%${searchTerm}%,sku.ilike.%${searchTerm}%`);
    }

    // Category filter (if provided)
    if (filters?.categoryId) {
      query = query.eq('category_id', filters.categoryId);
    }

    // Date range filter on created_at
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
      'Products request timed out'
    );

    if (fetchError) throw fetchError;
    return { data: (data || []) as Product[], error: null, count };
  });
}

/**
 * Fetch a single product by ID
 */
export async function fetchProduct(id: string): Promise<Product> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase.from('product').select('*').eq('id', id).single();
    if (error) throw error;
    if (!data) throw new Error('Product not found');
    return data as Product;
  });
}

/**
 * Fetch product categories
 */
export async function fetchProductCategories(): Promise<ProductCategory[]> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('product_category')
      .select('*')
      .order('name', { ascending: true });

    if (error) throw error;
    return (data || []) as ProductCategory[];
  });
}

/**
 * Create a new product
 */
export async function createProduct(
  product: Omit<Product, 'id' | 'created_at' | 'updated_at'>
): Promise<Product> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase.from('product').insert(product).select().single();
    if (error) throw error;
    if (!data) throw new Error('Failed to create product');
    return data as Product;
  });
}

/**
 * Update an existing product
 */
export async function updateProduct(
  id: string,
  updates: Partial<Omit<Product, 'id' | 'created_at'>>
): Promise<Product> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase.from('product').update(updates).eq('id', id).select().single();
    if (error) throw error;
    if (!data) throw new Error('Product not found');
    return data as Product;
  });
}

/**
 * "Delete" a product (soft delete by setting is_active=false)
 */
export async function deleteProduct(id: string): Promise<void> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { error } = await supabase.from('product').update({ is_active: false }).eq('id', id);
    if (error) throw error;
  });
}

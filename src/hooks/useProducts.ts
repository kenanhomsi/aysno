import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { Product, ProductCategory } from '../types/database';

export function useProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const ensureAuthenticated = async () => {
    try {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (error || !session) {
        return { session: null, error: new Error('Not authenticated. Please log in again.') };
      }

      return { session, error: null };
    } catch (err) {
      const authError = err instanceof Error ? err : new Error('Not authenticated. Please log in again.');
      return { session: null, error: authError };
    }
  };

  const fetchCategories = async () => {
    if (!isSupabaseConfigured) return;
    try {
      const { data, error: fetchError } = await supabase
        .from('product_category')
        .select('*')
        .order('name', { ascending: true });

      if (fetchError) throw fetchError;
      setCategories(data || []);
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  const fetchProducts = async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      setError(new Error('Supabase is not configured'));
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const { data, error: fetchError } = await supabase
        .from('product')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      setProducts(data || []);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch products'));
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
    fetchProducts();
  }, []);

  const createProduct = async (product: Omit<Product, 'id' | 'created_at' | 'updated_at'>) => {
    if (!isSupabaseConfigured) {
      const error = new Error('Supabase is not configured');
      console.error('Error creating product:', error);
      return { data: null, error };
    }
    const { error: authError } = await ensureAuthenticated();
    if (authError) {
      console.error('Error creating product:', authError);
      return { data: null, error: authError };
    }
    try {
      const { data, error: createError } = await supabase
        .from('product')
        .insert(product)
        .select()
        .single();

      if (createError) throw createError;
      if (data) {
        setProducts((prev) => [data, ...prev]);
      }
      return { data, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to create product');
      console.error('Error creating product:', err);
      return { data: null, error };
    }
  };

  const updateProduct = async (id: string, updates: Partial<Omit<Product, 'id' | 'created_at'>>) => {
    if (!isSupabaseConfigured) {
      const error = new Error('Supabase is not configured');
      console.error('Error updating product:', error);
      return { data: null, error };
    }
    const { error: authError } = await ensureAuthenticated();
    if (authError) {
      console.error('Error updating product:', authError);
      return { data: null, error: authError };
    }
    try {
      const { data, error: updateError } = await supabase
        .from('product')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (updateError) throw updateError;
      if (data) {
        setProducts((prev) => prev.map((p) => (p.id === id ? data : p)));
      }
      return { data, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to update product');
      console.error('Error updating product:', err);
      return { data: null, error };
    }
  };

  const deleteProduct = async (id: string) => {
    if (!isSupabaseConfigured) {
      const error = new Error('Supabase is not configured');
      console.error('Error deleting product:', error);
      return { error };
    }
    const { error: authError } = await ensureAuthenticated();
    if (authError) {
      console.error('Error deleting product:', authError);
      return { error: authError };
    }
    try {
      const { data, error: deleteError } = await supabase
        .from('product')
        .update({ is_active: false })
        .eq('id', id)
        .select('id')
        .single();

      if (deleteError) throw deleteError;
      if (!data) {
        const notFoundError = new Error('Product not found');
        console.error('Error deleting product:', notFoundError);
        return { error: notFoundError };
      }
      setProducts((prev) => prev.filter((p) => p.id !== id));
      return { error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to delete product');
      console.error('Error deleting product:', err);
      return { error };
    }
  };

  return {
    products,
    categories,
    loading,
    error,
    refetch: fetchProducts,
    createProduct,
    updateProduct,
    deleteProduct,
  };
}


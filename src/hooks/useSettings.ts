import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { ProductCategory } from '../types/database';

export function useSettings() {
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchCategories = async () => {
    try {
      const { data, error: fetchError } = await supabase
        .from('product_category')
        .select('*')
        .order('name', { ascending: true });

      if (fetchError) throw fetchError;
      setCategories(data || []);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch categories'));
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await fetchCategories();
      setLoading(false);
    };
    loadData();
  }, []);

  const createCategory = async (category: Omit<ProductCategory, 'id'>) => {
    if (!isSupabaseConfigured) {
      return { data: null, error: new Error('Supabase is not configured') };
    }

    try {
      const { data, error: createError } = await supabase
        .from('product_category')
        .insert(category)
        .select()
        .single();

      if (createError) {
        const errorMessage = createError.message || createError.details || createError.hint || 'Failed to create category';
        return { data: null, error: new Error(errorMessage) };
      }

      if (data) {
        setCategories((prev) => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
      }
      return { data, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to create category');
      return { data: null, error };
    }
  };

  const updateCategory = async (id: number, updates: Partial<Omit<ProductCategory, 'id'>>) => {
    if (!isSupabaseConfigured) {
      return { data: null, error: new Error('Supabase is not configured') };
    }

    try {
      const { data, error: updateError } = await supabase
        .from('product_category')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (updateError) throw updateError;
      if (data) {
        setCategories((prev) => prev.map((c) => (c.id === id ? data : c)).sort((a, b) => a.name.localeCompare(b.name)));
      }
      return { data, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to update category');
      return { data: null, error };
    }
  };

  const deleteCategory = async (id: number) => {
    if (!isSupabaseConfigured) {
      return { error: new Error('Supabase is not configured') };
    }

    try {
      const { error: deleteError } = await supabase
        .from('product_category')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;
      setCategories((prev) => prev.filter((c) => c.id !== id));
      return { error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to delete category');
      return { error };
    }
  };

  return {
    categories,
    loading,
    error,
    refetch: fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
  };
}

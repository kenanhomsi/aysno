import { useState, useEffect } from 'react';
import { supabase } from '../utils/supabase';
import { ProductCategory, OpportunityStage } from '../types/database';

export function useSettings() {
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [stages, setStages] = useState<OpportunityStage[]>([]);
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
      console.error('Error fetching categories:', err);
    }
  };

  const fetchStages = async () => {
    try {
      const { data, error: fetchError } = await supabase
        .from('opportunity_stage')
        .select('*')
        .order('order_index', { ascending: true });

      if (fetchError) throw fetchError;
      setStages(data || []);
    } catch (err) {
      console.error('Error fetching stages:', err);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchCategories(), fetchStages()]);
      setLoading(false);
    };
    loadData();
  }, []);

  // Product Category CRUD
  const createCategory = async (category: Omit<ProductCategory, 'id'>) => {
    try {
      const { data, error: createError } = await supabase
        .from('product_category')
        .insert(category)
        .select()
        .single();

      if (createError) throw createError;
      if (data) {
        setCategories((prev) => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
      }
      return { data, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to create category');
      console.error('Error creating category:', err);
      return { data: null, error };
    }
  };

  const updateCategory = async (id: number, updates: Partial<Omit<ProductCategory, 'id'>>) => {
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
      console.error('Error updating category:', err);
      return { data: null, error };
    }
  };

  const deleteCategory = async (id: number) => {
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
      console.error('Error deleting category:', err);
      return { error };
    }
  };

  // Opportunity Stage CRUD
  const createStage = async (stage: Omit<OpportunityStage, 'id'>) => {
    try {
      const { data, error: createError } = await supabase
        .from('opportunity_stage')
        .insert(stage)
        .select()
        .single();

      if (createError) throw createError;
      if (data) {
        setStages((prev) => [...prev, data].sort((a, b) => a.order_index - b.order_index));
      }
      return { data, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to create stage');
      console.error('Error creating stage:', err);
      return { data: null, error };
    }
  };

  const updateStage = async (id: number, updates: Partial<Omit<OpportunityStage, 'id'>>) => {
    try {
      const { data, error: updateError } = await supabase
        .from('opportunity_stage')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (updateError) throw updateError;
      if (data) {
        setStages((prev) => prev.map((s) => (s.id === id ? data : s)).sort((a, b) => a.order_index - b.order_index));
      }
      return { data, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to update stage');
      console.error('Error updating stage:', err);
      return { data: null, error };
    }
  };

  const deleteStage = async (id: number) => {
    try {
      const { error: deleteError } = await supabase
        .from('opportunity_stage')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;
      setStages((prev) => prev.filter((s) => s.id !== id));
      return { error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to delete stage');
      console.error('Error deleting stage:', err);
      return { error };
    }
  };

  return {
    categories,
    stages,
    loading,
    error,
    refetch: async () => {
      await Promise.all([fetchCategories(), fetchStages()]);
    },
    createCategory,
    updateCategory,
    deleteCategory,
    createStage,
    updateStage,
    deleteStage,
  };
}












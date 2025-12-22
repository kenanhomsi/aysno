import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { ProductCategory, OpportunityStage } from '../types/database';

// Helper function to check authentication
const checkAuth = async () => {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    console.log('🔐 Current session:', session ? 'exists' : 'none');
    console.log('🔐 Session user:', session?.user?.id);
    if (error) {
      console.error('❌ Session error:', error);
    }
    return { session, error };
  } catch (err) {
    console.error('❌ Exception getting session:', err);
    return { session: null, error: err };
  }
};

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
    console.log('=== createCategory START ===');
    console.log('isSupabaseConfigured:', isSupabaseConfigured);
    console.log('Category data:', category);
    
    if (!isSupabaseConfigured) {
      const error = new Error('Supabase is not configured. Please check your environment variables.');
      console.error('❌ Supabase not configured:', error.message);
      return { data: null, error };
    }

    // Check authentication
    const { session, error: authError } = await checkAuth();
    if (authError || !session) {
      const error = new Error('Not authenticated. Please log in again.');
      console.error('❌ Authentication error:', error.message);
      return { data: null, error };
    }

    try {
      console.log('📤 About to call supabase.from("product_category").insert()...');
      console.log('Supabase client:', supabase ? 'exists' : 'missing');
      console.log('Supabase URL:', process.env.EXPO_PUBLIC_SUPABASE_URL ? 'configured' : 'missing');
      
      const insertPromise = supabase
        .from('product_category')
        .insert(category)
        .select()
        .single();
      
      console.log('⏳ Waiting for Supabase response...');
      const startTime = Date.now();
      const { data, error: createError } = await insertPromise;
      const endTime = Date.now();
      console.log(`✅ Supabase response received (took ${endTime - startTime}ms)`);
      console.log('Response data:', data);
      console.log('Response error:', createError);

      if (createError) {
        console.error('❌ Supabase error creating category:', createError);
        console.error('Error code:', createError.code);
        console.error('Error message:', createError.message);
        console.error('Error details:', createError.details);
        console.error('Error hint:', createError.hint);
        // Extract error message from Supabase error object
        const errorMessage = createError.message || createError.details || createError.hint || 'Failed to create category';
        const error = new Error(errorMessage);
        return { data: null, error };
      }
      
      if (data) {
        console.log('✅ Category created successfully, updating state:', data);
        setCategories((prev) => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
      } else {
        console.warn('⚠️ No data returned from Supabase');
      }
      console.log('=== createCategory SUCCESS ===');
      return { data, error: null };
    } catch (err) {
      console.error('❌ Exception creating category:', err);
      console.error('Exception type:', typeof err);
      console.error('Exception details:', JSON.stringify(err, null, 2));
      const errorMessage = err instanceof Error ? err.message : (err as any)?.message || String(err) || 'Failed to create category';
      const error = new Error(errorMessage);
      return { data: null, error };
    }
  };

  const updateCategory = async (id: number, updates: Partial<Omit<ProductCategory, 'id'>>) => {
    if (!isSupabaseConfigured) {
      const error = new Error('Supabase is not configured. Please check your environment variables.');
      console.error('Error updating category:', error.message);
      return { data: null, error };
    }
    const { session, error: authError } = await checkAuth();
    if (authError || !session) {
      const error = new Error('Not authenticated. Please log in again.');
      console.error('Error updating category:', error.message);
      return { data: null, error };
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
      console.error('Error updating category:', err);
      return { data: null, error };
    }
  };

  const deleteCategory = async (id: number) => {
    if (!isSupabaseConfigured) {
      const error = new Error('Supabase is not configured. Please check your environment variables.');
      console.error('Error deleting category:', error.message);
      return { error };
    }
    const { session, error: authError } = await checkAuth();
    if (authError || !session) {
      const error = new Error('Not authenticated. Please log in again.');
      console.error('Error deleting category:', error.message);
      return { error };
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
      console.error('Error deleting category:', err);
      return { error };
    }
  };

  // Opportunity Stage CRUD
  const createStage = async (stage: Omit<OpportunityStage, 'id'>) => {
    console.log('=== createStage START ===');
    console.log('isSupabaseConfigured:', isSupabaseConfigured);
    console.log('Stage data:', stage);
    
    if (!isSupabaseConfigured) {
      const error = new Error('Supabase is not configured. Please check your environment variables.');
      console.error('❌ Supabase not configured:', error.message);
      return { data: null, error };
    }

    // Check authentication
    const { session, error: authError } = await checkAuth();
    if (authError || !session) {
      const error = new Error('Not authenticated. Please log in again.');
      console.error('❌ Authentication error:', error.message);
      return { data: null, error };
    }

    try {
      console.log('📤 About to call supabase.from("opportunity_stage").insert()...');
      console.log('Supabase client:', supabase ? 'exists' : 'missing');
      console.log('Supabase URL:', process.env.EXPO_PUBLIC_SUPABASE_URL ? 'configured' : 'missing');
      
      const insertPromise = supabase
        .from('opportunity_stage')
        .insert(stage)
        .select()
        .single();
      
      console.log('⏳ Waiting for Supabase response...');
      const startTime = Date.now();
      const { data, error: createError } = await insertPromise;
      const endTime = Date.now();
      console.log(`✅ Supabase response received (took ${endTime - startTime}ms)`);
      console.log('Response data:', data);
      console.log('Response error:', createError);

      if (createError) {
        console.error('❌ Supabase error creating stage:', createError);
        console.error('Error code:', createError.code);
        console.error('Error message:', createError.message);
        console.error('Error details:', createError.details);
        console.error('Error hint:', createError.hint);
        // Extract error message from Supabase error object
        const errorMessage = createError.message || createError.details || createError.hint || 'Failed to create stage';
        const error = new Error(errorMessage);
        return { data: null, error };
      }
      
      if (data) {
        console.log('✅ Stage created successfully, updating state:', data);
        setStages((prev) => [...prev, data].sort((a, b) => a.order_index - b.order_index));
      } else {
        console.warn('⚠️ No data returned from Supabase');
      }
      console.log('=== createStage SUCCESS ===');
      return { data, error: null };
    } catch (err) {
      console.error('❌ Exception creating stage:', err);
      console.error('Exception type:', typeof err);
      console.error('Exception details:', JSON.stringify(err, null, 2));
      const errorMessage = err instanceof Error ? err.message : (err as any)?.message || String(err) || 'Failed to create stage';
      const error = new Error(errorMessage);
      return { data: null, error };
    }
  };

  const updateStage = async (id: number, updates: Partial<Omit<OpportunityStage, 'id'>>) => {
    if (!isSupabaseConfigured) {
      const error = new Error('Supabase is not configured. Please check your environment variables.');
      console.error('Error updating stage:', error.message);
      return { data: null, error };
    }
    const { session, error: authError } = await checkAuth();
    if (authError || !session) {
      const error = new Error('Not authenticated. Please log in again.');
      console.error('Error updating stage:', error.message);
      return { data: null, error };
    }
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
    if (!isSupabaseConfigured) {
      const error = new Error('Supabase is not configured. Please check your environment variables.');
      console.error('Error deleting stage:', error.message);
      return { error };
    }
    const { session, error: authError } = await checkAuth();
    if (authError || !session) {
      const error = new Error('Not authenticated. Please log in again.');
      console.error('Error deleting stage:', error.message);
      return { error };
    }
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















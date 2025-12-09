import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { Company } from '../types/database';

export function useCompanies() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchCompanies = async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      setError(new Error('Supabase is not configured'));
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      const { data, error: fetchError } = await supabase
        .from('company')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      setCompanies(data || []);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch companies'));
      console.error('Error fetching companies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const createCompany = async (company: Omit<Company, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      console.log('useCompanies: Attempting to create company:', company);
      const { data, error: createError } = await supabase
        .from('company')
        .insert(company)
        .select()
        .single();

      if (createError) {
        console.error('Supabase error creating company:', {
          message: createError.message,
          details: createError.details,
          hint: createError.hint,
          code: createError.code,
        });
        const error = new Error(createError.message || 'Failed to create company');
        return { data: null, error };
      }
      
      console.log('useCompanies: Company created successfully:', data);
      if (data) {
        setCompanies((prev) => [data, ...prev]);
      }
      return { data, error: null };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create company';
      console.error('Unexpected error in createCompany:', err);
      const error = new Error(errorMessage);
      return { data: null, error };
    }
  };

  const updateCompany = async (id: string, updates: Partial<Omit<Company, 'id' | 'created_at'>>) => {
    try {
      const { data, error: updateError } = await supabase
        .from('company')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (updateError) {
        console.error('Supabase error updating company:', updateError);
        const error = new Error(updateError.message || 'Failed to update company');
        return { data: null, error };
      }
      
      if (data) {
        setCompanies((prev) => prev.map((c) => (c.id === id ? data : c)));
      }
      return { data, error: null };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update company';
      console.error('Error updating company:', err);
      const error = new Error(errorMessage);
      return { data: null, error };
    }
  };

  const deleteCompany = async (id: string) => {
    try {
      const { error: deleteError } = await supabase
        .from('company')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;
      setCompanies((prev) => prev.filter((c) => c.id !== id));
      return { error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to delete company');
      console.error('Error deleting company:', err);
      return { error };
    }
  };

  return {
    companies,
    loading,
    error,
    refetch: fetchCompanies,
    createCompany,
    updateCompany,
    deleteCompany,
  };
}


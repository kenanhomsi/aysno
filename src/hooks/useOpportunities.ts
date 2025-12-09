import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { Opportunity, OpportunityStage } from '../types/database';

export function useOpportunities() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [stages, setStages] = useState<OpportunityStage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchStages = async () => {
    if (!isSupabaseConfigured) return;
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

  const fetchOpportunities = async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      setError(new Error('Supabase is not configured'));
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const { data, error: fetchError } = await supabase
        .from('opportunity')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      setOpportunities(data || []);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch opportunities'));
      console.error('Error fetching opportunities:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStages();
    fetchOpportunities();
  }, []);

  const createOpportunity = async (opportunity: Omit<Opportunity, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data, error: createError } = await supabase
        .from('opportunity')
        .insert(opportunity)
        .select()
        .single();

      if (createError) throw createError;
      if (data) {
        setOpportunities((prev) => [data, ...prev]);
      }
      return { data, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to create opportunity');
      console.error('Error creating opportunity:', err);
      return { data: null, error };
    }
  };

  const updateOpportunity = async (id: string, updates: Partial<Omit<Opportunity, 'id' | 'created_at'>>) => {
    try {
      const { data, error: updateError } = await supabase
        .from('opportunity')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (updateError) throw updateError;
      if (data) {
        setOpportunities((prev) => prev.map((o) => (o.id === id ? data : o)));
      }
      return { data, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to update opportunity');
      console.error('Error updating opportunity:', err);
      return { data: null, error };
    }
  };

  const deleteOpportunity = async (id: string) => {
    try {
      const { error: deleteError } = await supabase
        .from('opportunity')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;
      setOpportunities((prev) => prev.filter((o) => o.id !== id));
      return { error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to delete opportunity');
      console.error('Error deleting opportunity:', err);
      return { error };
    }
  };

  return {
    opportunities,
    stages,
    loading,
    error,
    refetch: fetchOpportunities,
    createOpportunity,
    updateOpportunity,
    deleteOpportunity,
  };
}


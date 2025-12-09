import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { Quote, QuoteItem } from '../types/database';

export function useQuotes() {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchQuotes = async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      setError(new Error('Supabase is not configured'));
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const { data, error: fetchError } = await supabase
        .from('quote')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      setQuotes(data || []);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch quotes'));
      console.error('Error fetching quotes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuotes();
  }, []);

  const createQuote = async (quote: Omit<Quote, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data, error: createError } = await supabase
        .from('quote')
        .insert(quote)
        .select()
        .single();

      if (createError) throw createError;
      if (data) {
        setQuotes((prev) => [data, ...prev]);
      }
      return { data, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to create quote');
      console.error('Error creating quote:', err);
      return { data: null, error };
    }
  };

  const updateQuote = async (id: string, updates: Partial<Omit<Quote, 'id' | 'created_at'>>) => {
    try {
      const { data, error: updateError } = await supabase
        .from('quote')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (updateError) throw updateError;
      if (data) {
        setQuotes((prev) => prev.map((q) => (q.id === id ? data : q)));
      }
      return { data, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to update quote');
      console.error('Error updating quote:', err);
      return { data: null, error };
    }
  };

  const deleteQuote = async (id: string) => {
    try {
      const { error: deleteError } = await supabase
        .from('quote')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;
      setQuotes((prev) => prev.filter((q) => q.id !== id));
      return { error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to delete quote');
      console.error('Error deleting quote:', err);
      return { error };
    }
  };

  const fetchQuoteItems = async (quoteId: string): Promise<QuoteItem[]> => {
    try {
      const { data, error: fetchError } = await supabase
        .from('quote_item')
        .select('*')
        .eq('quote_id', quoteId);

      if (fetchError) throw fetchError;
      return data || [];
    } catch (err) {
      console.error('Error fetching quote items:', err);
      return [];
    }
  };

  const createQuoteItem = async (item: Omit<QuoteItem, 'id'>) => {
    try {
      const { data, error: createError } = await supabase
        .from('quote_item')
        .insert(item)
        .select()
        .single();

      if (createError) throw createError;
      return { data, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to create quote item');
      console.error('Error creating quote item:', err);
      return { data: null, error };
    }
  };

  const deleteQuoteItem = async (id: string) => {
    try {
      const { error: deleteError } = await supabase
        .from('quote_item')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;
      return { error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to delete quote item');
      console.error('Error deleting quote item:', err);
      return { error };
    }
  };

  return {
    quotes,
    loading,
    error,
    refetch: fetchQuotes,
    createQuote,
    updateQuote,
    deleteQuote,
    fetchQuoteItems,
    createQuoteItem,
    deleteQuoteItem,
  };
}


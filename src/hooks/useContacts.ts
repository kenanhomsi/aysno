import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { Contact } from '../types/database';

export function useContacts(companyId?: string) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchContacts = async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      setError(new Error('Supabase is not configured'));
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      let query = supabase
        .from('contact')
        .select('*')
        .order('created_at', { ascending: false });

      if (companyId) {
        query = query.eq('company_id', companyId);
      }

      const { data, error: fetchError } = await query;

      if (fetchError) throw fetchError;
      setContacts(data || []);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch contacts'));
      console.error('Error fetching contacts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, [companyId]);

  const createContact = async (contact: Omit<Contact, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data, error: createError } = await supabase
        .from('contact')
        .insert(contact)
        .select()
        .single();

      if (createError) throw createError;
      if (data) {
        setContacts((prev) => [data, ...prev]);
      }
      return { data, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to create contact');
      console.error('Error creating contact:', err);
      return { data: null, error };
    }
  };

  const updateContact = async (id: string, updates: Partial<Omit<Contact, 'id' | 'created_at'>>) => {
    try {
      const { data, error: updateError } = await supabase
        .from('contact')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (updateError) throw updateError;
      if (data) {
        setContacts((prev) => prev.map((c) => (c.id === id ? data : c)));
      }
      return { data, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to update contact');
      console.error('Error updating contact:', err);
      return { data: null, error };
    }
  };

  const deleteContact = async (id: string) => {
    try {
      const { error: deleteError } = await supabase
        .from('contact')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;
      setContacts((prev) => prev.filter((c) => c.id !== id));
      return { error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to delete contact');
      console.error('Error deleting contact:', err);
      return { error };
    }
  };

  return {
    contacts,
    loading,
    error,
    refetch: fetchContacts,
    createContact,
    updateContact,
    deleteContact,
  };
}


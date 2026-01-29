import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { AppUser } from '../types/database';
import { useToast } from '../context/ToastContext';
import { isRetryableError, getErrorMessage } from '../utils/api/errorHandling';

const PAGE_SIZE = 10;

export function useUsers() {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);
  const { showError } = useToast();

  const fetchUsers = useCallback(async (reset = false) => {
    if (!isSupabaseConfigured) {
      setError(new Error('Supabase is not configured'));
      setLoading(false);
      return;
    }

    const currentOffset = reset ? 0 : offset;

    try {
      if (reset) {
        setLoading(true);
        setError(null);
      } else {
        setLoadingMore(true);
      }

      const { data, error: fetchError, count } = await supabase
        .from('app_user')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(currentOffset, currentOffset + PAGE_SIZE - 1);

      if (fetchError) throw fetchError;

      const newUsers = (data || []) as AppUser[];
      const newCount = count ?? 0;

      if (reset) {
        setUsers(newUsers);
        setOffset(PAGE_SIZE);
      } else {
        setUsers(prev => [...prev, ...newUsers]);
        setOffset(prev => prev + PAGE_SIZE);
      }

      setTotalCount(newCount);
      
      // Check if there's more data to load
      const totalFetched = reset ? newUsers.length : users.length + newUsers.length;
      setHasMore(newUsers.length === PAGE_SIZE && totalFetched < newCount);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to fetch users');
      setError(error);
      
      const message = getErrorMessage(error);
      if (isRetryableError(error)) {
        showError('انقطع الاتصال، يرجى المحاولة مرة أخرى');
      } else {
        showError(message);
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [offset, showError]);

  // Initial fetch
  useEffect(() => {
    setOffset(0);
    setHasMore(true);
    fetchUsers(true);
  }, []); // Only on mount

  const updateUser = useCallback(
    async (id: string, updates: Partial<Omit<AppUser, 'id' | 'created_at'>>) => {
      if (!isSupabaseConfigured) {
        const error = new Error('Supabase is not configured');
        return { data: null, error };
      }

      try {
        const { data, error: updateError } = await supabase
          .from('app_user')
          .update(updates)
          .eq('id', id)
          .select()
          .single();

        if (updateError) {
          console.error('Supabase error updating user:', updateError);
          const error = new Error(updateError.message || 'Failed to update user');
          return { data: null, error };
        }

        // Refetch users
        setOffset(0);
        await fetchUsers(true);

        return { data: data as AppUser, error: null };
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to update user';
        console.error('Error updating user:', err);
        const error = new Error(errorMessage);
        return { data: null, error };
      }
    },
    [fetchUsers]
  );

  const changeUserPassword = useCallback(async (userId: string, newPassword: string) => {
    if (!isSupabaseConfigured) {
      const error = new Error('Supabase is not configured');
      return { error };
    }

    try {
      const { data, error: functionError } = await supabase.functions.invoke('admin-change-password', {
        body: { userId, newPassword },
      });

      if (functionError) {
        console.error('Error calling password change function:', functionError);
        const error = new Error(functionError.message || 'Failed to change password');
        return { error };
      }

      if (data?.error) {
        const error = new Error(data.error || 'Failed to change password');
        return { error };
      }

      return { error: null };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to change password';
      console.error('Error changing password:', err);
      const error = new Error(errorMessage);
      return { error };
    }
  }, []);

  const refetch = useCallback(async () => {
    setOffset(0);
    setHasMore(true);
    await fetchUsers(true);
  }, [fetchUsers]);

  const fetchMore = useCallback(async () => {
    if (!hasMore || loadingMore || loading) return;
    await fetchUsers(false);
  }, [hasMore, loadingMore, loading, fetchUsers]);

  return {
    users,
    loading,
    loadingMore,
    hasMore,
    totalCount,
    error,
    refetch,
    fetchMore,
    updateUser,
    changeUserPassword,
  };
}

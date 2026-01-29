import { useEffect, useState, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { Activity, ActivityType } from '../types/database';
import { useToast } from '../context/ToastContext';
import { isRetryableError, getErrorMessage } from '../utils/api/errorHandling';

const PAGE_SIZE = 10;

export function useActivities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [activityTypes, setActivityTypes] = useState<ActivityType[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);
  const { showError } = useToast();

  const fetchActivities = useCallback(async (reset = false) => {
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
        .from('activity')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(currentOffset, currentOffset + PAGE_SIZE - 1);

      if (fetchError) throw fetchError;

      const newActivities = (data || []) as Activity[];
      const newCount = count ?? 0;

      setActivities(prevActivities => {
        const totalFetched = reset ? newActivities.length : prevActivities.length + newActivities.length;
        setHasMore(newActivities.length === PAGE_SIZE && totalFetched < newCount);
        return reset ? newActivities : [...prevActivities, ...newActivities];
      });

      if (reset) {
        setOffset(PAGE_SIZE);
      } else {
        setOffset(prev => prev + PAGE_SIZE);
      }

      setTotalCount(newCount);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to fetch activities');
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

  const fetchActivityTypes = useCallback(async () => {
    if (!isSupabaseConfigured) return;

    try {
      const { data, error: fetchError } = await supabase
        .from('activity_type')
        .select('*')
        .order('name', { ascending: true });

      if (fetchError) throw fetchError;
      setActivityTypes(data || []);
    } catch (err) {
      console.error('Error fetching activity types:', err);
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    setOffset(0);
    setHasMore(true);
    fetchActivities(true);
    fetchActivityTypes();
  }, []); // Only on mount

  const createActivity = useCallback(
    async (activity: Omit<Activity, 'id' | 'created_at' | 'updated_at'>) => {
      if (!isSupabaseConfigured) {
        const error = new Error('Supabase is not configured');
        return { data: null, error };
      }

      try {
        const { data, error: createError } = await supabase
          .from('activity')
          .insert(activity)
          .select()
          .single();

        if (createError) throw createError;
        
        // Refetch activities
        setOffset(0);
        await fetchActivities(true);
        
        return { data, error: null };
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Failed to create activity');
        console.error('Error creating activity:', err);
        return { data: null, error };
      }
    },
    [fetchActivities]
  );

  const updateActivity = useCallback(
    async (id: string, updates: Partial<Omit<Activity, 'id' | 'created_at'>>) => {
      if (!isSupabaseConfigured) {
        const error = new Error('Supabase is not configured');
        return { data: null, error };
      }

      try {
        const { data, error: updateError } = await supabase
          .from('activity')
          .update(updates)
          .eq('id', id)
          .select()
          .single();

        if (updateError) throw updateError;
        
        // Refetch activities
        setOffset(0);
        await fetchActivities(true);
        
        return { data, error: null };
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Failed to update activity');
        console.error('Error updating activity:', err);
        return { data: null, error };
      }
    },
    [fetchActivities]
  );

  const deleteActivity = useCallback(
    async (id: string) => {
      if (!isSupabaseConfigured) {
        const error = new Error('Supabase is not configured');
        return { error };
      }

      try {
        const { error: deleteError } = await supabase.from('activity').delete().eq('id', id);

        if (deleteError) throw deleteError;
        
        // Refetch activities
        setOffset(0);
        await fetchActivities(true);
        
        return { error: null };
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Failed to delete activity');
        console.error('Error deleting activity:', err);
        return { error };
      }
    },
    [fetchActivities]
  );

  const refetch = useCallback(async () => {
    setOffset(0);
    setHasMore(true);
    await fetchActivities(true);
  }, [fetchActivities]);

  const fetchMore = useCallback(async () => {
    if (!hasMore || loadingMore || loading) return;
    await fetchActivities(false);
  }, [hasMore, loadingMore, loading, fetchActivities]);

  return {
    activities,
    activityTypes,
    loading,
    loadingMore,
    hasMore,
    totalCount,
    error,
    refetch,
    fetchMore,
    createActivity,
    updateActivity,
    deleteActivity,
  };
}

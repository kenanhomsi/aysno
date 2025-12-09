import { useState, useEffect } from 'react';
import { supabase } from '../utils/supabase';
import { Activity, ActivityType } from '../types/database';

export function useActivities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [activityTypes, setActivityTypes] = useState<ActivityType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchActivityTypes = async () => {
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
  };

  const fetchActivities = async () => {
    try {
      setLoading(true);
      setError(null);
      const { data, error: fetchError } = await supabase
        .from('activity')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      setActivities(data || []);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch activities'));
      console.error('Error fetching activities:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivityTypes();
    fetchActivities();
  }, []);

  const createActivity = async (activity: Omit<Activity, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data, error: createError } = await supabase
        .from('activity')
        .insert(activity)
        .select()
        .single();

      if (createError) throw createError;
      if (data) {
        setActivities((prev) => [data, ...prev]);
      }
      return { data, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to create activity');
      console.error('Error creating activity:', err);
      return { data: null, error };
    }
  };

  const updateActivity = async (id: string, updates: Partial<Omit<Activity, 'id' | 'created_at'>>) => {
    try {
      const { data, error: updateError } = await supabase
        .from('activity')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (updateError) throw updateError;
      if (data) {
        setActivities((prev) => prev.map((a) => (a.id === id ? data : a)));
      }
      return { data, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to update activity');
      console.error('Error updating activity:', err);
      return { data: null, error };
    }
  };

  const deleteActivity = async (id: string) => {
    try {
      const { error: deleteError } = await supabase
        .from('activity')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;
      setActivities((prev) => prev.filter((a) => a.id !== id));
      return { error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to delete activity');
      console.error('Error deleting activity:', err);
      return { error };
    }
  };

  return {
    activities,
    activityTypes,
    loading,
    error,
    refetch: fetchActivities,
    createActivity,
    updateActivity,
    deleteActivity,
  };
}


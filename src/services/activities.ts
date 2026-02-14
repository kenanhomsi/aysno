import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { Activity, ActivityType } from '../types/database';
import { PaginatedResponse, PaginationParams } from '../types/api';
import { retryWithSessionRefresh } from '../utils/api/sessionRefresh';

export async function fetchActivities(
  params: PaginationParams,
): Promise<PaginatedResponse<Activity>> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { offset, limit } = params;

    const { data, error, count } = await supabase
      .from('activity')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;
    return { data: (data || []) as Activity[], error: null, count };
  });
}

export async function fetchActivityTypes(): Promise<ActivityType[]> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('activity_type')
      .select('*')
      .order('name', { ascending: true });

    if (error) throw error;
    return (data || []) as ActivityType[];
  });
}

export async function createActivity(
  activity: Omit<Activity, 'id' | 'created_at' | 'updated_at'>,
): Promise<Activity> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('activity')
      .insert(activity)
      .select()
      .single();
    if (error) throw error;
    if (!data) throw new Error('Failed to create activity');
    return data as Activity;
  });
}

export async function updateActivity(
  id: string,
  updates: Partial<Omit<Activity, 'id' | 'created_at'>>,
): Promise<Activity> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { data, error } = await supabase
      .from('activity')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    if (!data) throw new Error('Activity not found');
    return data as Activity;
  });
}

export async function deleteActivity(id: string): Promise<void> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { error } = await supabase.from('activity').delete().eq('id', id);
    if (error) throw error;
  });
}

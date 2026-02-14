import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { ActivityEvent } from '../types/database';
import { PaginatedResponse, PaginationParams } from '../types/api';
import { retryWithSessionRefresh } from '../utils/api/sessionRefresh';

export async function fetchActivityEvents(
  params: PaginationParams,
): Promise<PaginatedResponse<ActivityEvent>> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { offset, limit } = params;

    const { data, error, count } = await supabase
      .from('activity_event')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;
    return { data: (data || []) as ActivityEvent[], error: null, count };
  });
}

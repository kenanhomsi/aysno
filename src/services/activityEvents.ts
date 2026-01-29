import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { ActivityEvent } from '../types/database';
import { PaginationParams } from '../types/api';
import { retryWithSessionRefresh } from '../utils/api/sessionRefresh';
import { withTimeout } from '../utils/api/withTimeout';

/**
 * Paginated response type
 */
export interface PaginatedResponse<T> {
  data: T[];
  count: number | null;
  error: any | null;
}

/**
 * Fetch activity events with pagination
 */
export async function fetchActivityEvents(
  params: PaginationParams
): Promise<PaginatedResponse<ActivityEvent>> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    const { offset, limit } = params;

    const executeQuery = async () => await supabase
      .from('activity_event')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    
    const { data, error: fetchError, count } = await withTimeout(
      executeQuery(),
      30_000,
      'Activity events request timed out'
    );

    if (fetchError) throw fetchError;
    return { data: (data || []) as ActivityEvent[], error: null, count };
  });
}

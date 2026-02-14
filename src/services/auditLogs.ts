import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { AuditLog } from '../types/database';
import { PaginatedResponse, PaginationParams } from '../types/api';
import { retryWithSessionRefresh } from '../utils/api/sessionRefresh';

export interface AuditLogFilters {
  table_name?: string;
  action?: string;
  actor_user_id?: string;
  company_id?: string;
  source?: string;
  start_date?: string;
  end_date?: string;
}

export async function fetchAuditLogs(
  params: PaginationParams & { filters?: AuditLogFilters },
): Promise<PaginatedResponse<AuditLog>> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { offset, limit, filters } = params;

    let query = supabase
      .from('audit_log')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false });

    if (filters?.table_name) query = query.eq('table_name', filters.table_name);
    if (filters?.action) query = query.eq('action', filters.action);
    if (filters?.actor_user_id) query = query.eq('actor_user_id', filters.actor_user_id);
    if (filters?.company_id) query = query.eq('company_id', filters.company_id);
    if (filters?.source) query = query.eq('source', filters.source);
    if (filters?.start_date) query = query.gte('created_at', filters.start_date);
    if (filters?.end_date) query = query.lte('created_at', filters.end_date);

    query = query.range(offset, offset + limit - 1);

    const { data, error, count } = await query;
    if (error) throw error;
    return { data: (data || []) as AuditLog[], error: null, count };
  });
}

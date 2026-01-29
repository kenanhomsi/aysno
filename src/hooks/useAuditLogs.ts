import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { AuditLog } from '../types/database';
import { useToast } from '../context/ToastContext';
import { isRetryableError, getErrorMessage } from '../utils/api/errorHandling';

const PAGE_SIZE = 10;

export interface AuditLogFilters {
  table_name?: string;
  action?: string;
  actor_user_id?: string;
  company_id?: string;
  source?: string;
  start_date?: string;
  end_date?: string;
}

export function useAuditLogs(filters?: AuditLogFilters) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);
  const { showError } = useToast();

  const fetchLogs = useCallback(async (reset = false) => {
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

      let query = supabase
        .from('audit_log')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false });

      // Apply filters
      if (filters?.table_name) {
        query = query.eq('table_name', filters.table_name);
      }
      if (filters?.action) {
        query = query.eq('action', filters.action);
      }
      if (filters?.actor_user_id) {
        query = query.eq('actor_user_id', filters.actor_user_id);
      }
      if (filters?.company_id) {
        query = query.eq('company_id', filters.company_id);
      }
      if (filters?.source) {
        query = query.eq('source', filters.source);
      }
      if (filters?.start_date) {
        query = query.gte('created_at', filters.start_date);
      }
      if (filters?.end_date) {
        query = query.lte('created_at', filters.end_date);
      }

      query = query.range(currentOffset, currentOffset + PAGE_SIZE - 1);

      const { data, error: queryError, count } = await query;

      if (queryError) throw queryError;

      const newLogs = (data || []) as AuditLog[];
      const newCount = count ?? 0;

      setLogs(prevLogs => {
        const totalFetched = reset ? newLogs.length : prevLogs.length + newLogs.length;
        setHasMore(newLogs.length === PAGE_SIZE && totalFetched < newCount);
        return reset ? newLogs : [...prevLogs, ...newLogs];
      });

      if (reset) {
        setOffset(PAGE_SIZE);
      } else {
        setOffset(prev => prev + PAGE_SIZE);
      }

      setTotalCount(newCount);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to fetch audit logs');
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
  }, [filters, offset, showError]);

  // Initial fetch and refetch when filters change
  useEffect(() => {
    setOffset(0);
    setHasMore(true);
    fetchLogs(true);
  }, [filters]); // Depend on filters

  const refetch = useCallback(async () => {
    setOffset(0);
    setHasMore(true);
    await fetchLogs(true);
  }, [fetchLogs]);

  const fetchMore = useCallback(async () => {
    if (!hasMore || loadingMore || loading) return;
    await fetchLogs(false);
  }, [hasMore, loadingMore, loading, fetchLogs]);

  return {
    logs,
    loading,
    loadingMore,
    hasMore,
    totalCount,
    error,
    refetch,
    fetchMore,
  };
}

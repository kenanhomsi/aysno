import React, { createContext, useContext, useEffect, useMemo, useState, useCallback, ReactNode } from 'react';
import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { Notification } from '../types/database';
import { useAuth } from '../hooks/useAuth';
import { useToast } from './ToastContext';
import { isRetryableError, getErrorMessage } from '../utils/api/errorHandling';

const PAGE_SIZE = 10;

type NotificationContextType = {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  totalCount: number | null;
  refetch: () => Promise<void>;
  fetchMore: () => Promise<void>;
  markAllRead: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
};

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { showError } = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const queryFn = useCallback(async (currentOffset: number, limit: number) => {
    if (!isSupabaseConfigured || !user?.id) {
      return { data: [], error: null, count: 0 };
    }

    const { data, error, count } = await supabase
      .from('notification')
      .select('*', { count: 'exact' })
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range(currentOffset, currentOffset + limit - 1);

    if (error) throw error;
    return { data: (data || []) as Notification[], error: null, count: count ?? 0 };
  }, [user?.id]);

  const fetchNotifications = useCallback(async (reset = false) => {
    if (!isSupabaseConfigured || !user?.id) {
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

      const result = await queryFn(currentOffset, PAGE_SIZE);
      const newNotifications = result.data || [];
      const newCount = result.count ?? 0;

      setNotifications(prevNotifications => {
        const allNotifications = reset ? newNotifications : [...prevNotifications, ...newNotifications];
        const totalFetched = allNotifications.length;
        setHasMore(newNotifications.length === PAGE_SIZE && totalFetched < newCount);

        // Update unread count after fetching notifications
        const allUnreadCount = allNotifications.filter((n) => !n.read_at).length;
        setUnreadCount(allUnreadCount);

        return allNotifications;
      });

      if (reset) {
        setOffset(PAGE_SIZE);
      } else {
        setOffset(prev => prev + PAGE_SIZE);
      }

      setTotalCount(newCount);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to fetch notifications');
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
  }, [user?.id, offset, queryFn, showError]);

  // Fetch only unread count initially for the badge
  const fetchUnreadCount = useCallback(async () => {
    if (!isSupabaseConfigured || !user?.id) return;

    try {
      const { count, error } = await supabase
        .from('notification')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .is('read_at', null);

      if (error) throw error;
      setUnreadCount(count ?? 0);
    } catch (err) {
      console.error('Error fetching unread count:', err);
    }
  }, [user?.id]);

  const computedUnreadCount = useMemo(
    () => notifications.length > 0 ? notifications.filter((n) => !n.read_at).length : unreadCount,
    [notifications, unreadCount]
  );

  const refetch = useCallback(async () => {
    setOffset(0);
    setHasMore(true);
    await fetchNotifications(true);
  }, [fetchNotifications]);

  const fetchMore = useCallback(async () => {
    if (!hasMore || loadingMore || loading) return;
    await fetchNotifications(false);
  }, [hasMore, loadingMore, loading, fetchNotifications]);

  const markRead = useCallback(async (id: string) => {
    if (!isSupabaseConfigured || !user?.id) return;

    try {
      const read_at = new Date().toISOString();
      await supabase.from('notification').update({ read_at }).eq('id', id);

      // Optimistically update local state
      setNotifications(prev =>
        prev.map(n => n.id === id ? { ...n, read_at } : n)
      );

      // Refetch to ensure consistency
      await refetch();
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  }, [user?.id, refetch]);

  const markAllRead = useCallback(async () => {
    if (!isSupabaseConfigured || !user?.id) return;

    try {
      const read_at = new Date().toISOString();
      await supabase.from('notification').update({ read_at }).eq('user_id', user.id).is('read_at', null);

      // Optimistically update local state
      setNotifications(prev =>
        prev.map(n => ({ ...n, read_at: n.read_at || read_at }))
      );

      // Refetch to ensure consistency
      await refetch();
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
    }
  }, [user?.id, refetch]);

  // Initial fetch: only unread count for badge, not full list
  useEffect(() => {
    if (user?.id) {
      fetchUnreadCount();
    } else {
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
    }
  }, [user?.id, fetchUnreadCount]);

  // Realtime subscribe to notifications
  useEffect(() => {
    if (!isSupabaseConfigured || !user?.id) return;

    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notification', filter: `user_id=eq.${user.id}` },
        () => {
          // Update unread count when realtime event occurs
          fetchUnreadCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, fetchUnreadCount]);

  const value: NotificationContextType = {
    notifications,
    unreadCount: computedUnreadCount,
    loading,
    loadingMore,
    hasMore,
    totalCount,
    refetch,
    fetchMore,
    markAllRead,
    markRead,
  };

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within a NotificationProvider');
  return ctx;
}

import React, { createContext, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { Notification } from '../types/database';
import { useAuth } from '../hooks/useAuth';

type NotificationContextType = {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  refetch: () => Promise<void>;
  markAllRead: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
};

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read_at).length,
    [notifications]
  );

  const refetch = async () => {
    if (!isSupabaseConfigured || !user?.id) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('notification')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(200);

      if (error) throw error;
      setNotifications((data || []) as any);
    } finally {
      setLoading(false);
    }
  };

  const markRead = async (id: string) => {
    if (!isSupabaseConfigured || !user?.id) return;
    const read_at = new Date().toISOString();
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read_at } : n)));
    await supabase.from('notification').update({ read_at }).eq('id', id);
  };

  const markAllRead = async () => {
    if (!isSupabaseConfigured || !user?.id) return;
    const read_at = new Date().toISOString();
    setNotifications((prev) => prev.map((n) => ({ ...n, read_at: n.read_at ?? read_at })));
    await supabase.from('notification').update({ read_at }).eq('user_id', user.id).is('read_at', null);
  };

  useEffect(() => {
    refetch().catch(() => null);
  }, [user?.id]);

  useEffect(() => {
    if (!isSupabaseConfigured || !user?.id) return;

    // Realtime subscribe to this user's notifications
    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notification', filter: `user_id=eq.${user.id}` },
        () => {
          refetch().catch(() => null);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const value: NotificationContextType = {
    notifications,
    unreadCount,
    loading,
    refetch,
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




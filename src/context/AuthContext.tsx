import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  ReactNode,
} from 'react';
import { Session, User, AuthError } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { AppUser } from '../types/database';
import { registerForPushNotificationsAsync } from '../utils/pushNotifications';
import { logAuthEvent } from '../utils/auditLog';
import { useAppActive } from '../hooks/useAppActive';
import { queryClient } from '../lib/queryClient';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  appUser: AppUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<void>;
  refreshAppUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const initDone = useRef(false);

  const fetchAppUser = async (userId: string) => {
    if (!isSupabaseConfigured) {
      setAppUser(null);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('app_user')
        .select('*')
        .eq('id', userId)
        .single();
      setAppUser(error ? null : data);
    } catch {
      setAppUser(null);
    }
  };

  const refreshAppUser = async () => {
    if (user?.id) await fetchAppUser(user.id);
  };

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    supabase.auth
      .getSession()
      .then(({ data: { session: s } }) => {
        setSession(s);
        setUser(s?.user ?? null);
        if (s?.user) fetchAppUser(s.user.id);
      })
      .catch((err) => console.error('getSession error:', err))
      .finally(() => {
        initDone.current = true;
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, s) => {
      if (event === 'SIGNED_OUT' || !s) {
        setSession(null);
        setUser(null);
        setAppUser(null);
        return;
      }

      setSession(s);
      setUser(s.user ?? null);

      if (s.user) {
        if (event === 'SIGNED_IN') {
          await fetchAppUser(s.user.id);
          registerForPushNotificationsAsync(s.user.id).catch(() => {});
          logAuthEvent('auth.login', { event, method: 'session_restore' }).catch(() => {});
        }
      } else {
        setAppUser(null);
      }
    });

    const timeout = setTimeout(() => {
      if (!initDone.current) {
        initDone.current = true;
        setLoading(false);
      }
    }, 8_000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  useAppActive(() => {
    if (initDone.current && session) refreshAppUser();
  });

  const signIn = async (
    email: string,
    password: string,
  ): Promise<{ error: AuthError | null }> => {
    if (!isSupabaseConfigured) {
      return {
        error: {
          message: 'Supabase is not configured.',
          name: 'ConfigurationError',
          status: 500,
        } as AuthError,
      };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) return { error };

      if (data.user) {
        await fetchAppUser(data.user.id).catch(() => {});
        registerForPushNotificationsAsync(data.user.id).catch(() => {});
        logAuthEvent('auth.login', { method: 'password' }).catch(() => {});
      }
      return { error: null };
    } catch (e) {
      return { error: e as AuthError };
    }
  };

  const signUp = async (
    email: string,
    password: string,
    fullName: string,
  ): Promise<{ error: AuthError | null }> => {
    if (!isSupabaseConfigured) {
      return {
        error: {
          message: 'Supabase is not configured.',
          name: 'ConfigurationError',
          status: 500,
        } as AuthError,
      };
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      if (error) return { error };

      if (data.user) {
        await supabase
          .from('app_user')
          .insert({ id: data.user.id, full_name: fullName, role: 'sales_rep' })
          .then(() => fetchAppUser(data.user!.id))
          .catch((err) => console.error('Error creating app_user:', err));

        registerForPushNotificationsAsync(data.user.id).catch(() => {});
      }
      return { error: null };
    } catch (e) {
      return { error: e as AuthError };
    }
  };

  const signOut = async () => {
    try {
      if (user?.id) {
        logAuthEvent('auth.logout', { method: 'manual' }).catch(() => {});
      }

      queryClient.clear();

      await AsyncStorage.clear().catch(() => {});

      if (isSupabaseConfigured) {
        await supabase.auth.signOut().catch(() => {});
      }
    } catch {
    } finally {
      setSession(null);
      setUser(null);
      setAppUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{ session, user, appUser, loading, signIn, signUp, signOut, refreshAppUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

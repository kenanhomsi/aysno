import React, { createContext, useContext, useEffect, useState, useRef, ReactNode } from 'react';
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

      if (error) {
        console.error('Error fetching app user:', error);
        setAppUser(null);
        return;
      }

      setAppUser(data);
    } catch (error) {
      console.error('Error fetching app user:', error);
      setAppUser(null);
    }
  };

  const refreshAppUser = async () => {
    if (user?.id) {
      await fetchAppUser(user.id);
    }
  };

  // Track if initial loading is complete
  const initialLoadCompleteRef = useRef(false);

  useEffect(() => {
    // If Supabase is not configured, skip auth initialization
    if (!isSupabaseConfigured) {
      console.warn('Supabase not configured, skipping auth initialization');
      setLoading(false);
      return;
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        console.error('Error getting session:', error);
        setLoading(false);
        return;
      }
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchAppUser(session.user.id).catch((err) => {
          console.error('Error fetching app user on init:', err);
        });
      }
      initialLoadCompleteRef.current = true;
      setLoading(false);
    }).catch((error) => {
      console.error('Error in getSession:', error);
      initialLoadCompleteRef.current = true;
      setLoading(false);
    });

    // Listen for auth changes
    let subscription: { unsubscribe: () => void } | null = null;

    try {
      const {
        data: { subscription: authSubscription },
      } = supabase.auth.onAuthStateChange(async (event, session) => {
        try {
          // On SIGNED_OUT event, ensure we clear everything
          if (event === 'SIGNED_OUT' || !session) {
            // Log logout before clearing state
            // Note: We check user state before clearing - if it's null, we skip logging
            setUser((currentUser) => {
              if (currentUser?.id) {
                logAuthEvent('auth.logout', { event }).catch(() => {
                  // Silently fail - audit logging is non-critical
                });
              }
              return null;
            });
            setSession(null);
            setAppUser(null);
          } else {
            setSession(session);
            setUser(session?.user ?? null);
            if (session?.user) {
              await fetchAppUser(session.user.id);
              // Register push token after we have a valid session/user
              registerForPushNotificationsAsync(session.user.id).catch((err) => {
                console.warn('Push registration failed:', err?.message || err);
              });
              // Log login for SIGNED_IN event (automatic logins, e.g., on app start)
              if (event === 'SIGNED_IN') {
                logAuthEvent('auth.login', { event, method: 'session_restore' }).catch(() => {
                  // Silently fail - audit logging is non-critical
                });
              }
            } else {
              setAppUser(null);
            }
          }
        } catch (error) {
          console.error('Error in auth state change handler:', error);
        } finally {
          initialLoadCompleteRef.current = true;
          setLoading(false);
        }
      });
      subscription = authSubscription;
    } catch (error) {
      console.error('Error setting up auth listener:', error);
      initialLoadCompleteRef.current = true;
      setLoading(false);
    }

    // Safety timeout: if loading takes more than 10 seconds, force it to stop
    const timeoutId = setTimeout(() => {
      if (!initialLoadCompleteRef.current) {
        console.warn('Auth initialization timeout - forcing loading to stop');
        initialLoadCompleteRef.current = true;
        setLoading(false);
      }
    }, 10000); // 10 seconds timeout

    return () => {
      if (subscription) {
        try {
          subscription.unsubscribe();
        } catch (error) {
          console.error('Error unsubscribing from auth:', error);
        }
      }
      clearTimeout(timeoutId);
    };
  }, []);

  // Refresh session when app becomes active (foreground) - but only after initial load
  useAppActive(() => {
    // Only refresh if initial load is complete
    if (initialLoadCompleteRef.current && session) {
      refreshAppUser();
    }
  });

  const signIn = async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      return { error: { message: 'Supabase is not configured. Please set environment variables.', name: 'ConfigurationError', status: 500 } as AuthError };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return { error };
      }

      if (data.user) {
        await fetchAppUser(data.user.id).catch((err) => {
          console.error('Error fetching app user after sign in:', err);
        });
        registerForPushNotificationsAsync(data.user.id).catch((err) => {
          console.warn('Push registration failed:', err?.message || err);
        });
        // Log successful login
        logAuthEvent('auth.login', { method: 'password' }).catch(() => {
          // Silently fail - audit logging is non-critical
        });
      }

      return { error: null };
    } catch (error) {
      return { error: error as AuthError };
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    if (!isSupabaseConfigured) {
      return { error: { message: 'Supabase is not configured. Please set environment variables.', name: 'ConfigurationError', status: 500 } as AuthError };
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });

      if (error) {
        return { error };
      }

      // Create app_user record after successful signup
      // Note: super-admin role cannot be set during registration - it must be assigned manually by an existing super-admin
      if (data.user) {
        try {
          const { error: appUserError } = await supabase
            .from('app_user')
            .insert({
              id: data.user.id,
              full_name: fullName,
              role: 'sales_rep', // Default role - super-admin can only be assigned manually
            });

          if (appUserError) {
            console.error('Error creating app user:', appUserError);
            // Don't fail the signup if app_user creation fails
          } else {
            await fetchAppUser(data.user.id).catch((err) => {
              console.error('Error fetching app user after signup:', err);
            });
            registerForPushNotificationsAsync(data.user.id).catch((err) => {
              console.warn('Push registration failed:', err?.message || err);
            });
          }
        } catch (err) {
          console.error('Error creating app user:', err);
        }
      }

      return { error: null };
    } catch (error) {
      return { error: error as AuthError };
    }
  };

  const signOut = async () => {
    try {
      // Log logout before clearing state (while we still have user info)
      if (user?.id) {
        logAuthEvent('auth.logout', { method: 'manual' }).catch(() => {
          // Silently fail - audit logging is non-critical
        });
      }

      // Clear React Query cache - remove all cached data for user and other tables
      try {
        queryClient.clear();
        console.log('React Query cache cleared successfully');
      } catch (queryError) {
        console.error('Error clearing React Query cache:', queryError);
        // Continue even if cache clear fails
      }

      // First, clear ALL AsyncStorage to remove all saved state including session
      try {
        await AsyncStorage.clear();
        console.log('All AsyncStorage cleared successfully');
      } catch (storageError) {
        console.error('Error clearing AsyncStorage:', storageError);
        // Fallback: try to clear keys individually
        try {
          const keys = await AsyncStorage.getAllKeys();
          if (keys.length > 0) {
            await AsyncStorage.multiRemove(keys);
            console.log('AsyncStorage cleared using multiRemove fallback');
          }
        } catch (fallbackError) {
          console.error('Error in AsyncStorage fallback clear:', fallbackError);
        }
      }

      // Clear Supabase session (this should not restore anything since AsyncStorage is already cleared)
      if (isSupabaseConfigured) {
        try {
          await supabase.auth.signOut();
        } catch (supabaseError) {
          console.error('Error signing out from Supabase:', supabaseError);
          // Continue even if Supabase signOut fails
        }
      }

      // Clear all local state immediately - this triggers navigation change
      setSession(null);
      setUser(null);
      setAppUser(null);

    } catch (error) {
      console.error('Error signing out:', error);
      // Even if signout fails, clear local state and storage to ensure logout

      // Clear React Query cache
      try {
        queryClient.clear();
      } catch (queryError) {
        console.error('Error clearing React Query cache on error:', queryError);
      }

      try {
        await AsyncStorage.clear();
      } catch (storageError) {
        console.error('Error clearing AsyncStorage on error:', storageError);
        // Fallback: try to clear keys individually
        try {
          const keys = await AsyncStorage.getAllKeys();
          if (keys.length > 0) {
            await AsyncStorage.multiRemove(keys);
          }
        } catch (fallbackError) {
          console.error('Error in AsyncStorage fallback clear on error:', fallbackError);
        }
      }

      // Always clear local state to ensure logout
      setSession(null);
      setUser(null);
      setAppUser(null);
    }
  };

  const value: AuthContextType = {
    session,
    user,
    appUser,
    loading,
    signIn,
    signUp,
    signOut,
    refreshAppUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}


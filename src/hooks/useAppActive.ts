import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import { supabase, isSupabaseConfigured } from '../utils/supabase';

/**
 * Hook to detect when app becomes active (foreground) and refresh session
 * Also performs periodic session refresh to keep session alive
 * Works on both React Native (AppState) and Web (visibilitychange + focus)
 */
export function useAppActive(onActive?: () => void | Promise<void>) {
  const appState = useRef<AppStateStatus>(AppState.currentState);
  const isRefreshingRef = useRef(false);
  const periodicRefreshIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const onActiveRef = useRef<typeof onActive>(onActive);

  useEffect(() => {
    onActiveRef.current = onActive;
  }, [onActive]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    const refreshSession = async (silent = false) => {
      // Prevent multiple simultaneous refresh attempts
      if (isRefreshingRef.current) {
        return;
      }

      isRefreshingRef.current = true;
      try {
        // Get current session
        const { data: { session }, error: getSessionError } = await supabase.auth.getSession();
        
        if (getSessionError) {
          if (!silent) {
            console.warn('Error getting session on app active:', getSessionError);
          }
          isRefreshingRef.current = false;
          return;
        }

        // If we have a session, try to refresh it
        if (session) {
          const { error: refreshError } = await supabase.auth.refreshSession();
          if (refreshError) {
            if (!silent) {
              console.warn('Error refreshing session on app active:', refreshError);
            }
            // If refresh fails, session might be expired - let auth state change handler deal with it
          } else {
            if (!silent) {
              console.log('Session refreshed successfully');
            }
          }
        }

        // Call custom callback if provided
        if (onActiveRef.current) {
          await onActiveRef.current();
        }
      } catch (error) {
        if (!silent) {
          console.error('Error in refreshSession on app active:', error);
        }
      } finally {
        isRefreshingRef.current = false;
      }
    };

    // Periodic session refresh - refresh every 30 minutes to keep session alive
    // This ensures session never expires while app is running
    const startPeriodicRefresh = (skipImmediate = false) => {
      // Clear any existing interval
      if (periodicRefreshIntervalRef.current) {
        clearInterval(periodicRefreshIntervalRef.current);
      }
      
      // Refresh immediately on start (unless skipped - e.g., on initial mount)
      if (!skipImmediate) {
        refreshSession(true);
      }
      
      // Then refresh every 30 minutes (Supabase sessions typically last 1 hour)
      periodicRefreshIntervalRef.current = setInterval(() => {
        refreshSession(true);
      }, 30 * 60 * 1000); // 30 minutes
    };

    // Start periodic refresh but skip immediate refresh on initial mount
    // This prevents blocking the initial app load
    startPeriodicRefresh(true);

    // React Native: Listen to AppState changes
    if (Platform.OS !== 'web') {
      const subscription = AppState.addEventListener('change', (nextAppState) => {
        if (
          appState.current.match(/inactive|background/) &&
          nextAppState === 'active'
        ) {
          // App has come to the foreground - refresh immediately
          refreshSession();
          // Restart periodic refresh
          startPeriodicRefresh();
        } else if (nextAppState === 'active') {
          // App is active - ensure periodic refresh is running
          startPeriodicRefresh();
        }
        appState.current = nextAppState;
      });

      return () => {
        subscription.remove();
        if (periodicRefreshIntervalRef.current) {
          clearInterval(periodicRefreshIntervalRef.current);
        }
      };
    } else {
      // Web: Listen to visibilitychange and focus events
      const handleVisibilityChange = () => {
        if (document.visibilityState === 'visible') {
          // Tab became visible - refresh immediately
          refreshSession();
          // Restart periodic refresh
          startPeriodicRefresh();
        }
      };

      const handleFocus = () => {
        // Window got focus - refresh immediately
        refreshSession();
        // Restart periodic refresh
        startPeriodicRefresh();
      };

      document.addEventListener('visibilitychange', handleVisibilityChange);
      window.addEventListener('focus', handleFocus);

      return () => {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        window.removeEventListener('focus', handleFocus);
        if (periodicRefreshIntervalRef.current) {
          clearInterval(periodicRefreshIntervalRef.current);
        }
      };
    }
  }, []);
}

import { supabase, isSupabaseConfigured } from './supabase';

/**
 * Log an authentication event (login/logout) to the audit log
 * This is called from the client side and uses the RPC function log_auth_event
 * 
 * @param action - The action type, e.g., 'auth.login' or 'auth.logout'
 * @param meta - Optional metadata to include in the log entry
 */
export async function logAuthEvent(
  action: 'auth.login' | 'auth.logout',
  meta?: Record<string, any>
): Promise<void> {
  if (!isSupabaseConfigured) {
    return;
  }

  try {
    const { error } = await supabase.rpc('log_auth_event', {
      p_action: action,
      p_meta: meta || {},
    });

    if (error) {
      // Log error but don't throw - audit logging should not break the app
      console.warn('Failed to log auth event to audit log:', error);
    }
  } catch (error) {
    // Silently fail - audit logging is non-critical
    console.warn('Error logging auth event:', error);
  }
}


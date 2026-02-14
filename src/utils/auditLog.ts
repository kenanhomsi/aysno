import { supabase, isSupabaseConfigured } from './supabase';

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
      console.warn('Failed to log auth event to audit log:', error);
    }
  } catch (error) {
    console.warn('Error logging auth event:', error);
  }
}

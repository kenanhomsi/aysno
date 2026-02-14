import { supabase } from '../supabase';
import { isRetryableError, isAuthError } from './errorHandling';

let refreshPromise: Promise<boolean> | null = null;

async function ensureFreshSession(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const { error } = await supabase.auth.refreshSession();
      return !error;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function retryWithSessionRefresh<T>(
  operation: () => Promise<T>,
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (!isRetryableError(error)) throw error;

    if (isAuthError(error)) {
      const refreshed = await ensureFreshSession();
      if (refreshed) {
        return await operation();
      }
    }

    throw error;
  }
}

import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { createClient, processLock, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_KEY || '';

const isSupabaseConfigured = !!(supabaseUrl && supabaseKey);

if (!isSupabaseConfigured) {
  console.warn('⚠️ Supabase environment variables are missing. Please set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_KEY in your .env file');
  console.warn('⚠️ App will run in offline mode without database connection');
}

// Timeout for all Supabase requests.
// If this is too large, a stuck network/auth refresh can look like "infinite loading".
// You can override via EXPO_PUBLIC_SUPABASE_FETCH_TIMEOUT_MS (milliseconds).
const SUPABASE_FETCH_TIMEOUT_MS =
  Number(process.env.EXPO_PUBLIC_SUPABASE_FETCH_TIMEOUT_MS) > 0
    ? Number(process.env.EXPO_PUBLIC_SUPABASE_FETCH_TIMEOUT_MS)
    : 30_000; // 30 seconds

// Custom fetch with timeout and abort support
const fetchWithTimeout: typeof fetch = async (input, init) => {
  const controller = new AbortController();

  // If caller already passed a signal, abort when it aborts too
  const externalSignal = init?.signal;
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', () => controller.abort(), { once: true });
    }
  }

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<Response>((_, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort();
      const err: any = new Error(`Supabase fetch timed out after ${SUPABASE_FETCH_TIMEOUT_MS}ms`);
      err.name = 'AbortError';
      reject(err);
    }, SUPABASE_FETCH_TIMEOUT_MS);
  });

  const fetchPromise = fetch(input, {
    ...init,
    signal: controller.signal,
  });

  try {
    // Race ensures we reject even if AbortController isn't honored (some RN environments).
    const res = await Promise.race([fetchPromise, timeoutPromise]);
    return res;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
};

// Create a safe Supabase client that won't crash if credentials are missing
let supabase: SupabaseClient;

// In dev (especially web), Fast Refresh can re-run module init and create multiple Supabase clients.
// Multiple clients with auto-refresh can deadlock auth state and cause PostgREST requests to hang
// *before* they reach fetch(). Reuse a singleton across reloads.
const SUPABASE_SINGLETON_KEY = '__app_supabase_client__';
const globalAny = globalThis as any;

try {
  if (globalAny[SUPABASE_SINGLETON_KEY]) {
    supabase = globalAny[SUPABASE_SINGLETON_KEY] as SupabaseClient;
  } else if (isSupabaseConfigured) {
    const isWeb = Platform.OS === 'web';

    supabase = createClient(
      supabaseUrl,
      supabaseKey,
      {
        global: { fetch: fetchWithTimeout },
        auth: {
          // On web, AsyncStorage + auth locking can deadlock and block queries from ever reaching fetch().
          // Let supabase-js use its default browser storage on web; keep AsyncStorage on native.
          storage: isWeb ? undefined : AsyncStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
          // On web, processLock can deadlock and block queries from ever reaching fetch().
          // Disable it on web; keep it on native where it helps avoid race conditions.
          lock: isWeb ? undefined : processLock,
        },
      }
    );

    globalAny[SUPABASE_SINGLETON_KEY] = supabase;
  } else {
    // Create a dummy client with placeholder values to prevent crashes
    supabase = createClient(
      'https://placeholder.supabase.co',
      'placeholder-key',
      {
        global: { fetch: fetchWithTimeout },
        auth: {
          storage: AsyncStorage,
          autoRefreshToken: false,
          persistSession: false,
          detectSessionInUrl: false,
        },
      }
    );

    globalAny[SUPABASE_SINGLETON_KEY] = supabase;
  }
} catch (error) {
  console.error('Error creating Supabase client:', error);
  // Fallback to dummy client
  supabase = createClient(
    'https://placeholder.supabase.co',
    'placeholder-key',
    {
      global: { fetch: fetchWithTimeout },
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    }
  );
}

export { isSupabaseConfigured };
export { supabase };


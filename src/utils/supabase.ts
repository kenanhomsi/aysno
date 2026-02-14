import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_KEY || '';

const isSupabaseConfigured = !!(supabaseUrl && supabaseKey);

if (!isSupabaseConfigured) {
  console.warn(
    'Supabase environment variables are missing. App will run in offline mode.',
  );
}

const SINGLETON_KEY = '__app_supabase_client__';
const g = globalThis as any;

function buildClient(): SupabaseClient {
  if (!isSupabaseConfigured) {
    return createClient('https://placeholder.supabase.co', 'placeholder-key', {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });
  }

  const isWeb = Platform.OS === 'web';

  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      storage: isWeb ? undefined : AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
}

let supabase: SupabaseClient;

try {
  supabase = g[SINGLETON_KEY] ?? (g[SINGLETON_KEY] = buildClient());
} catch (err) {
  console.error('Error creating Supabase client:', err);
  supabase = buildClient();
}

export { isSupabaseConfigured, supabase };

import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { retryWithSessionRefresh } from '../utils/api/sessionRefresh';
import type { GetDashboardStatsRpcResponse } from '../types/rpc';

export type DashboardStats = GetDashboardStatsRpcResponse;

export async function fetchDashboardStats(): Promise<DashboardStats> {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');

  return retryWithSessionRefresh(async () => {
    const { data: rpcData, error: rpcError } = await supabase.rpc('get_dashboard_stats');

    if (!rpcError && rpcData) {
      return rpcData as GetDashboardStatsRpcResponse;
    }

    const [companiesRes, contactsRes, quotesRes, acceptedRes] = await Promise.all([
      supabase.from('company').select('*', { count: 'exact', head: true }),
      supabase.from('contact').select('*', { count: 'exact', head: true }),
      supabase.from('quote').select('*', { count: 'exact', head: true }),
      supabase.from('quote').select('*', { count: 'exact', head: true }).eq('status', 'approved'),
    ]);

    if (companiesRes.error) throw companiesRes.error;
    if (contactsRes.error) throw contactsRes.error;
    if (quotesRes.error) throw quotesRes.error;
    if (acceptedRes.error) throw acceptedRes.error;

    return {
      companies: companiesRes.count ?? 0,
      contacts: contactsRes.count ?? 0,
      quotes: quotesRes.count ?? 0,
      acceptedQuotes: acceptedRes.count ?? 0,
    };
  });
}

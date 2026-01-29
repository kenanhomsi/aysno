import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { retryWithSessionRefresh } from '../utils/api/sessionRefresh';
import { withTimeout } from '../utils/api/withTimeout';

/**
 * Dashboard statistics interface
 */
export interface DashboardStats {
  companies: number;
  contacts: number;
  quotes: number;
  acceptedQuotes: number;
}

/**
 * Fetch dashboard statistics using RPC function (counts only, not full datasets)
 * This is much more efficient than fetching all data and counting client-side
 * Falls back to direct queries if RPC function is not available
 */
export async function fetchDashboardStats(): Promise<DashboardStats> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured');
  }

  return retryWithSessionRefresh(async () => {
    // Try RPC function first (more efficient)
    const executeRpc = async () => await supabase.rpc('get_dashboard_stats');
    
    const { data: rpcData, error: rpcError } = await withTimeout(
      executeRpc(),
      30_000,
      'Dashboard stats request timed out'
    );

    // If RPC succeeds, return the data
    if (!rpcError && rpcData) {
      return rpcData as DashboardStats;
    }

    // Fallback: fetch counts directly from tables
    console.warn('RPC function get_dashboard_stats failed, falling back to direct queries:', rpcError?.message);
    
    const executeCompaniesQuery = async () => await supabase.from('company').select('*', { count: 'exact', head: true });
    const executeContactsQuery = async () => await supabase.from('contact').select('*', { count: 'exact', head: true });
    const executeQuotesQuery = async () => await supabase.from('quote').select('*', { count: 'exact', head: true });
    const executeAcceptedQuotesQuery = async () => await supabase.from('quote').select('*', { count: 'exact', head: true }).eq('status', 'approved');
    
    const [companiesResult, contactsResult, quotesResult, acceptedQuotesResult] = await Promise.all([
      withTimeout(executeCompaniesQuery(), 30_000, 'Companies count request timed out'),
      withTimeout(executeContactsQuery(), 30_000, 'Contacts count request timed out'),
      withTimeout(executeQuotesQuery(), 30_000, 'Quotes count request timed out'),
      withTimeout(executeAcceptedQuotesQuery(), 30_000, 'Accepted quotes count request timed out'),
    ]);

    const companies = companiesResult.count ?? 0;
    const contacts = contactsResult.count ?? 0;
    const quotes = quotesResult.count ?? 0;
    const acceptedQuotes = acceptedQuotesResult.count ?? 0;

    // Check for errors in fallback queries
    if (companiesResult.error) throw companiesResult.error;
    if (contactsResult.error) throw contactsResult.error;
    if (quotesResult.error) throw quotesResult.error;
    if (acceptedQuotesResult.error) throw acceptedQuotesResult.error;

    return {
      companies,
      contacts,
      quotes,
      acceptedQuotes,
    };
  });
}

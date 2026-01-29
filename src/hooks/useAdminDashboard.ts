import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { AppUser, Activity, Company, Contact, Quote } from '../types/database';
import { retryWithSessionRefresh } from '../utils/api/sessionRefresh';
import { withTimeout } from '../utils/api/withTimeout';

export interface UserStats {
  user: AppUser;
  activitiesCount: number;
  companiesCount: number;
  contactsCount: number;
  quotesCount: number;
  completedActivities: number;
  acceptedQuotes: number;
  totalPipeline: number;
  lastActivityDate: string | null;
}

export interface AdminDashboardStats {
  totalUsers: number;
  totalActivities: number;
  totalCompanies: number;
  totalContacts: number;
  totalQuotes: number;
  activeUsers: number;
  usersByRole: {
    'super-admin': number;
    admin: number;
    manager: number;
    sales_rep: number;
    data_entry: number;
  };
  recentActivities: Activity[];
  userStats: UserStats[];
  companies: Company[];
}

export function useAdminDashboard() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true); // Start with loading = true
  const [error, setError] = useState<Error | null>(null);

  const fetchAdminDashboard = async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      setError(new Error('Supabase is not configured'));
      return;
    }

    return retryWithSessionRefresh(async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch all users with timeout
        const executeUsersQuery = async () => await supabase
          .from('app_user')
          .select('*')
          .order('created_at', { ascending: false });
        
        const { data: users, error: usersError } = await withTimeout(
          executeUsersQuery(),
          30_000,
          'Users request timed out'
        );

        if (usersError) throw usersError;

        // Fetch all activities (for recent activities display, limit to 50) with timeout
        const executeActivitiesQuery = async () => await supabase
          .from('activity')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50);
        
        const { data: activities, error: activitiesError } = await withTimeout(
          executeActivitiesQuery(),
          30_000,
          'Activities request timed out'
        );

        if (activitiesError) throw activitiesError;

        // Fetch total count of activities (for accurate statistics) with timeout
        const executeCountQuery = async () => await supabase
          .from('activity')
          .select('*', { count: 'exact', head: true });
        
        const { count: totalActivitiesCount, error: countError } = await withTimeout(
          executeCountQuery(),
          30_000,
          'Activities count request timed out'
        );

        // Log for debugging
        if (countError) {
          console.warn('Error counting activities, using activities length:', countError);
        }
        
        console.log('Total activities count:', totalActivitiesCount, 'Activities fetched:', activities?.length);

        // Fetch all companies with timeout
        const executeCompaniesQuery = async () => await supabase
          .from('company')
          .select('*');
        
        const { data: companies, error: companiesError } = await withTimeout(
          executeCompaniesQuery(),
          30_000,
          'Companies request timed out'
        );

        if (companiesError) throw companiesError;

        // Fetch all contacts with timeout
        const executeContactsQuery = async () => await supabase
          .from('contact')
          .select('*');
        
        const { data: contacts, error: contactsError } = await withTimeout(
          executeContactsQuery(),
          30_000,
          'Contacts request timed out'
        );

        if (contactsError) throw contactsError;

        // Fetch all quotes with timeout
        const executeQuotesQuery = async () => await supabase
          .from('quote')
          .select('*');
        
        const { data: quotes, error: quotesError } = await withTimeout(
          executeQuotesQuery(),
          30_000,
          'Quotes request timed out'
        );

        if (quotesError) throw quotesError;

      // Calculate user statistics
      const userStats: UserStats[] = (users || []).map((user) => {
        const userActivities = (activities || []).filter(
          (a) => a.created_by === user.id || a.assigned_to === user.id
        );
        const userCompanies = (companies || []).filter((c: Company) => c.owner_id === user.id);
        const userContacts = (contacts || []).filter((c: Contact) => c.owner_id === user.id);
        const userQuotes = (quotes || []).filter((q) => q.created_by === user.id);

        const completedActivities = userActivities.filter(
          (a) => a.status === 'completed' || a.status === 'done'
        ).length;

        const acceptedQuotes = userQuotes.filter((q) => q.status === 'accepted').length;

        // Calculate pipeline: sum of quotes with active statuses (draft, sent, proposal)
        // Exclude accepted, rejected, and lost quotes
        const activeStatuses = ['draft', 'sent', 'proposal'];
        const pipelineQuotes = userQuotes.filter((q) => 
          activeStatuses.includes(q.status?.toLowerCase() || '')
        );
        const totalPipeline = pipelineQuotes.reduce((sum, q) => {
          return sum + (q.total_amount || 0);
        }, 0);

        const lastActivity = userActivities.length > 0
          ? userActivities[0].created_at
          : null;

        return {
          user,
          activitiesCount: userActivities.length,
          companiesCount: userCompanies.length,
          contactsCount: userContacts.length,
          quotesCount: userQuotes.length,
          completedActivities,
          acceptedQuotes,
          totalPipeline,
          lastActivityDate: lastActivity,
        };
      });

      // Calculate overall statistics
      // Active users are those who have activities (not just companies or quotes)
      const activeUsers = userStats.filter(
        (us) => us.activitiesCount > 0
      ).length;

      const usersByRole = {
        'super-admin': (users || []).filter((u) => u.role === 'super-admin').length,
        admin: (users || []).filter((u) => u.role === 'admin').length,
        manager: (users || []).filter((u) => u.role === 'manager').length,
        sales_rep: (users || []).filter((u) => u.role === 'sales_rep').length,
        data_entry: (users || []).filter((u) => u.role === 'data_entry').length,
      };

      const dashboardStats: AdminDashboardStats = {
        totalUsers: users?.length || 0,
        totalActivities: totalActivitiesCount ?? activities?.length ?? 0,
        totalCompanies: companies?.length || 0,
        totalContacts: contacts?.length || 0,
        totalQuotes: quotes?.length || 0,
        activeUsers,
        usersByRole,
        recentActivities: (activities || []).slice(0, 10),
        userStats,
        companies: companies || [],
      };

        setStats(dashboardStats);
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Failed to fetch admin dashboard data'));
        console.error('Error fetching admin dashboard:', err);
        throw err; // Re-throw to allow retryWithSessionRefresh to handle it
      } finally {
        setLoading(false);
      }
    });
  };

  // Auto-fetch on mount
  useEffect(() => {
    fetchAdminDashboard();
  }, []);

  return {
    stats,
    loading,
    error,
    refetch: fetchAdminDashboard,
  };
}


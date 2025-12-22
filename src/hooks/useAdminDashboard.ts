import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { AppUser, Activity, Company, Contact, Opportunity, Quote } from '../types/database';

export interface UserStats {
  user: AppUser;
  activitiesCount: number;
  companiesCount: number;
  contactsCount: number;
  opportunitiesCount: number;
  quotesCount: number;
  totalPipeline: number;
  completedActivities: number;
  openOpportunities: number;
  acceptedQuotes: number;
  lastActivityDate: string | null;
}

export interface AdminDashboardStats {
  totalUsers: number;
  totalActivities: number;
  totalCompanies: number;
  totalContacts: number;
  totalOpportunities: number;
  totalQuotes: number;
  totalPipeline: number;
  activeUsers: number;
  usersByRole: {
    'super-admin': number;
    admin: number;
    manager: number;
    sales_rep: number;
  };
  recentActivities: Activity[];
  userStats: UserStats[];
  companies: Company[];
}

export function useAdminDashboard() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAdminDashboard = async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      setError(new Error('Supabase is not configured'));
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Fetch all users
      const { data: users, error: usersError } = await supabase
        .from('app_user')
        .select('*')
        .order('created_at', { ascending: false });

      if (usersError) throw usersError;

      // Fetch all activities
      const { data: activities, error: activitiesError } = await supabase
        .from('activity')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (activitiesError) throw activitiesError;

      // Fetch all companies
      const { data: companies, error: companiesError } = await supabase
        .from('company')
        .select('*');

      if (companiesError) throw companiesError;

      // Fetch all contacts
      const { data: contacts, error: contactsError } = await supabase
        .from('contact')
        .select('*');

      if (contactsError) throw contactsError;

      // Fetch all opportunities
      const { data: opportunities, error: opportunitiesError } = await supabase
        .from('opportunity')
        .select('*');

      if (opportunitiesError) throw opportunitiesError;

      // Fetch all quotes
      const { data: quotes, error: quotesError } = await supabase
        .from('quote')
        .select('*');

      if (quotesError) throw quotesError;

      // Calculate user statistics
      const userStats: UserStats[] = (users || []).map((user) => {
        const userActivities = (activities || []).filter(
          (a) => a.created_by === user.id || a.assigned_to === user.id
        );
        const userCompanies = (companies || []).filter((c) => c.owner_id === user.id);
        const userContacts = (contacts || []).filter((c) => c.owner_id === user.id);
        const userOpportunities = (opportunities || []).filter((o) => o.owner_id === user.id);
        const userQuotes = (quotes || []).filter((q) => q.created_by === user.id);

        const totalPipeline = userOpportunities.reduce(
          (sum, o) => sum + (Number(o.amount) || 0),
          0
        );

        const completedActivities = userActivities.filter(
          (a) => a.status === 'completed' || a.status === 'done'
        ).length;

        const openOpportunities = userOpportunities.filter((o) => o.status === 'open').length;

        const acceptedQuotes = userQuotes.filter((q) => q.status === 'accepted').length;

        const lastActivity = userActivities.length > 0
          ? userActivities[0].created_at
          : null;

        return {
          user,
          activitiesCount: userActivities.length,
          companiesCount: userCompanies.length,
          contactsCount: userContacts.length,
          opportunitiesCount: userOpportunities.length,
          quotesCount: userQuotes.length,
          totalPipeline,
          completedActivities,
          openOpportunities,
          acceptedQuotes,
          lastActivityDate: lastActivity,
        };
      });

      // Calculate overall statistics
      const totalPipeline = (opportunities || []).reduce(
        (sum, o) => sum + (Number(o.amount) || 0),
        0
      );

      const activeUsers = userStats.filter(
        (us) => us.activitiesCount > 0 || us.companiesCount > 0 || us.opportunitiesCount > 0
      ).length;

      const usersByRole = {
        'super-admin': (users || []).filter((u) => u.role === 'super-admin').length,
        admin: (users || []).filter((u) => u.role === 'admin').length,
        manager: (users || []).filter((u) => u.role === 'manager').length,
        sales_rep: (users || []).filter((u) => u.role === 'sales_rep').length,
      };

      const dashboardStats: AdminDashboardStats = {
        totalUsers: users?.length || 0,
        totalActivities: activities?.length || 0,
        totalCompanies: companies?.length || 0,
        totalContacts: contacts?.length || 0,
        totalOpportunities: opportunities?.length || 0,
        totalQuotes: quotes?.length || 0,
        totalPipeline,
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
    } finally {
      setLoading(false);
    }
  };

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


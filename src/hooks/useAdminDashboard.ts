import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../utils/supabase';
import { AppUser, Activity, Company, Contact, Quote } from '../types/database';
import { retryWithSessionRefresh } from '../utils/api/sessionRefresh';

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
  const [loading, setLoading] = useState(true);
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

        const [usersRes, activitiesRes, countRes, companiesRes, contactsRes, quotesRes] =
          await Promise.all([
            supabase.from('app_user').select('*').order('created_at', { ascending: false }),
            supabase.from('activity').select('*').order('created_at', { ascending: false }).limit(50),
            supabase.from('activity').select('*', { count: 'exact', head: true }),
            supabase.from('company').select('*'),
            supabase.from('contact').select('*'),
            supabase.from('quote').select('*'),
          ]);

        if (usersRes.error) throw usersRes.error;
        if (activitiesRes.error) throw activitiesRes.error;
        if (companiesRes.error) throw companiesRes.error;
        if (contactsRes.error) throw contactsRes.error;
        if (quotesRes.error) throw quotesRes.error;

        const users = usersRes.data || [];
        const activities = activitiesRes.data || [];
        const totalActivitiesCount = countRes.count ?? activities.length;
        const companies = companiesRes.data || [];
        const contacts = contactsRes.data || [];
        const quotes = quotesRes.data || [];

        const userStats: UserStats[] = users.map((user) => {
          const userActivities = activities.filter(
            (a) => a.created_by === user.id || a.assigned_to === user.id,
          );
          const userCompanies = companies.filter((c: Company) => c.owner_id === user.id);
          const userContacts = contacts.filter((c: Contact) => c.owner_id === user.id);
          const userQuotes = quotes.filter((q) => q.created_by === user.id);

          const completedActivities = userActivities.filter(
            (a) => a.status === 'completed' || a.status === 'done',
          ).length;

          const acceptedQuotes = userQuotes.filter((q) => q.status === 'accepted').length;

          const activeStatuses = ['draft', 'sent', 'proposal'];
          const totalPipeline = userQuotes
            .filter((q) => activeStatuses.includes(q.status?.toLowerCase() || ''))
            .reduce((sum, q) => sum + (q.total_amount || 0), 0);

          const lastActivity = userActivities.length > 0 ? userActivities[0].created_at : null;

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

        const activeUsers = userStats.filter((us) => us.activitiesCount > 0).length;

        const usersByRole = {
          'super-admin': users.filter((u) => u.role === 'super-admin').length,
          admin: users.filter((u) => u.role === 'admin').length,
          manager: users.filter((u) => u.role === 'manager').length,
          sales_rep: users.filter((u) => u.role === 'sales_rep').length,
          data_entry: users.filter((u) => u.role === 'data_entry').length,
        };

        setStats({
          totalUsers: users.length,
          totalActivities: totalActivitiesCount,
          totalCompanies: companies.length,
          totalContacts: contacts.length,
          totalQuotes: quotes.length,
          activeUsers,
          usersByRole,
          recentActivities: activities.slice(0, 10),
          userStats,
          companies,
        });
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Failed to fetch admin dashboard data'));
        console.error('Error fetching admin dashboard:', err);
        throw err;
      } finally {
        setLoading(false);
      }
    });
  };

  useEffect(() => {
    fetchAdminDashboard();
  }, []);

  return { stats, loading, error, refetch: fetchAdminDashboard };
}

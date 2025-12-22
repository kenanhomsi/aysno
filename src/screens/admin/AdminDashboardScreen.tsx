import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
  TouchableOpacity,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTheme } from '../../state/ThemeContext';
import { useAdminDashboard } from '../../hooks/useAdminDashboard';
import { useAuth } from '../../hooks/useAuth';
import LeafletMap from '../../components/LeafletMap';

const { width } = Dimensions.get('window');

export default function AdminDashboardScreen() {
  const { stats, loading, error, refetch } = useAdminDashboard();
  const { appUser } = useAuth();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  // Only admins can access the admin dashboard
  const isAdmin = appUser?.role === 'admin';

  if (!isAdmin) {
    return (
      <ScreenShell>
        <View style={styles.errorContainer}>
          <View style={[styles.errorIconContainer, { backgroundColor: `${colors.error}15` }]}>
            <Ionicons name="lock-closed" size={48} color={colors.error} />
          </View>
          <Text style={[styles.errorText, { color: colors.textPrimary }]}>
            {t('adminDashboard.accessDenied')}
          </Text>
          <Text style={[styles.errorSubtext, { color: colors.textMuted }]}>
            {t('adminDashboard.adminOnly')}
          </Text>
        </View>
      </ScreenShell>
    );
  }

  if (loading) {
    return (
      <ScreenShell>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            {t('adminDashboard.loading')}
          </Text>
        </View>
      </ScreenShell>
    );
  }

  if (error || !stats) {
    return (
      <ScreenShell>
        <View style={styles.errorContainer}>
          <View style={[styles.errorIconContainer, { backgroundColor: `${colors.error}15` }]}>
            <Ionicons name="alert-circle" size={48} color={colors.error} />
          </View>
          <Text style={[styles.errorText, { color: colors.textPrimary }]}>
            {t('adminDashboard.error')}
          </Text>
          <Text style={[styles.errorSubtext, { color: colors.textMuted }]}>
            {error?.message || t('adminDashboard.errorMessage')}
          </Text>
        </View>
      </ScreenShell>
    );
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return t('adminDashboard.never');
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatTimeAgo = (dateString: string | null) => {
    if (!dateString) return t('adminDashboard.never');
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return t('adminDashboard.justNow');
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}${t('adminDashboard.minutesAgo')}`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}${t('adminDashboard.hoursAgo')}`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}${t('adminDashboard.daysAgo')}`;
    return formatDate(dateString);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'super-admin':
        return '#ef4444';
      case 'admin':
        return '#f59e0b';
      case 'manager':
        return '#3b82f6';
      case 'sales_rep':
        return '#10b981';
      default:
        return colors.textMuted;
    }
  };

  const getRoleGradient = (role: string): readonly [string, string] => {
    switch (role) {
      case 'super-admin':
        return ['#ef4444', '#dc2626'] as const;
      case 'admin':
        return ['#f59e0b', '#d97706'] as const;
      case 'manager':
        return ['#3b82f6', '#2563eb'] as const;
      case 'sales_rep':
        return ['#10b981', '#059669'] as const;
      default:
        return [colors.primary, colors.primaryDark || colors.primary] as const;
    }
  };

  const getRoleLabel = (role: string) => {
    return t(`adminDashboard.roles.${role}` as any);
  };

  const getActivityPercentage = (userStat: any) => {
    const maxActivities = Math.max(...stats.userStats.map((us) => us.activitiesCount), 1);
    return (userStat.activitiesCount / maxActivities) * 100;
  };

  const overallMetrics = [
    {
      label: t('adminDashboard.metrics.totalUsers'),
      value: stats.totalUsers,
      icon: 'people',
      color: '#6366f1',
      gradient: ['#6366f1', '#8b5cf6'] as const,
      bgGradient: ['rgba(99, 102, 241, 0.15)', 'rgba(139, 92, 246, 0.08)'] as const,
      trend: '+12%',
    },
    {
      label: t('adminDashboard.metrics.totalActivities'),
      value: stats.totalActivities,
      icon: 'checkmark-circle',
      color: '#10b981',
      gradient: ['#10b981', '#059669'] as const,
      bgGradient: ['rgba(16, 185, 129, 0.15)', 'rgba(5, 150, 105, 0.08)'] as const,
      trend: '+8%',
    },
    {
      label: t('adminDashboard.metrics.totalCompanies'),
      value: stats.totalCompanies,
      icon: 'business',
      color: '#3b82f6',
      gradient: ['#3b82f6', '#2563eb'] as const,
      bgGradient: ['rgba(59, 130, 246, 0.15)', 'rgba(37, 99, 235, 0.08)'] as const,
      trend: '+5%',
    },
    {
      label: t('adminDashboard.metrics.totalPipeline'),
      value: formatCurrency(stats.totalPipeline),
      icon: 'trending-up',
      color: '#f59e0b',
      gradient: ['#f59e0b', '#d97706'] as const,
      bgGradient: ['rgba(245, 158, 11, 0.15)', 'rgba(217, 119, 6, 0.08)'] as const,
      trend: '+23%',
    },
  ];

  return (
    <ScreenShell>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Enhanced Header with Quick Stats */}
        <FadeInUp style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.headerIconContainer}>
              <LinearGradient
                colors={['#6366f1', '#8b5cf6']}
                style={styles.headerIconGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Ionicons name="shield-checkmark" size={28} color="#ffffff" />
              </LinearGradient>
            </View>
            <View style={styles.headerTextContainer}>
              <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>
                {t('adminDashboard.title')}
              </Text>
              <Text style={[styles.pageSubtitle, { color: colors.textMuted }]}>
                {t('adminDashboard.subtitle')}
              </Text>
            </View>
          </View>

          {/* Quick Stats Row */}
          <View style={styles.quickStatsRow}>
            <View style={[styles.quickStatItem, { backgroundColor: `${colors.success}15` }]}>
              <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              <Text style={[styles.quickStatValue, { color: colors.textPrimary }]}>
                {stats.activeUsers}
              </Text>
              <Text style={[styles.quickStatLabel, { color: colors.textMuted }]}>
                {t('adminDashboard.activeUsers')}
              </Text>
            </View>
            <View style={[styles.quickStatItem, { backgroundColor: `${colors.info}15` }]}>
              <Ionicons name="trending-up" size={18} color={colors.info} />
              <Text style={[styles.quickStatValue, { color: colors.textPrimary }]}>
                {stats.totalQuotes}
              </Text>
              <Text style={[styles.quickStatLabel, { color: colors.textMuted }]}>
                {t('adminDashboard.quotes')}
              </Text>
            </View>
            <View style={[styles.quickStatItem, { backgroundColor: `${colors.warning}15` }]}>
              <Ionicons name="people" size={18} color={colors.warning} />
              <Text style={[styles.quickStatValue, { color: colors.textPrimary }]}>
                {stats.totalContacts}
              </Text>
              <Text style={[styles.quickStatLabel, { color: colors.textMuted }]}>
                {t('adminDashboard.contacts')}
              </Text>
            </View>
          </View>
        </FadeInUp>

        {/* Enhanced Overall Metrics */}
        <View style={styles.metricsGrid}>
          {overallMetrics.map((metric, index) => (
            <FadeInUp
              key={index}
              delay={80 * index}
              style={styles.metricCardWrapper}
            >
              <LinearGradient
                colors={metric.bgGradient}
                style={[
                  styles.metricCard,
                  {
                    borderColor: `${metric.color}20`,
                    ...Platform.select({
                      ios: {
                        shadowColor: metric.color,
                        shadowOffset: { width: 0, height: 8 },
                        shadowOpacity: 0.15,
                        shadowRadius: 12,
                      },
                      android: {
                        elevation: 6,
                      },
                    }),
                  },
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <View style={styles.metricCardContent}>
                  <View style={styles.metricHeader}>
                    <View style={[styles.metricIconContainer, { backgroundColor: `${metric.color}15` }]}>
                      <LinearGradient
                        colors={metric.gradient as any}
                        style={styles.metricIconGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                      >
                        <Ionicons name={metric.icon as any} size={28} color="#ffffff" />
                      </LinearGradient>
                    </View>
                    {metric.trend && (
                      <View style={[styles.trendBadge, { backgroundColor: `${colors.success}20` }]}>
                        <Ionicons name="arrow-up" size={12} color={colors.success} />
                        <Text style={[styles.trendText, { color: colors.success }]}>
                          {metric.trend}
                        </Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.metricTextContainer}>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                      {metric.label}
                    </Text>
                    <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
                      {metric.value}
                    </Text>
                  </View>
                </View>
              </LinearGradient>
            </FadeInUp>
          ))}
        </View>

        {/* Enhanced Map Section */}
        <FadeInUp style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionHeaderLeft}>
              <View style={[styles.sectionIconContainer, { backgroundColor: `${colors.primary}15` }]}>
                <Ionicons name="map-outline" size={20} color={colors.primary} />
              </View>
              <View>
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                  {t('adminDashboard.companiesMap')}
                </Text>
                <Text style={[styles.sectionSubtitle, { color: colors.textMuted }]}>
                  {t('adminDashboard.mapSubtitle')}
                </Text>
              </View>
            </View>
          </View>
          <View
            style={[
              styles.sectionBlock,
              {
                backgroundColor: colors.cardBg,
                borderColor: colors.cardBorder,
                padding: 0,
                overflow: 'hidden',
                ...Platform.select({
                  ios: {
                    shadowColor: colors.shadow,
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.1,
                    shadowRadius: 8,
                  },
                  android: {
                    elevation: 4,
                  },
                }),
              },
            ]}
          >
            <LeafletMap
              height={300}
              companies={stats.companies || []}
            />
            <View style={[styles.mapInfo, { backgroundColor: colors.cardBg }]}>
              <Text style={[styles.mapInfoText, { color: colors.textMuted }]}>
                {stats.companies ? stats.companies.filter(c => c.latitude && c.longitude).length : 0} {t('adminDashboard.companiesWithLocation')}
              </Text>
            </View>
          </View>
        </FadeInUp>

        {/* Enhanced Users by Role */}
        <FadeInUp style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionHeaderLeft}>
              <View style={[styles.sectionIconContainer, { backgroundColor: `${colors.primary}15` }]}>
                <Ionicons name="people-circle" size={20} color={colors.primary} />
              </View>
              <View>
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                  {t('adminDashboard.usersByRole')}
                </Text>
                <Text style={[styles.sectionSubtitle, { color: colors.textMuted }]}>
                  {stats.totalUsers} {t('adminDashboard.totalUsers')}
                </Text>
              </View>
            </View>
          </View>
          <View
            style={[
              styles.sectionBlock,
              {
                backgroundColor: colors.cardBg,
                borderColor: colors.cardBorder,
                ...Platform.select({
                  ios: {
                    shadowColor: colors.shadow,
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.1,
                    shadowRadius: 8,
                  },
                  android: {
                    elevation: 4,
                  },
                }),
              },
            ]}
          >
            <View style={styles.roleGrid}>
              {Object.entries(stats.usersByRole).map(([role, count]) => (
                <TouchableOpacity
                  key={role}
                  activeOpacity={0.7}
                  style={styles.roleCard}
                >
                  <LinearGradient
                    colors={getRoleGradient(role) as any}
                    style={styles.roleCardGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Ionicons
                      name={role === 'super-admin' ? 'shield' : role === 'admin' ? 'shield-checkmark' : role === 'manager' ? 'person-circle' : 'person'}
                      size={24}
                      color="#ffffff"
                    />
                    <Text style={styles.roleCardLabel}>
                      {getRoleLabel(role)}
                    </Text>
                    <Text style={styles.roleCardCount}>
                      {count}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </FadeInUp>

        {/* Enhanced User Statistics */}
        <FadeInUp style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionHeaderLeft}>
              <View style={[styles.sectionIconContainer, { backgroundColor: `${colors.primary}15` }]}>
                <Ionicons name="stats-chart" size={20} color={colors.primary} />
              </View>
              <View>
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                  {t('adminDashboard.userStatistics')}
                </Text>
                <Text style={[styles.sectionSubtitle, { color: colors.textMuted }]}>
                  {stats.userStats.length} {t('adminDashboard.users')}
                </Text>
              </View>
            </View>
          </View>
          {stats.userStats.length === 0 ? (
            <View
              style={[
                styles.sectionBlock,
                {
                  backgroundColor: colors.cardBg,
                  borderColor: colors.cardBorder,
                },
              ]}
            >
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                {t('adminDashboard.noUsers')}
              </Text>
            </View>
          ) : (
            stats.userStats.map((userStat, index) => {
              const activityPercentage = getActivityPercentage(userStat);
              return (
                <FadeInUp
                  key={userStat.user.id}
                  delay={50 * index}
                  style={styles.userCardWrapper}
                >
                  <View
                    style={[
                      styles.userCard,
                      {
                        backgroundColor: colors.cardBg,
                        borderColor: colors.cardBorder,
                        ...Platform.select({
                          ios: {
                            shadowColor: colors.shadow,
                            shadowOffset: { width: 0, height: 4 },
                            shadowOpacity: 0.1,
                            shadowRadius: 8,
                          },
                          android: {
                            elevation: 4,
                          },
                        }),
                      },
                    ]}
                  >
                    {/* User Header with Gradient */}
                    <LinearGradient
                      colors={[`${getRoleColor(userStat.user.role)}15`, 'transparent']}
                      style={styles.userHeaderGradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                    >
                      <View style={styles.userHeader}>
                        <View style={styles.userInfo}>
                          <LinearGradient
                            colors={getRoleGradient(userStat.user.role) as any}
                            style={styles.userAvatarGradient}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                          >
                            <Ionicons
                              name="person"
                              size={24}
                              color="#ffffff"
                            />
                          </LinearGradient>
                          <View style={styles.userDetails}>
                            <Text style={[styles.userName, { color: colors.textPrimary }]}>
                              {userStat.user.full_name}
                            </Text>
                            <View style={styles.userRoleRow}>
                              <View
                                style={[
                                  styles.roleTag,
                                  { backgroundColor: `${getRoleColor(userStat.user.role)}20` },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.roleTagText,
                                    { color: getRoleColor(userStat.user.role) },
                                  ]}
                                >
                                  {getRoleLabel(userStat.user.role)}
                                </Text>
                              </View>
                              <Text style={[styles.userJoinDate, { color: colors.textMuted }]}>
                                {t('adminDashboard.joined')} {formatDate(userStat.user.created_at)}
                              </Text>
                            </View>
                          </View>
                        </View>
                      </View>
                    </LinearGradient>

                    {/* Activity Progress Bar */}
                    <View style={styles.progressSection}>
                      <View style={styles.progressHeader}>
                        <Text style={[styles.progressLabel, { color: colors.textMuted }]}>
                          {t('adminDashboard.activityLevel')}
                        </Text>
                        <Text style={[styles.progressValue, { color: colors.textPrimary }]}>
                          {userStat.activitiesCount} {t('adminDashboard.activities')}
                        </Text>
                      </View>
                      <View style={[styles.progressBarContainer, { backgroundColor: `${colors.primary}10` }]}>
                        <LinearGradient
                          colors={getRoleGradient(userStat.user.role) as any}
                          style={[styles.progressBarFill, { width: `${Math.min(activityPercentage, 100)}%` }]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                        />
                      </View>
                    </View>

                    {/* User Stats Grid */}
                    <View style={styles.userStatsGrid}>
                      <View style={styles.userStatItem}>
                        <View style={[styles.userStatIconContainer, { backgroundColor: `${colors.success}15` }]}>
                          <Ionicons
                            name="checkmark-circle"
                            size={20}
                            color={colors.success}
                          />
                        </View>
                        <View style={styles.userStatContent}>
                          <Text style={[styles.userStatValue, { color: colors.textPrimary }]}>
                            {userStat.activitiesCount}
                          </Text>
                          <Text style={[styles.userStatLabel, { color: colors.textMuted }]}>
                            {t('adminDashboard.activities')}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.userStatItem}>
                        <View style={[styles.userStatIconContainer, { backgroundColor: `${colors.info}15` }]}>
                          <Ionicons name="business" size={20} color={colors.info} />
                        </View>
                        <View style={styles.userStatContent}>
                          <Text style={[styles.userStatValue, { color: colors.textPrimary }]}>
                            {userStat.companiesCount}
                          </Text>
                          <Text style={[styles.userStatLabel, { color: colors.textMuted }]}>
                            {t('adminDashboard.companies')}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.userStatItem}>
                        <View style={[styles.userStatIconContainer, { backgroundColor: `${colors.primary}15` }]}>
                          <Ionicons name="people" size={20} color={colors.primary} />
                        </View>
                        <View style={styles.userStatContent}>
                          <Text style={[styles.userStatValue, { color: colors.textPrimary }]}>
                            {userStat.contactsCount}
                          </Text>
                          <Text style={[styles.userStatLabel, { color: colors.textMuted }]}>
                            {t('adminDashboard.contacts')}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.userStatItem}>
                        <View style={[styles.userStatIconContainer, { backgroundColor: `${colors.warning}15` }]}>
                          <Ionicons name="trending-up" size={20} color={colors.warning} />
                        </View>
                        <View style={styles.userStatContent}>
                          <Text style={[styles.userStatValue, { color: colors.textPrimary }]}>
                            {userStat.opportunitiesCount}
                          </Text>
                          <Text style={[styles.userStatLabel, { color: colors.textMuted }]}>
                            {t('adminDashboard.opportunities')}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Performance Metrics */}
                    <View style={styles.userPerformanceRow}>
                      <View style={styles.performanceItem}>
                        <View style={styles.performanceIconContainer}>
                          <Ionicons name="cash" size={18} color={colors.success} />
                        </View>
                        <View style={styles.performanceContent}>
                          <Text style={[styles.performanceLabel, { color: colors.textMuted }]}>
                            {t('adminDashboard.pipeline')}
                          </Text>
                          <Text style={[styles.performanceValue, { color: colors.success }]}>
                            {formatCurrency(userStat.totalPipeline)}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.performanceItem}>
                        <View style={styles.performanceIconContainer}>
                          <Ionicons name="time" size={18} color={colors.info} />
                        </View>
                        <View style={styles.performanceContent}>
                          <Text style={[styles.performanceLabel, { color: colors.textMuted }]}>
                            {t('adminDashboard.lastActivity')}
                          </Text>
                          <Text style={[styles.performanceValue, { color: colors.textPrimary }]}>
                            {formatTimeAgo(userStat.lastActivityDate)}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </FadeInUp>
              );
            })
          )}
        </FadeInUp>

        {/* Enhanced Recent Activities */}
        {stats.recentActivities.length > 0 && (
          <FadeInUp style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderLeft}>
                <View style={[styles.sectionIconContainer, { backgroundColor: `${colors.primary}15` }]}>
                  <Ionicons name="time-outline" size={20} color={colors.primary} />
                </View>
                <View>
                  <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                    {t('adminDashboard.recentActivities')}
                  </Text>
                  <Text style={[styles.sectionSubtitle, { color: colors.textMuted }]}>
                    {stats.recentActivities.length} {t('adminDashboard.recentItems')}
                  </Text>
                </View>
              </View>
            </View>
            <View
              style={[
                styles.sectionBlock,
                {
                  backgroundColor: colors.cardBg,
                  borderColor: colors.cardBorder,
                  ...Platform.select({
                    ios: {
                      shadowColor: colors.shadow,
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.1,
                      shadowRadius: 8,
                    },
                    android: {
                      elevation: 4,
                    },
                  }),
                },
              ]}
            >
              {stats.recentActivities.map((activity, index) => (
                <View
                  key={activity.id}
                  style={[
                    styles.activityItem,
                    index < stats.recentActivities.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.cardBorder,
                    },
                  ]}
                >
                  <View style={[
                    styles.activityIconContainer,
                    {
                      backgroundColor:
                        activity.status === 'completed'
                          ? `${colors.success}15`
                          : `${colors.warning}15`,
                    },
                  ]}>
                    <Ionicons
                      name={activity.status === 'completed' ? 'checkmark-circle' : 'time'}
                      size={20}
                      color={activity.status === 'completed' ? colors.success : colors.warning}
                    />
                  </View>
                  <View style={styles.activityContent}>
                    <Text style={[styles.activitySubject, { color: colors.textPrimary }]}>
                      {activity.subject}
                    </Text>
                    <Text style={[styles.activityDate, { color: colors.textMuted }]}>
                      {formatTimeAgo(activity.created_at)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.activityStatus,
                      {
                        backgroundColor:
                          activity.status === 'completed'
                            ? `${colors.success}15`
                            : `${colors.warning}15`,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.activityStatusText,
                        {
                          color:
                            activity.status === 'completed' ? colors.success : colors.warning,
                        },
                      ]}
                    >
                      {activity.status}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </FadeInUp>
        )}
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingBottom: 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 16,
  },
  errorIconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  errorSubtext: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  header: {
    marginBottom: 28,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 20,
  },
  quickStatsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  quickStatItem: {
    flex: 1,
    padding: 12,
    borderRadius: 16,
    alignItems: 'center',
    gap: 6,
  },
  quickStatValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  quickStatLabel: {
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'center',
  },
  headerIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 20,
    overflow: 'hidden',
  },
  headerIconGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextContainer: {
    flex: 1,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  pageSubtitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 28,
  },
  metricCardWrapper: {
    width: (width - 48) / 2,
    marginBottom: 12,
  },
  metricCard: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    minHeight: 140,
  },
  metricCardContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  trendText: {
    fontSize: 11,
    fontWeight: '700',
  },
  metricIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    overflow: 'hidden',
  },
  metricIconGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricTextContainer: {
    gap: 4,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metricValue: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -1,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  sectionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: 2,
  },
  sectionSubtitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  sectionBlock: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
  },
  roleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  roleCard: {
    flex: 1,
    minWidth: (width - 80) / 2,
    borderRadius: 16,
    overflow: 'hidden',
  },
  roleCardGradient: {
    padding: 16,
    alignItems: 'center',
    gap: 8,
  },
  roleCardLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  roleCardCount: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
  },
  userCardWrapper: {
    marginBottom: 16,
  },
  userCard: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  userHeaderGradient: {
    padding: 20,
  },
  userHeader: {
    marginBottom: 0,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  userAvatarGradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  userRoleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  roleTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  roleTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  userJoinDate: {
    fontSize: 12,
    fontWeight: '500',
  },
  progressSection: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  progressValue: {
    fontSize: 12,
    fontWeight: '700',
  },
  progressBarContainer: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  userStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  userStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: (width - 104) / 2,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.02)',
  },
  userStatIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userStatContent: {
    flex: 1,
    gap: 2,
  },
  userStatValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  userStatLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  userPerformanceRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  performanceItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.02)',
  },
  performanceIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  performanceContent: {
    flex: 1,
    gap: 2,
  },
  performanceLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  performanceValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  activityIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityContent: {
    flex: 1,
    gap: 4,
  },
  activitySubject: {
    fontSize: 14,
    fontWeight: '600',
  },
  activityDate: {
    fontSize: 12,
    fontWeight: '500',
  },
  activityStatus: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  activityStatusText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    padding: 20,
    fontWeight: '500',
  },
  mapInfo: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  mapInfoText: {
    fontSize: 12,
    fontWeight: '500',
  },
});

import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Platform, TouchableOpacity, Dimensions, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTheme } from '../../state/ThemeContext';
import { useAdminDashboard } from '../../hooks/useAdminDashboard';
import { useAuth } from '../../hooks/useAuth';
import LeafletMap from '../../components/LeafletMap';
import { ACCENT } from '../../styles/designSystem';

const { width } = Dimensions.get('window');

// Skeleton components
const SkeletonMetricCard = ({ colors }: { colors: any }) => (
  <View style={[styles.metricCard, { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08` }]}>
    <View style={[styles.skeletonIcon, { backgroundColor: colors.cardBorder }]} />
    <View style={[styles.skeletonLabel, { backgroundColor: colors.cardBorder }]} />
    <View style={[styles.skeletonValue, { backgroundColor: colors.cardBorder }]} />
  </View>
);

export default function AdminDashboardScreen() {
  const { stats, loading = true, error, refetch } = useAdminDashboard();
  const { appUser } = useAuth();
  const { t } = useTranslation();
  const navigation = useNavigation<any>();
  const { colors, isDark } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => { setRefreshing(true); await refetch(); setRefreshing(false); };
  const isAdmin = appUser?.role === 'admin' || appUser?.role === 'super-admin';

  if (!isAdmin) {
    return (
      <ScreenShell>
        <View style={styles.accessDeniedContainer}>
          <View style={[styles.accessDeniedCard, { backgroundColor: colors.cardBg, borderColor: `${ACCENT.rose}20` }]}>
            <LinearGradient colors={[`${ACCENT.rose}20`, `${ACCENT.rose}10`]} style={styles.accessDeniedIcon}>
              <Ionicons name="lock-closed" size={40} color={ACCENT.rose} />
            </LinearGradient>
            <Text style={[styles.accessDeniedTitle, { color: colors.textPrimary }]}>{t('adminDashboard.accessDenied')}</Text>
            <Text style={[styles.accessDeniedText, { color: colors.textMuted }]}>{t('adminDashboard.adminOnly')}</Text>
          </View>
        </View>
      </ScreenShell>
    );
  }

  // Loading
  if (loading) {
    return (
      <ScreenShell>
        <FadeInUp style={styles.header}>
          <View style={styles.headerRow}>
            <View style={styles.headerIconWrapper}>
              <LinearGradient colors={[ACCENT.violet, ACCENT.violetDark]} style={styles.headerIconGradient}><Ionicons name="shield-checkmark" size={22} color="#ffffff" /></LinearGradient>
            </View>
            <View style={styles.headerTextContainer}>
              <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>{t('adminDashboard.title')}</Text>
              <Text style={[styles.pageSubtitle, { color: colors.textMuted }]}>{t('adminDashboard.subtitle')}</Text>
            </View>
          </View>
        </FadeInUp>
        <View style={styles.metricsGrid}>
          {[...Array(3)].map((_, i) => (<FadeInUp key={i} delay={80 * i} style={styles.metricCardWrapper}><SkeletonMetricCard colors={colors} /></FadeInUp>))}
        </View>
      </ScreenShell>
    );
  }

  // Error
  if (error || !stats) {
    return (
      <ScreenShell>
        <View style={styles.accessDeniedContainer}>
          <View style={[styles.accessDeniedCard, { backgroundColor: colors.cardBg, borderColor: `${ACCENT.rose}20` }]}>
            <LinearGradient colors={[`${ACCENT.rose}20`, `${ACCENT.rose}10`]} style={styles.accessDeniedIcon}>
              <Ionicons name="alert-circle" size={40} color={ACCENT.rose} />
            </LinearGradient>
            <Text style={[styles.accessDeniedTitle, { color: colors.textPrimary }]}>{t('adminDashboard.error')}</Text>
            <Text style={[styles.accessDeniedText, { color: colors.textMuted }]}>{error?.message || t('adminDashboard.errorMessage')}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={refetch}><LinearGradient colors={[ACCENT.teal, ACCENT.tealDark]} style={styles.retryGradient}><Text style={styles.retryText}>{t('common.retry')}</Text></LinearGradient></TouchableOpacity>
          </View>
        </View>
      </ScreenShell>
    );
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return t('adminDashboard.never');
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatTimeAgo = (dateString: string | null) => {
    if (!dateString) return t('adminDashboard.never');
    const diff = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
    if (diff < 60) return t('adminDashboard.justNow');
    if (diff < 3600) return t('adminDashboard.minutesAgo', { count: Math.floor(diff / 60) });
    if (diff < 86400) return t('adminDashboard.hoursAgo', { count: Math.floor(diff / 3600) });
    if (diff < 604800) return t('adminDashboard.daysAgo', { count: Math.floor(diff / 86400) });
    return formatDate(dateString);
  };

  const formatCurrency = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'SAR', minimumFractionDigits: 0 }).format(Number(amount) || 0);

  const getRoleGradient = (role: string): readonly [string, string] => {
    switch (role) {
      case 'super-admin': return ACCENT.gradientRose;
      case 'admin': return ACCENT.gradientAmber;
      case 'manager': return ACCENT.gradientSky;
      case 'sales_rep': return ACCENT.gradientEmerald;
      default: return ACCENT.gradientTeal;
    }
  };

  const getRoleLabel = (role: string) => t(`adminDashboard.roles.${role}` as any);
  const getActivityPercentage = (userStat: any) => ((userStat.activitiesCount / Math.max(...stats.userStats.map((us) => us.activitiesCount), 1)) * 100);

  const overallMetrics = [
    { label: t('adminDashboard.metrics.totalUsers'), value: stats.totalUsers, icon: 'people', gradient: ACCENT.gradientViolet },
    { label: t('adminDashboard.metrics.totalActivities'), value: stats.totalActivities, icon: 'checkmark-circle', gradient: ACCENT.gradientEmerald },
    { label: t('adminDashboard.metrics.totalCompanies'), value: stats.totalCompanies, icon: 'business', gradient: ACCENT.gradientSky },
  ];

  return (
    <ScreenShell>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}>
        {/* Header */}
        <FadeInUp style={styles.header}>
          <View style={styles.headerRow}>
            <View style={styles.headerIconWrapper}>
              <LinearGradient colors={[ACCENT.violet, ACCENT.violetDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.headerIconGradient}>
                <Ionicons name="shield-checkmark" size={22} color="#ffffff" />
              </LinearGradient>
              <LinearGradient colors={[ACCENT.violet, ACCENT.violetDark]} style={styles.headerIconGlow} />
            </View>
            <View style={styles.headerTextContainer}>
              <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>{t('adminDashboard.title')}</Text>
              <View style={styles.headerSubtitleRow}>
                <View style={[styles.onlineDot, { backgroundColor: ACCENT.emerald }]} />
                <Text style={[styles.pageSubtitle, { color: colors.textMuted }]}>{t('adminDashboard.subtitle')}</Text>
              </View>
            </View>
          </View>
          {/* Quick Stats */}
          <View style={styles.quickStatsRow}>
            <View style={[styles.quickStatItem, { backgroundColor: `${ACCENT.emerald}12` }]}>
              <Ionicons name="checkmark-circle" size={16} color={ACCENT.emerald} />
              <Text style={[styles.quickStatValue, { color: colors.textPrimary }]}>{stats.activeUsers}</Text>
              <Text style={[styles.quickStatLabel, { color: colors.textMuted }]}>{t('adminDashboard.activeUsers')}</Text>
            </View>
            <View style={[styles.quickStatItem, { backgroundColor: `${ACCENT.sky}12` }]}>
              <Ionicons name="trending-up" size={16} color={ACCENT.sky} />
              <Text style={[styles.quickStatValue, { color: colors.textPrimary }]}>{stats.totalQuotes}</Text>
              <Text style={[styles.quickStatLabel, { color: colors.textMuted }]}>{t('adminDashboard.quotes')}</Text>
            </View>
            <View style={[styles.quickStatItem, { backgroundColor: `${ACCENT.amber}12` }]}>
              <Ionicons name="people" size={16} color={ACCENT.amber} />
              <Text style={[styles.quickStatValue, { color: colors.textPrimary }]}>{stats.totalContacts}</Text>
              <Text style={[styles.quickStatLabel, { color: colors.textMuted }]}>{t('adminDashboard.contacts')}</Text>
            </View>
          </View>
        </FadeInUp>

        {/* Metrics Grid */}
        <View style={styles.metricsGrid}>
          {overallMetrics.map((metric, index) => (
            <FadeInUp key={index} delay={80 * index} style={styles.metricCardWrapper}>
              <View style={[styles.metricCard, { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08` }]}>
                <View style={[styles.metricCardAccent, { backgroundColor: metric.gradient[0] }]} />
                <View style={styles.metricCardContent}>
                  <LinearGradient colors={[`${metric.gradient[0]}20`, `${metric.gradient[1]}10`]} style={styles.metricIconContainer}>
                    <Ionicons name={metric.icon as any} size={24} color={metric.gradient[0]} />
                  </LinearGradient>
                  <Text style={[styles.metricLabel, { color: colors.textMuted }]}>{metric.label}</Text>
                  <Text style={[styles.metricValue, { color: colors.textPrimary }]}>{metric.value}</Text>
                </View>
              </View>
            </FadeInUp>
          ))}
        </View>

        {/* Map Section */}
        <FadeInUp style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <LinearGradient colors={[`${ACCENT.teal}20`, `${ACCENT.teal}10`]} style={styles.sectionIcon}><Ionicons name="map" size={16} color={ACCENT.teal} /></LinearGradient>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('adminDashboard.companiesMap')}</Text>
          </View>
          <View style={[styles.mapCard, { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08` }]}>
            <LeafletMap height={260} companies={stats.companies || []} />
            <View style={[styles.mapInfo, { borderTopColor: `${colors.textPrimary}08` }]}>
              <Text style={[styles.mapInfoText, { color: colors.textMuted }]}>{stats.companies?.filter(c => c.latitude && c.longitude).length || 0} {t('adminDashboard.companiesWithLocation')}</Text>
            </View>
          </View>
        </FadeInUp>

        {/* Users by Role */}
        <FadeInUp style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <LinearGradient colors={[`${ACCENT.violet}20`, `${ACCENT.violet}10`]} style={styles.sectionIcon}><Ionicons name="people-circle" size={16} color={ACCENT.violet} /></LinearGradient>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('adminDashboard.usersByRole')}</Text>
          </View>
          <View style={styles.roleGrid}>
            {Object.entries(stats.usersByRole).map(([role, count]) => (
              <TouchableOpacity key={role} activeOpacity={0.8} style={styles.roleCard}>
                <LinearGradient colors={getRoleGradient(role)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.roleCardGradient}>
                  <Ionicons name={role === 'super-admin' ? 'shield' : role === 'admin' ? 'shield-checkmark' : role === 'manager' ? 'person-circle' : 'person'} size={20} color="#ffffff" />
                  <Text style={styles.roleCardLabel}>{getRoleLabel(role)}</Text>
                  <Text style={styles.roleCardCount}>{count}</Text>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </View>
        </FadeInUp>

        {/* User Statistics */}
        <FadeInUp style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <LinearGradient colors={[`${ACCENT.emerald}20`, `${ACCENT.emerald}10`]} style={styles.sectionIcon}><Ionicons name="stats-chart" size={16} color={ACCENT.emerald} /></LinearGradient>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('adminDashboard.userStatistics')}</Text>
          </View>
          {stats.userStats.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08` }]}>
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>{t('adminDashboard.noUsers')}</Text>
            </View>
          ) : (
            stats.userStats.map((userStat, index) => (
              <FadeInUp key={userStat.user.id} delay={50 * index}>
                <View style={[styles.userCard, { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08` }]}>
                  <View style={[styles.userCardAccent, { backgroundColor: getRoleGradient(userStat.user.role)[0] }]} />
                  <View style={styles.userCardContent}>
                    <View style={styles.userHeader}>
                      <LinearGradient colors={getRoleGradient(userStat.user.role)} style={styles.userAvatar}><Ionicons name="person" size={20} color="#ffffff" /></LinearGradient>
                      <View style={styles.userInfo}>
                        <Text style={[styles.userName, { color: colors.textPrimary }]}>{userStat.user.full_name}</Text>
                        <View style={styles.userMetaRow}>
                          <View style={[styles.roleTag, { backgroundColor: `${getRoleGradient(userStat.user.role)[0]}15` }]}><Text style={[styles.roleTagText, { color: getRoleGradient(userStat.user.role)[0] }]}>{getRoleLabel(userStat.user.role)}</Text></View>
                          <Text style={[styles.userDate, { color: colors.textMuted }]}>{formatDate(userStat.user.created_at)}</Text>
                        </View>
                      </View>
                    </View>
                    <View style={styles.progressSection}>
                      <View style={styles.progressHeader}><Text style={[styles.progressLabel, { color: colors.textMuted }]}>{t('adminDashboard.activityLevel')}</Text><Text style={[styles.progressValue, { color: colors.textPrimary }]}>{userStat.activitiesCount}</Text></View>
                      <View style={[styles.progressBar, { backgroundColor: `${colors.textPrimary}10` }]}><LinearGradient colors={getRoleGradient(userStat.user.role)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.progressFill, { width: `${Math.min(getActivityPercentage(userStat), 100)}%` }]} /></View>
                    </View>
                    <View style={styles.userStats}>
                      <View style={[styles.userStatItem, { backgroundColor: `${ACCENT.emerald}08` }]}><Ionicons name="checkmark-circle" size={16} color={ACCENT.emerald} /><Text style={[styles.userStatValue, { color: colors.textPrimary }]}>{userStat.activitiesCount}</Text><Text style={[styles.userStatLabel, { color: colors.textMuted }]}>Activities</Text></View>
                      <View style={[styles.userStatItem, { backgroundColor: `${ACCENT.sky}08` }]}><Ionicons name="business" size={16} color={ACCENT.sky} /><Text style={[styles.userStatValue, { color: colors.textPrimary }]}>{userStat.companiesCount}</Text><Text style={[styles.userStatLabel, { color: colors.textMuted }]}>Companies</Text></View>
                      <View style={[styles.userStatItem, { backgroundColor: `${ACCENT.violet}08` }]}><Ionicons name="people" size={16} color={ACCENT.violet} /><Text style={[styles.userStatValue, { color: colors.textPrimary }]}>{userStat.contactsCount}</Text><Text style={[styles.userStatLabel, { color: colors.textMuted }]}>Contacts</Text></View>
                    </View>
                    <View style={[styles.userPerformance, { borderTopColor: `${colors.textPrimary}08` }]}>
                      <View style={styles.performanceItem}><Ionicons name="cash" size={16} color={ACCENT.emerald} /><View><Text style={[styles.performanceLabel, { color: colors.textMuted }]}>{t('adminDashboard.pipeline')}</Text><Text style={[styles.performanceValue, { color: ACCENT.emerald }]}>{formatCurrency(userStat.totalPipeline)}</Text></View></View>
                      <View style={styles.performanceItem}><Ionicons name="time" size={16} color={ACCENT.sky} /><View><Text style={[styles.performanceLabel, { color: colors.textMuted }]}>{t('adminDashboard.lastActivity')}</Text><Text style={[styles.performanceValue, { color: colors.textPrimary }]}>{formatTimeAgo(userStat.lastActivityDate)}</Text></View></View>
                    </View>
                  </View>
                </View>
              </FadeInUp>
            ))
          )}
        </FadeInUp>

        {/* Recent Activities */}
        {stats.recentActivities.length > 0 && (
          <FadeInUp style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <LinearGradient colors={[`${ACCENT.amber}20`, `${ACCENT.amber}10`]} style={styles.sectionIcon}><Ionicons name="time" size={16} color={ACCENT.amber} /></LinearGradient>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('adminDashboard.recentActivities')}</Text>
            </View>
            <View style={[styles.activitiesCard, { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08` }]}>
              {stats.recentActivities.map((activity, index) => (
                <View key={activity.id} style={[styles.activityItem, index < stats.recentActivities.length - 1 && { borderBottomWidth: 1, borderBottomColor: `${colors.textPrimary}08` }]}>
                  <View style={[styles.activityIcon, { backgroundColor: activity.status === 'completed' ? `${ACCENT.emerald}15` : `${ACCENT.amber}15` }]}><Ionicons name={activity.status === 'completed' ? 'checkmark-circle' : 'time'} size={18} color={activity.status === 'completed' ? ACCENT.emerald : ACCENT.amber} /></View>
                  <View style={styles.activityContent}><Text style={[styles.activitySubject, { color: colors.textPrimary }]}>{activity.subject}</Text><Text style={[styles.activityDate, { color: colors.textMuted }]}>{formatTimeAgo(activity.created_at)}</Text></View>
                  <View style={[styles.activityStatus, { backgroundColor: activity.status === 'completed' ? `${ACCENT.emerald}15` : `${ACCENT.amber}15` }]}><Text style={[styles.activityStatusText, { color: activity.status === 'completed' ? ACCENT.emerald : ACCENT.amber }]}>{activity.status}</Text></View>
                </View>
              ))}
            </View>
          </FadeInUp>
        )}

        {/* Admin Tools */}
        <FadeInUp style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <LinearGradient colors={[`${ACCENT.teal}20`, `${ACCENT.teal}10`]} style={styles.sectionIcon}><Ionicons name="settings" size={16} color={ACCENT.teal} /></LinearGradient>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Admin Tools</Text>
          </View>
          <View style={styles.toolsGrid}>
            <TouchableOpacity style={styles.toolCard} onPress={() => navigation.navigate('Users')} activeOpacity={0.85}>
              <LinearGradient colors={ACCENT.gradientEmerald} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.toolGradient}>
                <View style={styles.toolIconBg}><Ionicons name="people" size={22} color="#ffffff" /></View>
                <View style={styles.toolText}><Text style={styles.toolTitle}>{t('adminDashboard.tools.usersTitle')}</Text><Text style={styles.toolSubtitle}>{t('adminDashboard.tools.usersSubtitle')}</Text></View>
                <Ionicons name="chevron-forward" size={18} color="#ffffff" />
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity style={styles.toolCard} onPress={() => navigation.navigate('AuditLogs')} activeOpacity={0.85}>
              <LinearGradient colors={ACCENT.gradientViolet} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.toolGradient}>
                <View style={styles.toolIconBg}><Ionicons name="document-text" size={22} color="#ffffff" /></View>
                <View style={styles.toolText}><Text style={styles.toolTitle}>{t('adminDashboard.tools.auditLogsTitle')}</Text><Text style={styles.toolSubtitle}>{t('adminDashboard.tools.auditLogsSubtitle')}</Text></View>
                <Ionicons name="chevron-forward" size={18} color="#ffffff" />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </FadeInUp>
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 24, paddingHorizontal: 16 },
  header: { marginBottom: 20 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  headerIconWrapper: { position: 'relative' },
  headerIconGradient: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  headerIconGlow: { position: 'absolute', top: 5, left: 5, right: 5, bottom: -5, borderRadius: 14, opacity: 0.25, zIndex: -1 },
  headerTextContainer: { flex: 1, gap: 2 },
  headerSubtitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  onlineDot: { width: 6, height: 6, borderRadius: 3 },
  pageTitle: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  pageSubtitle: { fontSize: 13, fontWeight: '500' },
  quickStatsRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  quickStatItem: { flex: 1, padding: 12, borderRadius: 14, alignItems: 'center', gap: 4 },
  quickStatValue: { fontSize: 18, fontWeight: '800' },
  quickStatLabel: { fontSize: 10, fontWeight: '500', textAlign: 'center' },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  metricCardWrapper: { width: (width - 50) / 2 },
  metricCard: { borderRadius: 18, borderWidth: 1, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 10 }, android: { elevation: 3 } }) },
  metricCardAccent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  metricCardContent: { padding: 16, paddingLeft: 18 },
  metricIconContainer: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  metricLabel: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 4 },
  metricValue: { fontSize: 26, fontWeight: '800', letterSpacing: -0.8 },
  skeletonIcon: { width: 44, height: 44, borderRadius: 12, marginBottom: 12 },
  skeletonLabel: { width: '60%', height: 10, borderRadius: 5, marginBottom: 8 },
  skeletonValue: { width: '40%', height: 24, borderRadius: 8 },
  section: { marginBottom: 20 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  sectionIcon: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '700', letterSpacing: -0.3 },
  mapCard: { borderRadius: 18, borderWidth: 1, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 10 }, android: { elevation: 3 } }) },
  mapInfo: { paddingVertical: 12, paddingHorizontal: 16, borderTopWidth: 1 },
  mapInfoText: { fontSize: 12, fontWeight: '500' },
  roleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  roleCard: { width: (width - 50) / 2, borderRadius: 14, overflow: 'hidden' },
  roleCardGradient: { padding: 14, alignItems: 'center', gap: 6 },
  roleCardLabel: { fontSize: 10, fontWeight: '700', color: '#ffffff', textTransform: 'uppercase', letterSpacing: 0.4 },
  roleCardCount: { fontSize: 24, fontWeight: '800', color: '#ffffff' },
  emptyCard: { padding: 24, borderRadius: 18, borderWidth: 1, alignItems: 'center' },
  emptyText: { fontSize: 14 },
  userCard: { borderRadius: 18, borderWidth: 1, marginBottom: 12, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 10 }, android: { elevation: 3 } }) },
  userCardAccent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  userCardContent: { paddingLeft: 18, paddingRight: 16, paddingVertical: 16 },
  userHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  userAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  userInfo: { flex: 1, gap: 4 },
  userName: { fontSize: 15, fontWeight: '700' },
  userMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  roleTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  roleTagText: { fontSize: 10, fontWeight: '700' },
  userDate: { fontSize: 11 },
  progressSection: { marginBottom: 14, gap: 6 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  progressLabel: { fontSize: 11, fontWeight: '500' },
  progressValue: { fontSize: 11, fontWeight: '700' },
  progressBar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  userStats: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  userStatItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10, borderRadius: 10 },
  userStatValue: { fontSize: 14, fontWeight: '700' },
  userStatLabel: { fontSize: 9, fontWeight: '500' },
  userPerformance: { flexDirection: 'row', gap: 16, paddingTop: 14, borderTopWidth: 1 },
  performanceItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  performanceLabel: { fontSize: 10, fontWeight: '500' },
  performanceValue: { fontSize: 13, fontWeight: '700' },
  activitiesCard: { borderRadius: 18, borderWidth: 1, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 10 }, android: { elevation: 3 } }) },
  activityItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  activityIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  activityContent: { flex: 1, gap: 2 },
  activitySubject: { fontSize: 13, fontWeight: '600' },
  activityDate: { fontSize: 11 },
  activityStatus: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  activityStatusText: { fontSize: 10, fontWeight: '700', textTransform: 'capitalize' },
  toolsGrid: { gap: 10 },
  toolCard: { borderRadius: 14, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#14b8a6', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 }, android: { elevation: 4 } }) },
  toolGradient: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  toolIconBg: { width: 44, height: 44, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  toolText: { flex: 1, gap: 2 },
  toolTitle: { fontSize: 15, fontWeight: '700', color: '#ffffff' },
  toolSubtitle: { fontSize: 11, color: 'rgba(255,255,255,0.8)' },
  accessDeniedContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  accessDeniedCard: { width: '100%', maxWidth: 340, padding: 32, borderRadius: 24, borderWidth: 1, alignItems: 'center' },
  accessDeniedIcon: { width: 80, height: 80, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  accessDeniedTitle: { fontSize: 20, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  accessDeniedText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  retryButton: { marginTop: 20, borderRadius: 12, overflow: 'hidden' },
  retryGradient: { paddingHorizontal: 24, paddingVertical: 12 },
  retryText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
});

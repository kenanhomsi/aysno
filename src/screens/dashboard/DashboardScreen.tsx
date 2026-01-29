import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Platform, RefreshControl, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTheme } from '../../state/ThemeContext';
import { useDashboardStatsQuery } from '../../queries/dashboard/queries';
import { useCompaniesForMapQuery } from '../../queries/companies/queries';
import LeafletMap from '../../components/LeafletMap';
import { ACCENT } from '../../styles/designSystem';
import { Company } from '../../types/database';

// Skeleton Stat Card
const SkeletonStatCard = ({ colors }: { colors: any }) => (
  <View style={[styles.metricCard, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
    <View style={[styles.skeletonIcon, { backgroundColor: colors.cardBorder }]} />
    <View style={[styles.skeletonLabel, { backgroundColor: colors.cardBorder }]} />
    <View style={[styles.skeletonValue, { backgroundColor: colors.cardBorder }]} />
    <View style={[styles.skeletonHint, { backgroundColor: colors.cardBorder }]} />
  </View>
);

export default function DashboardScreen() {
  const { data: stats, isLoading: statsLoading, error: statsError, refetch: refetchStats } = useDashboardStatsQuery();
  const { data: companiesForMap = [], isLoading: companiesLoading, error: companiesError, refetch: refetchCompanies } = useCompaniesForMapQuery();
  const loading = statsLoading || companiesLoading;
  const error = statsError || companiesError;
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchStats(), refetchCompanies()]);
    } catch (err) {
      console.error('Error refreshing dashboard:', err);
    } finally {
      setRefreshing(false);
    }
  };

  // Convert map data to full Company[] format for LeafletMap component
  // LeafletMap expects Company[] but we only fetch minimal data for map
  const companies: Company[] = companiesForMap.map((c) => ({
    ...c,
    industry: null,
    size_label: null,
    website: null,
    phone: null,
    email: null,
    owner_id: null,
    status: 'prospect',
    source: null,
    created_at: '',
    updated_at: '',
  }));

  const totalCustomers = stats?.contacts ?? 0;
  const totalCompanies = stats?.companies ?? 0;
  const totalQuotes = stats?.quotes ?? 0;
  const acceptedQuotes = stats?.acceptedQuotes ?? 0;

  const metricCards = [
    { label: t('dashboard.customersLabel'), value: totalCustomers, hint: t('dashboard.customersHint'), icon: 'people', gradient: ACCENT.gradientViolet },
    { label: t('dashboard.companiesLabel'), value: totalCompanies, hint: t('dashboard.companiesHint'), icon: 'business', gradient: ACCENT.gradientTeal },
    { label: t('dashboard.quotesLabel'), value: totalQuotes, hint: t('dashboard.quotesHint', { value: acceptedQuotes }), icon: 'document-text', gradient: ACCENT.gradientAmber },
  ];

  // Error state - only show if we have a critical error for stats (main data) and no data
  // If only companiesForMap fails, we can still show the dashboard without the map
  if (statsError && !loading && !stats) {
    return (
      <ScreenShell>
        <View style={styles.errorContainer}>
          <View style={[styles.errorCard, { backgroundColor: colors.cardBg, borderColor: `${ACCENT.rose}20` }]}>
            <LinearGradient colors={[`${ACCENT.rose}20`, `${ACCENT.rose}10`]} style={styles.errorIcon}>
              <Ionicons name="alert-circle" size={40} color={ACCENT.rose} />
            </LinearGradient>
            <Text style={[styles.errorTitle, { color: colors.textPrimary }]}>{t('common.error', { defaultValue: 'Error' })}</Text>
            <Text style={[styles.errorText, { color: colors.textMuted }]}>
              {statsError instanceof Error ? statsError.message : t('common.errorMessage', { defaultValue: 'Failed to load dashboard data' })}
            </Text>
            <TouchableOpacity style={styles.retryButton} onPress={onRefresh}>
              <LinearGradient colors={[ACCENT.teal, ACCENT.tealDark]} style={styles.retryGradient}>
                <Text style={styles.retryText}>{t('common.retry', { defaultValue: 'Retry' })}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </ScreenShell>
    );
  }

  // Loading state
  if (loading) {
    return (
      <ScreenShell>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <FadeInUp style={styles.header}>
            <View style={styles.headerRow}>
              <View style={styles.headerIconWrapper}>
                <LinearGradient colors={[ACCENT.teal, ACCENT.tealDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.headerIconGradient}>
                  <Ionicons name="grid" size={22} color="#ffffff" />
                </LinearGradient>
                <LinearGradient colors={[ACCENT.teal, ACCENT.tealDark]} style={styles.headerIconGlow} />
              </View>
              <View style={styles.headerTextContainer}>
                <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>{t('dashboard.title')}</Text>
                <View style={styles.headerSubtitleRow}>
                  <View style={[styles.onlineDot, { backgroundColor: ACCENT.emerald }]} />
                  <Text style={[styles.pageSubtitle, { color: colors.textMuted }]}>{t('dashboard.subtitle')}</Text>
                </View>
              </View>
            </View>
          </FadeInUp>

          <View style={styles.metricsGrid}>
            {[...Array(3)].map((_, index) => (
              <FadeInUp key={index} delay={80 * index} style={styles.metricCardWrapper}>
                <SkeletonStatCard colors={colors} />
              </FadeInUp>
            ))}
          </View>
        </ScrollView>
      </ScreenShell>
    );
  }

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
        {/* Header */}
        <FadeInUp style={styles.header}>
          <View style={styles.headerRow}>
            <View style={styles.headerIconWrapper}>
              <LinearGradient colors={[ACCENT.teal, ACCENT.tealDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.headerIconGradient}>
                <Ionicons name="grid" size={22} color="#ffffff" />
              </LinearGradient>
              <LinearGradient colors={[ACCENT.teal, ACCENT.tealDark]} style={styles.headerIconGlow} />
            </View>
            <View style={styles.headerTextContainer}>
              <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>{t('dashboard.title')}</Text>
              <View style={styles.headerSubtitleRow}>
                <View style={[styles.onlineDot, { backgroundColor: ACCENT.emerald }]} />
                <Text style={[styles.pageSubtitle, { color: colors.textMuted }]}>{t('dashboard.subtitle')}</Text>
              </View>
            </View>
          </View>
        </FadeInUp>

        {/* Metrics Grid */}
        <View style={styles.metricsGrid}>
          {(
            metricCards.map((card, index) => (
              <FadeInUp key={index} delay={80 * index} style={styles.metricCardWrapper}>
                <View style={[styles.metricCard, { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08`, ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 16 }, android: { elevation: 4 } }) }]}>
                  <View style={styles.metricCardAccent}>
                    <LinearGradient colors={card.gradient} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.metricAccentBar} />
                  </View>
                  <View style={styles.metricCardContent}>
                    <LinearGradient colors={[`${card.gradient[0]}20`, `${card.gradient[1]}12`]} style={styles.iconContainer}>
                      <Ionicons name={card.icon as any} size={22} color={card.gradient[0]} />
                    </LinearGradient>
                    <Text style={[styles.metricLabel, { color: colors.textMuted }]}>{card.label}</Text>
                    <Text style={[styles.metricValue, { color: colors.textPrimary }]}>{card.value.toLocaleString()}</Text>
                    <Text style={[styles.metricHint, { color: colors.textMuted }]}>{card.hint}</Text>
                  </View>
                </View>
              </FadeInUp>
            ))
          )}
        </View>

        {/* Customer Activity Section */}
        <FadeInUp style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <LinearGradient colors={[`${ACCENT.emerald}20`, `${ACCENT.teal}12`]} style={styles.sectionIcon}>
              <Ionicons name="people-circle" size={18} color={ACCENT.emerald} />
            </LinearGradient>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('dashboard.customerActivityTitle')}</Text>
          </View>
          <View style={[styles.sectionBlock, { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08`, ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12 }, android: { elevation: 3 } }) }]}>
            <View style={[styles.activityAccent, { backgroundColor: ACCENT.emerald }]} />
            <View style={styles.activityContent}>
              <View style={styles.activityRow}>
                <View style={[styles.activityBadge, { backgroundColor: `${ACCENT.emerald}15` }]}>
                  <Ionicons name="trending-up" size={16} color={ACCENT.emerald} />
                </View>
                <Text style={[styles.activityText, { color: colors.textPrimary }]}>{t('dashboard.customerActivityText', { customers: totalCustomers })}</Text>
              </View>
              <View style={styles.activityStats}>
                <View style={styles.activityStatItem}>
                  <Text style={[styles.activityStatValue, { color: colors.textPrimary }]}>{totalCompanies}</Text>
                  <Text style={[styles.activityStatLabel, { color: colors.textMuted }]}>Companies</Text>
                </View>
                <View style={[styles.activityStatDivider, { backgroundColor: colors.cardBorder }]} />
                <View style={styles.activityStatItem}>
                  <Text style={[styles.activityStatValue, { color: colors.textPrimary }]}>{totalCustomers}</Text>
                  <Text style={[styles.activityStatLabel, { color: colors.textMuted }]}>Contacts</Text>
                </View>
                <View style={[styles.activityStatDivider, { backgroundColor: colors.cardBorder }]} />
                <View style={styles.activityStatItem}>
                  <Text style={[styles.activityStatValue, { color: ACCENT.emerald }]}>{acceptedQuotes}</Text>
                  <Text style={[styles.activityStatLabel, { color: colors.textMuted }]}>Accepted</Text>
                </View>
              </View>
            </View>
          </View>
        </FadeInUp>

        {/* Map Section - Only show if we have companies data or no error */}
        {!companiesError && (
          <FadeInUp style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <LinearGradient colors={[`${ACCENT.teal}20`, `${ACCENT.sky}12`]} style={styles.sectionIcon}>
                <Ionicons name="location" size={18} color={ACCENT.teal} />
              </LinearGradient>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('dashboard.mapTitle')}</Text>
            </View>
            <View style={[styles.mapCard, { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08`, ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12 }, android: { elevation: 3 } }) }]}>
              <LeafletMap height={300} showUserLocation={true} companies={companies} />
            </View>
          </FadeInUp>
        )}
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 24, paddingHorizontal: 16 },
  header: { marginBottom: 24 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  headerIconWrapper: { position: 'relative' },
  headerIconGradient: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  headerIconGlow: { position: 'absolute', top: 5, left: 5, right: 5, bottom: -5, borderRadius: 14, opacity: 0.25, zIndex: -1 },
  headerTextContainer: { flex: 1, gap: 2 },
  headerSubtitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  onlineDot: { width: 6, height: 6, borderRadius: 3 },
  pageTitle: { fontSize: 26, fontWeight: '800', letterSpacing: -0.6 },
  pageSubtitle: { fontSize: 14, fontWeight: '500' },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  metricCardWrapper: { width: '47%' },
  metricCard: { borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  metricCardAccent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  metricAccentBar: { flex: 1, borderTopLeftRadius: 20, borderBottomLeftRadius: 20 },
  metricCardContent: { padding: 16, paddingLeft: 20 },
  iconContainer: { width: 46, height: 46, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  metricLabel: { fontSize: 11, fontWeight: '600', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  metricValue: { fontSize: 32, fontWeight: '800', marginBottom: 4, letterSpacing: -1 },
  metricHint: { fontSize: 11, lineHeight: 16 },
  skeletonIcon: { width: 46, height: 46, borderRadius: 13, marginBottom: 14 },
  skeletonLabel: { width: '60%', height: 10, borderRadius: 5, marginBottom: 8 },
  skeletonValue: { width: '40%', height: 28, borderRadius: 8, marginBottom: 8 },
  skeletonHint: { width: '80%', height: 10, borderRadius: 5 },
  section: { marginBottom: 20 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  sectionIcon: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 17, fontWeight: '700', letterSpacing: -0.3 },
  sectionBlock: { borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  activityAccent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  activityContent: { padding: 18, paddingLeft: 20 },
  activityRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  activityBadge: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  activityText: { fontSize: 14, fontWeight: '600', flex: 1, lineHeight: 20 },
  activityStats: { flexDirection: 'row', alignItems: 'center' },
  activityStatItem: { flex: 1, alignItems: 'center', gap: 2 },
  activityStatValue: { fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  activityStatLabel: { fontSize: 11, fontWeight: '500' },
  activityStatDivider: { width: 1, height: 32, marginHorizontal: 8 },
  mapCard: { borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  errorCard: { width: '100%', maxWidth: 340, padding: 32, borderRadius: 24, borderWidth: 1, alignItems: 'center' },
  errorIcon: { width: 80, height: 80, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  errorTitle: { fontSize: 20, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  errorText: { fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  retryButton: { borderRadius: 12, overflow: 'hidden' },
  retryGradient: { paddingHorizontal: 24, paddingVertical: 12 },
  retryText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
});

import React from 'react';
import { View, Text, StyleSheet, ScrollView, Platform, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTheme } from '../../state/ThemeContext';
import { useCompanies } from '../../hooks/useCompanies';
import { useContacts } from '../../hooks/useContacts';
import { useOpportunities } from '../../hooks/useOpportunities';
import { useQuotes } from '../../hooks/useQuotes';
import LeafletMap from '../../components/LeafletMap';

export default function DashboardScreen() {
  const { companies, loading: companiesLoading } = useCompanies();
  const { contacts, loading: contactsLoading } = useContacts();
  const { opportunities, loading: opportunitiesLoading } = useOpportunities();
  const { quotes, loading: quotesLoading } = useQuotes();
  
  const loading = companiesLoading || contactsLoading || opportunitiesLoading || quotesLoading;

  const { t } = useTranslation();
  const { colors } = useTheme();

  const totalPipeline = opportunities.reduce(
    (sum, o) => sum + (Number(o.amount) || 0),
    0
  );
  const openOpps = opportunities.filter((o) => o.status === 'open').length;
  const totalCustomers = contacts.length; // Using contacts as customers
  const totalCompanies = companies.length;
  const totalQuotes = quotes.length;
  const acceptedQuotes = quotes.filter((q) => q.status === 'accepted').length;

  const metricCards = [
    {
      label: t('dashboard.customersLabel'),
      value: totalCustomers,
      hint: t('dashboard.customersHint'),
      icon: 'people',
      color: colors.primary,
      gradient: [colors.primary, colors.primaryLight],
    },
    {
      label: t('dashboard.companiesLabel'),
      value: totalCompanies,
      hint: t('dashboard.companiesHint'),
      icon: 'business',
      color: colors.info,
      gradient: [colors.info, '#60a5fa'],
    },
    {
      label: t('dashboard.openOppsLabel'),
      value: openOpps,
      hint: t('dashboard.openOppsHint', { value: totalPipeline.toLocaleString() }),
      icon: 'trending-up',
      color: colors.success,
      gradient: [colors.success, '#34d399'],
    },
    {
      label: t('dashboard.quotesLabel'),
      value: totalQuotes,
      hint: t('dashboard.quotesHint', { value: acceptedQuotes }),
      icon: 'document-text',
      color: colors.warning,
      gradient: [colors.warning, '#fbbf24'],
    },
  ];

  if (loading) {
    return (
      <ScreenShell>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366f1" />
        </View>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <ScrollView 
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <FadeInUp style={styles.header}>
          <View>
            <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>
              {t('dashboard.title')}
            </Text>
            <Text style={[styles.pageSubtitle, { color: colors.textMuted }]}>
              {t('dashboard.subtitle')}
            </Text>
          </View>
        </FadeInUp>

        <View style={styles.metricsGrid}>
          {metricCards.map((card, index) => (
            <FadeInUp
              key={index}
              delay={80 * index}
              style={[
                styles.metricCard,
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
              <View style={[styles.iconContainer, { backgroundColor: `${card.color}15` }]}>
                <Ionicons name={card.icon as any} size={24} color={card.color} />
              </View>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                {card.label}
              </Text>
              <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
                {card.value}
              </Text>
              <Text style={[styles.metricHint, { color: colors.textMuted }]}>
                {card.hint}
              </Text>
            </FadeInUp>
          ))}
        </View>

        <FadeInUp style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            {t('dashboard.pipelineTitle')}
          </Text>
          <View
            style={[
              styles.sectionBlock,
              {
                backgroundColor: colors.cardBg,
                borderColor: colors.cardBorder,
                ...Platform.select({
                  ios: {
                    shadowColor: colors.shadow,
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.1,
                    shadowRadius: 6,
                  },
                  android: {
                    elevation: 3,
                  },
                }),
              },
            ]}
          >
            <View style={styles.sectionHeader}>
              <Ionicons name="trending-up" size={20} color={colors.primary} />
              <Text style={[styles.sectionBody, { color: colors.textPrimary }]}>
                {t('dashboard.pipelineText', {
                  open: openOpps,
                  companies: totalCompanies,
                  pipeline: totalPipeline.toLocaleString(),
                })}
              </Text>
            </View>
            <View style={[styles.progressBar, { backgroundColor: `${colors.primary}20` }]}>
              <LinearGradient
                colors={[colors.primary, colors.primaryLight]}
                style={[styles.progressFill, { width: `${Math.min((openOpps / 10) * 100, 100)}%` }]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              />
            </View>
          </View>
        </FadeInUp>

        <FadeInUp style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            {t('dashboard.customerActivityTitle')}
          </Text>
          <View
            style={[
              styles.sectionBlock,
              {
                backgroundColor: colors.cardBg,
                borderColor: colors.cardBorder,
                ...Platform.select({
                  ios: {
                    shadowColor: colors.shadow,
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.1,
                    shadowRadius: 6,
                  },
                  android: {
                    elevation: 3,
                  },
                }),
              },
            ]}
          >
            <View style={styles.sectionHeader}>
              <Ionicons name="people-circle" size={20} color={colors.success} />
              <Text style={[styles.sectionBody, { color: colors.textPrimary }]}>
                {t('dashboard.customerActivityText', {
                  customers: totalCustomers,
                })}
              </Text>
            </View>
          </View>
        </FadeInUp>

        <FadeInUp style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              {t('dashboard.mapTitle')}
            </Text>
            <View
              style={[
                styles.sectionBlock,
                styles.mapContainer,
                {
                  backgroundColor: colors.cardBg,
                  borderColor: colors.cardBorder,
                  ...Platform.select({
                    ios: {
                      shadowColor: colors.shadow,
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.1,
                      shadowRadius: 6,
                    },
                    android: {
                      elevation: 3,
                    },
                  }),
                },
              ]}
            >
            <LeafletMap height={300} showUserLocation={true} companies={companies} />
          </View>
        </FadeInUp>
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingBottom: 24,
  },
  header: {
    marginBottom: 24,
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
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  metricCard: {
    width: '47%',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metricValue: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 4,
    letterSpacing: -1,
  },
  metricHint: {
    fontSize: 11,
    lineHeight: 16,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
    letterSpacing: -0.3,
  },
  sectionBlock: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  sectionBody: {
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapContainer: {
    overflow: 'hidden',
    padding: 0,
  },
  map: {
    width: '100%',
    height: 300,
  },
  mapLoadingContainer: {
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  mapLoadingText: {
    marginTop: 12,
    fontSize: 14,
    textAlign: 'center',
  },
  mapErrorContainer: {
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  mapErrorText: {
    marginTop: 12,
    fontSize: 14,
    textAlign: 'center',
  },
});


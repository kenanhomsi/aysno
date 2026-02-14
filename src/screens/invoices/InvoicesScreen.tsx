import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useInvoicesQuery } from '../../queries/invoices/queries';
import { useCompaniesQuery } from '../../queries/companies/queries';
import { useContactsQuery } from '../../queries/contacts/queries';
import { InvoiceWithQuote } from '../../services/invoices';
import { Company, Contact } from '../../types/database';
import { formatDateDisplay } from '../../utils/dateHelpers';
import { useResponsive } from '../../utils/responsive';
import { ACCENT } from '../../styles/designSystem';
import { styles } from './styles';

function formatAmount(amount: number, currency: string): string {
  return `${Number(amount).toLocaleString()} ${currency}`;
}

export default function InvoicesScreen() {
  const {
    data: invoicesData,
    isLoading: loading,
    isFetchingNextPage: loadingMore,
    hasNextPage: hasMore,
    fetchNextPage,
    refetch,
  } = useInvoicesQuery();

  const invoices = invoicesData?.pages.flatMap((page) => page.data) ?? [];
  const totalCount = invoicesData?.pages[0]?.count ?? null;

  const { data: companiesData } = useCompaniesQuery();
  const companies = (companiesData?.pages.flatMap((page) => page.data) ?? []) as Company[];

  const { data: contactsData } = useContactsQuery();
  const contacts = (contactsData?.pages.flatMap((page) => page.data) ?? []) as Contact[];

  const companyById = useMemo(() => Object.fromEntries(companies.map((c) => [c.id, c])), [companies]);
  const contactById = useMemo(() => Object.fromEntries(contacts.map((c) => [c.id, c])), [contacts]);

  const [refreshing, setRefreshing] = useState(false);
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { isSmallScreen } = useResponsive();

  const getCompanyName = useCallback((companyId: string | null) => (companyId ? (companyById[companyId]?.name ?? '—') : '—'), [companyById]);
  const getContactName = useCallback((contactId: string | null) => {
    if (!contactId) return '—';
    const c = contactById[contactId];
    const first = c?.first_name ?? '';
    const last = c?.last_name ?? '';
    return [first, last].filter(Boolean).join(' ') || '—';
  }, [contactById]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleEndReached = () => {
    if (hasMore && !loadingMore) fetchNextPage();
  };

  if (loading && invoices.length === 0) {
    return (
      <ScreenShell>
        <View style={[styles.centered, { backgroundColor: colors.background }]}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>{t('common.loading')}</Text>
        </View>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.headerTitleRow}>
              <View style={styles.headerIconWrapper}>
                <LinearGradient
                  colors={[ACCENT.emerald, ACCENT.emeraldDark]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.headerIconGradient}
                >
                  <Ionicons name="receipt-outline" size={22} color="#ffffff" />
                </LinearGradient>
                <View style={[styles.headerIconGlow, { backgroundColor: ACCENT.emerald }]} />
              </View>
              <View style={styles.headerTitleContainer}>
                <Text style={[styles.title, { color: colors.textPrimary }]}>{t('invoices.title')}</Text>
                <View style={styles.headerSubtitle}>
                  <View style={[styles.onlineDot, { backgroundColor: ACCENT.emerald }]} />
                  <Text style={[styles.count, { color: colors.textMuted }]}>
                    {totalCount ?? invoices.length} {totalCount === 1 ? t('invoices.one') : t('invoices.many')}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* List */}
        {invoices.length === 0 ? (
          <View style={[styles.empty, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
            <Ionicons name="receipt-outline" size={48} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>{t('invoices.noInvoices')}</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>{t('invoices.noInvoicesHint')}</Text>
          </View>
        ) : (
          <FlatList
            data={invoices}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            onEndReached={handleEndReached}
            onEndReachedThreshold={0.3}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
            }
            ListHeaderComponent={
              !isSmallScreen && invoices.length > 0 ? (
                <View style={[styles.tableHeader, { borderBottomColor: colors.cardBorder }]}>
                  <Text style={[styles.tableHeaderText, { flex: 2, color: colors.textMuted }]}>{t('invoices.table.company')}</Text>
                  <Text style={[styles.tableHeaderText, { flex: 1, color: colors.textMuted }]}>{t('invoices.table.quoteDate')}</Text>
                  <Text style={[styles.tableHeaderText, { flex: 1, color: colors.textMuted }]}>{t('invoices.table.created')}</Text>
                  <Text style={[styles.tableHeaderText, { flex: 1, color: colors.textMuted, textAlign: 'right' }]}>{t('invoices.table.total')}</Text>
                </View>
              ) : null
            }
            ListFooterComponent={
              loadingMore ? (
                <View style={styles.footerLoader}>
                  <ActivityIndicator size="small" color={colors.primary} />
                </View>
              ) : null
            }
            renderItem={({ item }: { item: InvoiceWithQuote }) => {
              const q = item.quote;
              const companyName = q ? getCompanyName(q.company_id) : '—';
              const contactName = q ? getContactName(q.contact_id) : '—';
              const total = q?.total_amount ?? 0;
              const currency = q?.currency ?? 'SAR';
              const quoteDate = q?.quote_date ?? item.created_at;

              return (
                <FadeInUp key={item.id} delay={0}>
                  <View
                    style={[
                      isSmallScreen ? styles.mobileCard : styles.desktopRow,
                      {
                        backgroundColor: colors.cardBg,
                        borderColor: colors.cardBorder,
                      },
                    ]}
                  >
                    {isSmallScreen ? (
                      <>
                        <View style={[styles.mobileCardAccent, { backgroundColor: ACCENT.emerald }]} />
                        <View style={styles.mobileCardContent}>
                          <View style={styles.mobileCardRow}>
                            <LinearGradient
                              colors={[`${ACCENT.emerald}20`, `${ACCENT.emerald}12`]}
                              style={styles.mobileAvatar}
                            >
                              <Text style={[styles.mobileAvatarText, { color: ACCENT.emerald }]}>
                                {companyName.charAt(0).toUpperCase()}
                              </Text>
                            </LinearGradient>
                            <View style={styles.mobileInfo}>
                              <Text style={[styles.mobileName, { color: colors.textPrimary }]} numberOfLines={1}>
                                {companyName}
                              </Text>
                              <View style={styles.contactRow}>
                                <Ionicons name="person-outline" size={11} color={colors.textMuted} />
                                <Text style={[styles.contactText, { color: colors.textMuted }]} numberOfLines={1}>
                                  {contactName}
                                </Text>
                              </View>
                              <Text style={[styles.mobileAmount, { color: colors.textPrimary }]}>
                                {formatAmount(total, currency)}
                              </Text>
                              <Text style={[styles.mobileDate, { color: colors.textMuted }]}>
                                {formatDateDisplay(quoteDate)}
                              </Text>
                            </View>
                          </View>
                        </View>
                      </>
                    ) : (
                      <>
                        <View style={[styles.cardAccent, { backgroundColor: ACCENT.emerald }]} />
                        <View style={styles.desktopCompanyCell}>
                          <LinearGradient
                            colors={[`${ACCENT.emerald}20`, `${ACCENT.emerald}12`]}
                            style={styles.desktopCompanyInitial}
                          >
                            <Text style={[styles.desktopCompanyInitialText, { color: ACCENT.emerald }]}>
                              {companyName.charAt(0).toUpperCase()}
                            </Text>
                          </LinearGradient>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
                              {companyName}
                            </Text>
                            <View style={styles.contactRow}>
                              <Ionicons name="person-outline" size={11} color={colors.textMuted} />
                              <Text style={[styles.contactText, { color: colors.textMuted }]} numberOfLines={1}>
                                {contactName}
                              </Text>
                            </View>
                          </View>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.dateText, { color: colors.textSecondary }]}>
                            {formatDateDisplay(quoteDate)}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.dateText, { color: colors.textSecondary }]}>
                            {formatDateDisplay(item.created_at)}
                          </Text>
                        </View>
                        <View style={{ flex: 1, alignItems: 'flex-end' }}>
                          <Text style={[styles.amountText, { color: colors.textPrimary }]}>
                            {formatAmount(total, currency)}
                          </Text>
                        </View>
                      </>
                    )}
                  </View>
                </FadeInUp>
              );
            }}
          />
        )}
      </View>
    </ScreenShell>
  );
}

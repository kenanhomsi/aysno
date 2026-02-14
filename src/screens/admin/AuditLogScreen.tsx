import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, Platform, TouchableOpacity, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTheme } from '../../state/ThemeContext';
import { useAuditLogsQuery } from '../../queries/auditLogs/queries';
import { useAuth } from '../../hooks/useAuth';
import { supabase, isSupabaseConfigured } from '../../utils/supabase';
import { AppUser } from '../../types/database';
import { ACCENT } from '../../styles/designSystem';

const SkeletonCard = ({ colors }: { colors: any }) => (
  <View style={[styles.logCard, { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08` }]}>
    <View style={[styles.skeletonHeader, { backgroundColor: colors.cardBorder }]} />
    <View style={[styles.skeletonLine, { backgroundColor: colors.cardBorder, width: '80%' }]} />
    <View style={[styles.skeletonLine, { backgroundColor: colors.cardBorder, width: '50%' }]} />
  </View>
);

export default function AuditLogScreen() {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const { appUser } = useAuth();
  const { data: logsData, isLoading: loading, isFetchingNextPage: loadingMore, hasNextPage: hasMore, fetchNextPage, refetch, error: queryError } = useAuditLogsQuery();
  const logs = useMemo(() => logsData?.pages.flatMap(page => page.data) ?? [], [logsData]);
  const totalCount = logsData?.pages[0]?.count ?? null;
  const error = queryError as Error | null;
  const [refreshing, setRefreshing] = useState(false);
  const [userMap, setUserMap] = useState<Record<string, Pick<AppUser, 'id' | 'full_name' | 'role'>>>({});

  const isAdmin = appUser?.role === 'admin' || appUser?.role === 'super-admin';

  useEffect(() => {
    if (!isSupabaseConfigured || !logs.length) return;
    const fetchUsers = async () => {
      const userIds = [...new Set(logs.map((log) => log.actor_user_id).filter(Boolean))] as string[];
      if (userIds.length === 0) return;
      const { data: users } = await supabase.from('app_user').select('id, full_name, role').in('id', userIds);
      if (users) {
        const map: Record<string, Pick<AppUser, 'id' | 'full_name' | 'role'>> = {};
        users.forEach((user) => { map[user.id] = user; });
        setUserMap(map);
      }
    };
    fetchUsers().catch(() => null);
  }, [logs]);

  const onRefresh = async () => { setRefreshing(true); await refetch(); setRefreshing(false); };

  const formatDate = (dateString: string) => new Date(dateString).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const formatTimeAgo = (dateString: string) => {
    const diff = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
    if (diff < 60) return t('common.justNow');
    if (diff < 3600) return t('auditLogs.minutesAgo', { count: Math.floor(diff / 60) });
    if (diff < 86400) return t('auditLogs.hoursAgo', { count: Math.floor(diff / 3600) });
    if (diff < 604800) return t('auditLogs.daysAgo', { count: Math.floor(diff / 86400) });
    return formatDate(dateString);
  };

  const getActionIcon = (action: string) => {
    if (action.includes('.insert')) return 'add-circle';
    if (action.includes('.update')) return 'create';
    if (action.includes('.delete')) return 'trash';
    if (action.includes('auth.login')) return 'log-in';
    if (action.includes('auth.logout')) return 'log-out';
    return 'document-text';
  };

  const getActionGradient = (action: string): readonly [string, string] => {
    if (action.includes('.insert')) return ACCENT.gradientEmerald;
    if (action.includes('.update')) return ACCENT.gradientSky;
    if (action.includes('.delete')) return ACCENT.gradientRose;
    if (action.includes('auth.login')) return ACCENT.gradientEmerald;
    if (action.includes('auth.logout')) return ACCENT.gradientAmber;
    return ACCENT.gradientSlate;
  };

  const getEntityLabel = (tableName: string) => {
    switch (tableName) {
      case 'company': return t('auditLogs.entities.company');
      case 'contact': return t('auditLogs.entities.contact');
      case 'opportunity': return t('auditLogs.entities.opportunity');
      case 'quote': return t('auditLogs.entities.quote');
      case 'activity': return t('auditLogs.entities.activity');
      case 'product': return t('auditLogs.entities.product');
      default: return t('auditLogs.item');
    }
  };

  const getUserName = (userId: string | null) => !userId ? t('auditLogs.system') : userMap[userId]?.full_name || t('auditLogs.unknownUser');

  const extractKeyData = (row: any, tableName: string): string => {
    if (!row) return '';
    if (row.name) return row.name;
    if (row.title) return row.title;
    if (row.subject) return row.subject;
    if (row.first_name && row.last_name) return `${row.first_name} ${row.last_name}`;
    if (row.first_name) return row.first_name;
    if (row.full_name) return row.full_name;
    if (row.email) return row.email;
    if (tableName === 'quote' && row.id) return `Quote #${row.id.substring(0, 8)}`;
    return t('auditLogs.notAvailable');
  };

  const formatValue = (value: any): string => {
    if (value === null || value === undefined) return t('auditLogs.values.null');
    if (typeof value === 'boolean') return value ? t('auditLogs.values.yes') : t('auditLogs.values.no');
    if (typeof value === 'object') return JSON.stringify(value);
    if (typeof value === 'string' && value.length > 50) return value.substring(0, 50) + '...';
    return String(value);
  };

  const getChangedFields = (oldRow: any, newRow: any): Array<{ field: string; old: any; new: any }> => {
    if (!oldRow || !newRow) return [];
    const changes: Array<{ field: string; old: any; new: any }> = [];
    const allKeys = new Set([...Object.keys(oldRow), ...Object.keys(newRow)]);
    allKeys.forEach((key) => {
      if (['id', 'created_at', 'updated_at'].includes(key)) return;
      if (JSON.stringify(oldRow[key]) !== JSON.stringify(newRow[key])) changes.push({ field: key, old: oldRow[key], new: newRow[key] });
    });
    return changes;
  };

  if (!isAdmin) {
    return (
      <ScreenShell>
        <View style={styles.accessDeniedContainer}>
          <View style={[styles.accessDeniedCard, { backgroundColor: colors.cardBg, borderColor: `${ACCENT.rose}20` }]}>
            <LinearGradient colors={[`${ACCENT.rose}20`, `${ACCENT.rose}10`]} style={styles.accessDeniedIcon}>
              <Ionicons name="lock-closed" size={40} color={ACCENT.rose} />
            </LinearGradient>
            <Text style={[styles.accessDeniedTitle, { color: colors.textPrimary }]}>{t('auditLogs.accessDeniedTitle')}</Text>
            <Text style={[styles.accessDeniedText, { color: colors.textMuted }]}>{t('auditLogs.accessDeniedSubtitle')}</Text>
          </View>
        </View>
      </ScreenShell>
    );
  }

  if (error) {
    return (
      <ScreenShell>
        <View style={styles.accessDeniedContainer}>
          <View style={[styles.accessDeniedCard, { backgroundColor: colors.cardBg, borderColor: `${ACCENT.rose}20` }]}>
            <LinearGradient colors={[`${ACCENT.rose}20`, `${ACCENT.rose}10`]} style={styles.accessDeniedIcon}>
              <Ionicons name="alert-circle" size={40} color={ACCENT.rose} />
            </LinearGradient>
            <Text style={[styles.accessDeniedTitle, { color: colors.textPrimary }]}>{t('auditLogs.errorTitle')}</Text>
            <Text style={[styles.accessDeniedText, { color: colors.textMuted }]}>{error.message}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={refetch}><LinearGradient colors={[ACCENT.teal, ACCENT.tealDark]} style={styles.retryGradient}><Text style={styles.retryText}>{t('common.retry')}</Text></LinearGradient></TouchableOpacity>
          </View>
        </View>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      {/* Header */}
      <FadeInUp style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.headerIconWrapper}>
            <LinearGradient colors={[ACCENT.amber, ACCENT.amberDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.headerIconGradient}>
              <Ionicons name="document-text" size={20} color="#ffffff" />
            </LinearGradient>
            <LinearGradient colors={[ACCENT.amber, ACCENT.amberDark]} style={styles.headerIconGlow} />
          </View>
          <View style={styles.headerTextContainer}>
            <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>{t('auditLogs.title')}</Text>
            <View style={styles.headerSubtitleRow}>
              <View style={[styles.onlineDot, { backgroundColor: ACCENT.emerald }]} />
              <Text style={[styles.pageSubtitle, { color: colors.textMuted }]}>{t('auditLogs.count', { count: totalCount ?? logs.length })}</Text>
            </View>
          </View>
        </View>
      </FadeInUp>

      <FlatList
        data={logs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}
        onEndReached={() => { if (hasMore && !loadingMore && !loading) fetchNextPage(); }}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          loading ? (
            <View style={styles.skeletonContainer}>{[...Array(4)].map((_, i) => (<FadeInUp key={i} delay={i * 80}><SkeletonCard colors={colors} /></FadeInUp>))}</View>
          ) : (
            <View style={styles.emptyContainer}>
              <LinearGradient colors={[`${ACCENT.amber}20`, `${ACCENT.amber}10`]} style={styles.emptyIcon}><Ionicons name="document-outline" size={40} color={ACCENT.amber} /></LinearGradient>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>{t('auditLogs.emptyTitle')}</Text>
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>{t('auditLogs.emptySubtitle')}</Text>
            </View>
          )
        }
        ListFooterComponent={loadingMore ? <View style={styles.footerLoader}><LinearGradient colors={[ACCENT.teal, ACCENT.tealDark]} style={styles.footerLoaderGradient} /></View> : null}
        renderItem={({ item: log, index }) => (
          <FadeInUp key={log.id} delay={index * 30}>
            <View style={[styles.logCard, { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08` }]}>
              <View style={[styles.logAccent, { backgroundColor: getActionGradient(log.action)[0] }]} />
              <View style={styles.logContent}>
                {/* Header */}
                <View style={styles.logHeader}>
                  <View style={styles.logHeaderLeft}>
                    <LinearGradient colors={getActionGradient(log.action)} style={styles.actionIcon}><Ionicons name={getActionIcon(log.action) as any} size={16} color="#ffffff" /></LinearGradient>
                    <View style={styles.logHeaderText}>
                      <Text style={[styles.actionText, { color: colors.textPrimary }]}>{log.action}</Text>
                      <Text style={[styles.tableText, { color: colors.textMuted }]}>{log.table_name}</Text>
                    </View>
                  </View>
                  <Text style={[styles.timeText, { color: colors.textMuted }]}>{formatTimeAgo(log.created_at)}</Text>
                </View>

                {/* Actor */}
                <View style={styles.logMeta}>
                  <Ionicons name="person" size={12} color={colors.textMuted} />
                  <Text style={[styles.metaText, { color: colors.textMuted }]}>{getUserName(log.actor_user_id)}</Text>
                  {log.source && (<><Text style={[styles.metaDot, { color: colors.textMuted }]}>•</Text><Text style={[styles.metaText, { color: colors.textMuted }]}>{log.source}</Text></>)}
                </View>

                {/* Entity ID */}
                {log.entity_id && (
                  <View style={styles.logMeta}>
                    <Ionicons name="link" size={12} color={colors.textMuted} />
                    <Text style={[styles.metaText, { color: colors.textMuted }]}>{t('auditLogs.idLabel')}: {log.entity_id.substring(0, 8)}...</Text>
                  </View>
                )}

                {/* Insert Data */}
                {log.action.includes('.insert') && log.new_row && (
                  <View style={[styles.dataSection, { backgroundColor: `${ACCENT.emerald}08`, borderColor: `${ACCENT.emerald}20` }]}>
                    <View style={styles.dataSectionHeader}><Ionicons name="add-circle" size={14} color={ACCENT.emerald} /><Text style={[styles.dataSectionTitle, { color: ACCENT.emerald }]}>{t('auditLogs.created')}</Text></View>
                    <Text style={[styles.dataLabel, { color: colors.textMuted }]}>{getEntityLabel(log.table_name)}</Text>
                    <Text style={[styles.dataValue, { color: colors.textPrimary }]}>{extractKeyData(log.new_row, log.table_name)}</Text>
                  </View>
                )}

                {/* Update Data */}
                {log.action.includes('.update') && (log.old_row || log.new_row) && (
                  <View style={[styles.dataSection, { backgroundColor: `${ACCENT.sky}08`, borderColor: `${ACCENT.sky}20` }]}>
                    <View style={styles.dataSectionHeader}><Ionicons name="create" size={14} color={ACCENT.sky} /><Text style={[styles.dataSectionTitle, { color: ACCENT.sky }]}>{t('auditLogs.changes')}</Text></View>
                    {getChangedFields(log.old_row, log.new_row).length > 0 ? (
                      getChangedFields(log.old_row, log.new_row).slice(0, 3).map((change, idx) => (
                        <View key={idx} style={styles.changeItem}>
                          <Text style={[styles.changeField, { color: colors.textPrimary }]}>{change.field.replace(/_/g, ' ')}</Text>
                          <View style={styles.changeValues}>
                            <View style={[styles.changeValueBox, { backgroundColor: `${ACCENT.rose}12` }]}><Text style={[styles.changeValue, { color: ACCENT.rose }]} numberOfLines={1}>{formatValue(change.old)}</Text></View>
                            <Ionicons name="arrow-forward" size={12} color={colors.textMuted} />
                            <View style={[styles.changeValueBox, { backgroundColor: `${ACCENT.emerald}12` }]}><Text style={[styles.changeValue, { color: ACCENT.emerald }]} numberOfLines={1}>{formatValue(change.new)}</Text></View>
                          </View>
                        </View>
                      ))
                    ) : (
                      <Text style={[styles.dataValue, { color: colors.textPrimary }]}>{extractKeyData(log.new_row || log.old_row, log.table_name)}</Text>
                    )}
                  </View>
                )}

                {/* Delete Data */}
                {log.action.includes('.delete') && log.old_row && (
                  <View style={[styles.dataSection, { backgroundColor: `${ACCENT.rose}08`, borderColor: `${ACCENT.rose}20` }]}>
                    <View style={styles.dataSectionHeader}><Ionicons name="trash" size={14} color={ACCENT.rose} /><Text style={[styles.dataSectionTitle, { color: ACCENT.rose }]}>{t('auditLogs.deleted')}</Text></View>
                    <Text style={[styles.dataLabel, { color: colors.textMuted }]}>{getEntityLabel(log.table_name)}</Text>
                    <Text style={[styles.dataValue, { color: colors.textPrimary }]}>{extractKeyData(log.old_row, log.table_name)}</Text>
                  </View>
                )}

                {/* Timestamp */}
                <View style={[styles.logMeta, { marginTop: 12 }]}>
                  <Ionicons name="time-outline" size={12} color={colors.textMuted} />
                  <Text style={[styles.metaText, { color: colors.textMuted }]}>{formatDate(log.created_at)}</Text>
                </View>
              </View>
            </View>
          </FadeInUp>
        )}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 16, paddingHorizontal: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerIconWrapper: { position: 'relative' },
  headerIconGradient: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  headerIconGlow: { position: 'absolute', top: 4, left: 4, right: 4, bottom: -4, borderRadius: 13, opacity: 0.25, zIndex: -1 },
  headerTextContainer: { flex: 1, gap: 2 },
  headerSubtitleRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  onlineDot: { width: 5, height: 5, borderRadius: 3 },
  pageTitle: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  pageSubtitle: { fontSize: 12, fontWeight: '500' },
  listContent: { paddingBottom: 24, paddingHorizontal: 16, gap: 10 },
  skeletonContainer: { gap: 10 },
  logCard: { flexDirection: 'row', borderRadius: 16, borderWidth: 1, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.06, shadowRadius: 8 }, android: { elevation: 2 } }) },
  logAccent: { width: 4 },
  logContent: { flex: 1, padding: 14 },
  logHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  logHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  actionIcon: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  logHeaderText: { flex: 1, gap: 1 },
  actionText: { fontSize: 13, fontWeight: '700' },
  tableText: { fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.4 },
  timeText: { fontSize: 10, fontWeight: '500' },
  logMeta: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  metaText: { fontSize: 11 },
  metaDot: { fontSize: 11 },
  dataSection: { marginTop: 12, padding: 12, borderRadius: 10, borderWidth: 1, gap: 6 },
  dataSectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 },
  dataSectionTitle: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.3 },
  dataLabel: { fontSize: 10, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.3 },
  dataValue: { fontSize: 14, fontWeight: '700' },
  changeItem: { marginTop: 6, gap: 4 },
  changeField: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
  changeValues: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  changeValueBox: { flex: 1, padding: 6, borderRadius: 6 },
  changeValue: { fontSize: 11, fontWeight: '600' },
  skeletonHeader: { width: '40%', height: 32, borderRadius: 9, marginBottom: 12 },
  skeletonLine: { height: 12, borderRadius: 6, marginBottom: 8 },
  emptyContainer: { alignItems: 'center', paddingVertical: 48, gap: 12 },
  emptyIcon: { width: 72, height: 72, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
  emptyText: { fontSize: 13, textAlign: 'center', maxWidth: 260 },
  footerLoader: { paddingVertical: 20, alignItems: 'center' },
  footerLoaderGradient: { width: 40, height: 4, borderRadius: 2 },
  accessDeniedContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  accessDeniedCard: { width: '100%', maxWidth: 320, padding: 32, borderRadius: 24, borderWidth: 1, alignItems: 'center' },
  accessDeniedIcon: { width: 80, height: 80, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  accessDeniedTitle: { fontSize: 20, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  accessDeniedText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  retryButton: { marginTop: 20, borderRadius: 12, overflow: 'hidden' },
  retryGradient: { paddingHorizontal: 24, paddingVertical: 12 },
  retryText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
});

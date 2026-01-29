import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Platform, Animated, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useFocusEffect } from '@react-navigation/native';
import ScreenShell from '../../components/ScreenShell';
import { useTheme } from '../../state/ThemeContext';
import { useNotifications } from '../../context/NotificationContext';
import { Ionicons } from '@expo/vector-icons';

// Helper to get icon and color based on notification type
const getNotificationIcon = (type: string): keyof typeof Ionicons.glyphMap => {
  if (type.includes('contact')) return 'person-circle';
  if (type.includes('company')) return 'business';
  if (type.includes('opportunity')) return 'trending-up';
  if (type.includes('quote')) return 'document-text';
  if (type.includes('activity')) return 'checkmark-circle';
  return 'notifications';
};

const getNotificationColor = (type: string, isDark: boolean) => {
  // Better colors for both light and dark modes
  if (type.includes('contact')) return isDark ? '#34d399' : '#10b981';
  if (type.includes('company')) return isDark ? '#60a5fa' : '#3b82f6';
  if (type.includes('opportunity')) return isDark ? '#fbbf24' : '#f59e0b';
  if (type.includes('quote')) return isDark ? '#a78bfa' : '#8b5cf6';
  if (type.includes('activity')) return isDark ? '#f472b6' : '#ec4899';
  return isDark ? '#818cf8' : '#6366f1';
};

export default function NotificationsScreen() {
  const { colors, isDark } = useTheme();
  const { notifications, unreadCount, loading, loadingMore, hasMore, markAllRead, markRead, fetchMore, refetch } = useNotifications();
  const { t } = useTranslation();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  // useFocusEffect(
  //   React.useCallback(() => {
  //     refetch();
  //   }, [refetch])
  // );

  const formatTimeAgo = (date: string) => {
    const now = new Date();
    const then = new Date(date);
    const diff = Math.floor((now.getTime() - then.getTime()) / 1000);

    if (diff < 60) return t('notifications.justNow');
    if (diff < 3600) return t('notifications.minutesAgo', { count: Math.floor(diff / 60) });
    if (diff < 86400) return t('notifications.hoursAgo', { count: Math.floor(diff / 3600) });
    if (diff < 604800) return t('notifications.daysAgo', { count: Math.floor(diff / 86400) });
    return then.toLocaleDateString();
  };

  const filteredNotifications = filter === 'unread'
    ? notifications.filter(n => !n.read_at)
    : notifications;

  const groupNotificationsByDate = (notifs: typeof notifications) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const groups: { title: string; items: typeof notifications }[] = [];
    const todayItems: typeof notifications = [];
    const yesterdayItems: typeof notifications = [];
    const olderItems: typeof notifications = [];

    notifs.forEach(n => {
      const date = new Date(n.created_at);
      date.setHours(0, 0, 0, 0);

      if (date.getTime() === today.getTime()) {
        todayItems.push(n);
      } else if (date.getTime() === yesterday.getTime()) {
        yesterdayItems.push(n);
      } else {
        olderItems.push(n);
      }
    });

    if (todayItems.length > 0) groups.push({ title: t('notifications.today'), items: todayItems });
    if (yesterdayItems.length > 0) groups.push({ title: t('notifications.yesterday'), items: yesterdayItems });
    if (olderItems.length > 0) groups.push({ title: t('notifications.older'), items: olderItems });

    return groups;
  };

  const groups = groupNotificationsByDate(filteredNotifications);

  // Flatten groups into items with section headers
  type FlatItem = { type: 'header'; title: string } | { type: 'notification'; notification: typeof notifications[0] };
  const flatItems: FlatItem[] = [];
  groups.forEach((group) => {
    flatItems.push({ type: 'header', title: group.title });
    group.items.forEach((n) => {
      flatItems.push({ type: 'notification', notification: n });
    });
  });

  return (
    <ScreenShell>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{t('notifications.title')}</Text>
          {notifications.length > 0 && (
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {unreadCount > 0 ? `${unreadCount} ${t('notifications.unread')}` : t('notifications.allCaughtUp')}
            </Text>
          )}
        </View>
        {unreadCount > 0 && (
          <TouchableOpacity
            onPress={() => markAllRead()}
            style={[styles.pill, {
              borderColor: colors.primary,
              backgroundColor: isDark ? colors.primary + '20' : colors.primary + '10',
            }]}
            activeOpacity={0.7}
          >
            <Ionicons name="checkmark-done" size={16} color={colors.primary} />
            <Text style={[styles.pillText, { color: colors.primary }]}>{t('notifications.markAll')}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Tabs */}
      {notifications.length > 0 && (
        <View style={[styles.filterRow, { borderBottomColor: colors.cardBorder }]}>
          <TouchableOpacity
            style={[
              styles.filterTab,
              filter === 'all' && styles.filterTabActive,
              filter === 'all' && { borderBottomColor: colors.primary }
            ]}
            onPress={() => setFilter('all')}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.filterText,
              { color: filter === 'all' ? colors.primary : colors.textMuted }
            ]}>
              {t('notifications.filterAll')} ({notifications.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterTab,
              filter === 'unread' && styles.filterTabActive,
              filter === 'unread' && { borderBottomColor: colors.primary }
            ]}
            onPress={() => setFilter('unread')}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.filterText,
              { color: filter === 'unread' ? colors.primary : colors.textMuted }
            ]}>
              {t('notifications.filterUnread')} ({unreadCount})
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={flatItems}
        keyExtractor={(item, index) => item.type === 'header' ? `header-${item.title}` : item.notification.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        onEndReached={() => {
          if (hasMore && !loadingMore && !loading && filter === 'all') {
            fetchMore();
          }
        }}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyState}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : (
            <View style={styles.emptyState}>
              <View style={[
                styles.emptyIcon,
                {
                  backgroundColor: isDark ? colors.cardBg : colors.background,
                  borderWidth: 2,
                  borderColor: colors.cardBorder
                }
              ]}>
                <Ionicons
                  name={filter === 'unread' ? "checkmark-done-circle-outline" : "notifications-off-outline"}
                  size={52}
                  color={colors.textMuted}
                />
              </View>
              <Text style={[styles.emptyText, { color: colors.textPrimary }]}>
                {filter === 'unread' ? t('notifications.allCaughtUp') : t('notifications.empty')}
              </Text>
              <Text style={[styles.emptySubtext, { color: colors.textMuted }]}>
                {filter === 'unread'
                  ? t('notifications.noUnread')
                  : t('notifications.emptySubtitle')}
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          if (item.type === 'header') {
            return (
              <View style={[styles.sectionHeader, { backgroundColor: colors.background }]}>
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                  {item.title}
                </Text>
                <View style={[styles.sectionLine, { backgroundColor: colors.cardBorder }]} />
              </View>
            );
          }

          const n = item.notification;
          const iconName = getNotificationIcon(n.type);
          const iconColor = getNotificationColor(n.type, isDark);

          return (
            <TouchableOpacity
              style={[
                styles.card,
                {
                  backgroundColor: colors.cardBg,
                  borderColor: colors.cardBorder,
                  borderLeftWidth: 4,
                  borderLeftColor: n.read_at ? colors.cardBorder : iconColor,
                  ...Platform.select({
                    ios: {
                      shadowColor: isDark ? '#000' : colors.shadow,
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: isDark ? 0.3 : 0.08,
                      shadowRadius: 8,
                    },
                    android: {
                      elevation: n.read_at ? 1 : 3,
                    },
                  }),
                },
              ]}
              onPress={() => markRead(n.id)}
              activeOpacity={0.65}
            >
              <View style={styles.cardContent}>
                <View style={[
                  styles.iconContainer,
                  {
                    backgroundColor: isDark ? iconColor + '18' : iconColor + '12',
                    borderWidth: 1.5,
                    borderColor: isDark ? iconColor + '30' : iconColor + '20',
                  }
                ]}>
                  <Ionicons name={iconName} size={22} color={iconColor} />
                </View>

                <View style={styles.cardTextContainer}>
                  <View style={styles.cardHeader}>
                    <Text
                      style={[
                        styles.cardTitle,
                        {
                          color: colors.textPrimary,
                          fontWeight: n.read_at ? '600' : '700',
                        }
                      ]}
                      numberOfLines={1}
                    >
                      {n.title}
                    </Text>
                    {!n.read_at && (
                      <View style={[
                        styles.unreadDot,
                        {
                          backgroundColor: iconColor,
                          ...Platform.select({
                            ios: {
                              shadowColor: iconColor,
                              shadowOffset: { width: 0, height: 0 },
                              shadowOpacity: 0.5,
                              shadowRadius: 4,
                            },
                          })
                        }
                      ]} />
                    )}
                  </View>

                  <Text
                    style={[
                      styles.cardBody,
                      {
                        color: n.read_at ? colors.textMuted : colors.textSecondary,
                        fontWeight: n.read_at ? '400' : '500',
                      }
                    ]}
                    numberOfLines={2}
                  >
                    {n.body}
                  </Text>

                  <View style={styles.cardFooter}>
                    <Ionicons name="time-outline" size={12} color={colors.textMuted} />
                    <Text style={[styles.cardMeta, { color: colors.textMuted }]}>
                      {formatTimeAgo(n.created_at)}
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.8,
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 14,
    marginTop: 2,
    fontWeight: '500',
  },
  pill: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    ...Platform.select({
      ios: {
        shadowColor: '#6366f1',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  pillText: {
    fontWeight: '700',
    fontSize: 12,
  },
  filterRow: {
    flexDirection: 'row',
    marginBottom: 16,
    borderBottomWidth: 1,
    gap: 8,
  },
  filterTab: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  filterTabActive: {
    // Border color set dynamically
  },
  filterText: {
    fontSize: 14,
    fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 8,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionLine: {
    flex: 1,
    height: 1,
  },
  list: {
    gap: 10,
    paddingBottom: 40
  },
  card: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    marginBottom: 2,
  },
  cardContent: {
    flexDirection: 'row',
    gap: 14
  },
  iconContainer: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTextContainer: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 5,
  },
  cardTitle: {
    fontSize: 15.5,
    flex: 1,
    letterSpacing: -0.2,
  },
  cardBody: {
    fontSize: 13.5,
    lineHeight: 19,
    marginBottom: 7,
    letterSpacing: -0.1,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  cardMeta: {
    fontSize: 11.5,
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 999,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  emptyIcon: {
    width: 110,
    height: 110,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 10,
    letterSpacing: -0.3,
  },
  footerLoader: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  emptySubtext: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 21,
  },
});




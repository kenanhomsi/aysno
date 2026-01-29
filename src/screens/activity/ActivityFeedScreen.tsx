import React, { useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import ScreenShell from '../../components/ScreenShell';
import { useTheme } from '../../state/ThemeContext';
import { supabase, isSupabaseConfigured } from '../../utils/supabase';
import { useActivityEventsQuery } from '../../queries/activityEvents/queries';
import { queryKeys } from '../../queryKeys';

export default function ActivityFeedScreen() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();

  const {
    data: eventsData,
    isLoading: loading,
    isFetchingNextPage: loadingMore,
    hasNextPage: hasMore,
    fetchNextPage,
    refetch,
  } = useActivityEventsQuery();

  // Flatten pages from infinite query
  const events = eventsData?.pages.flatMap(page => page.data) ?? [];

  // Set up realtime subscription for activity events
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const channel = supabase
      .channel('activity_event_feed')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_event' }, () => {
        // Invalidate activity events query to refetch
        queryClient.invalidateQueries({ queryKey: queryKeys.activityEvents.all });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return (
    <ScreenShell>
      <Text style={[styles.title, { color: colors.textPrimary }]}>Activity Feed</Text>
      <FlatList
        data={events}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        onEndReached={() => {
          if (hasMore && !loadingMore && !loading) {
            fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : (
            <Text style={{ color: colors.textMuted }}>No activity yet</Text>
          )
        }
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : null
        }
        renderItem={({ item: e }) => (
          <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{e.title}</Text>
            {!!e.body && <Text style={[styles.cardBody, { color: colors.textMuted }]}>{e.body}</Text>}
            <Text style={[styles.cardMeta, { color: colors.textMuted }]}>
              {e.event_type} • {new Date(e.created_at).toLocaleString()}
            </Text>
          </View>
        )}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '800', marginBottom: 12 },
  list: { gap: 10, paddingBottom: 40 },
  card: { borderWidth: 1, borderRadius: 14, padding: 12 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  cardBody: { marginTop: 4, fontSize: 13 },
  cardMeta: { marginTop: 8, fontSize: 11 },
  emptyContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  footerLoader: {
    paddingVertical: 20,
    alignItems: 'center',
  },
});




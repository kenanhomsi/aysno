import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import ScreenShell from '../../components/ScreenShell';
import { useTheme } from '../../state/ThemeContext';
import { supabase, isSupabaseConfigured } from '../../utils/supabase';
import { ActivityEvent } from '../../types/database';

export default function ActivityFeedScreen() {
  const { colors } = useTheme();
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchEvents = async () => {
    if (!isSupabaseConfigured) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('activity_event')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      setEvents((data || []) as any);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents().catch(() => null);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const channel = supabase
      .channel('activity_event_feed')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_event' }, () => {
        fetchEvents().catch(() => null);
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <ScreenShell>
      <Text style={[styles.title, { color: colors.textPrimary }]}>Activity Feed</Text>
      <ScrollView contentContainerStyle={styles.list}>
        {loading && <Text style={{ color: colors.textMuted }}>Loading…</Text>}
        {!loading && events.length === 0 ? (
          <Text style={{ color: colors.textMuted }}>No activity yet</Text>
        ) : (
          events.map((e) => (
            <View key={e.id} style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{e.title}</Text>
              {!!e.body && <Text style={[styles.cardBody, { color: colors.textMuted }]}>{e.body}</Text>}
              <Text style={[styles.cardMeta, { color: colors.textMuted }]}>
                {e.event_type} • {new Date(e.created_at).toLocaleString()}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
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
});




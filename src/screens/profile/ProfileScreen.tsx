import React from 'react';
import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTheme } from '../../state/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { ACCENT } from '../../styles/designSystem';

interface ProfileScreenProps {
  navigation?: any;
}

export default function ProfileScreen({ navigation }: ProfileScreenProps) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language === 'ar' ? 'ar' : 'en';
  const { colors, mode, toggleTheme } = useTheme();
  const { user, appUser, signOut } = useAuth();

  const displayName = appUser?.full_name || user?.email?.split('@')[0] || 'User';
  const displayEmail = user?.email || 'user@example.com';
  const isAdmin = appUser?.role === 'admin' || appUser?.role === 'super-admin';

  const handleLogout = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Error during logout:', error);
      try { await signOut(); } catch (retryError) { console.error('Error during logout retry:', retryError); }
    }
  };

  return (
    <ScreenShell>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <FadeInUp style={styles.header}>
          <View style={styles.headerRow}>
            <View style={styles.headerIconWrapper}>
              <LinearGradient colors={[ACCENT.violet, ACCENT.violetDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.headerIconGradient}>
                <Ionicons name="person" size={22} color="#ffffff" />
              </LinearGradient>
              <LinearGradient colors={[ACCENT.violet, ACCENT.violetDark]} style={styles.headerIconGlow} />
            </View>
            <View style={styles.headerTextContainer}>
              <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>{t('profile.title')}</Text>
              <View style={styles.headerSubtitleRow}>
                <View style={[styles.onlineDot, { backgroundColor: ACCENT.emerald }]} />
                <Text style={[styles.pageSubtitle, { color: colors.textMuted }]}>{t('profile.subtitle')}</Text>
              </View>
            </View>
          </View>
        </FadeInUp>

        {/* Avatar Section */}
        <FadeInUp delay={50} style={styles.center}>
          <View style={styles.avatarWrapper}>
            <LinearGradient colors={[ACCENT.violet, ACCENT.teal]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.avatarGradientBorder}>
              <View style={[styles.avatarInner, { backgroundColor: colors.background }]}>
                <LinearGradient colors={[`${ACCENT.violet}30`, `${ACCENT.teal}20`]} style={styles.avatarGradient}>
                  <Image source={{ uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=8b5cf6&color=fff&size=128` }} style={styles.avatar} />
                </LinearGradient>
              </View>
            </LinearGradient>
            <View style={[styles.avatarBadge, { backgroundColor: ACCENT.emerald }]}>
              <Ionicons name="checkmark" size={12} color="#ffffff" />
            </View>
          </View>
          <Text style={[styles.name, { color: colors.textPrimary }]}>{displayName}</Text>
          <Text style={[styles.email, { color: colors.textMuted }]}>{displayEmail}</Text>
          {isAdmin && (
            <View style={[styles.roleBadge, { backgroundColor: `${ACCENT.amber}15` }]}>
              <Ionicons name="shield-checkmark" size={12} color={ACCENT.amber} />
              <Text style={[styles.roleBadgeText, { color: ACCENT.amber }]}>Administrator</Text>
            </View>
          )}
        </FadeInUp>

        {/* Account Info Section */}
        <FadeInUp delay={100} style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <LinearGradient colors={[`${ACCENT.violet}20`, `${ACCENT.teal}12`]} style={styles.sectionIcon}>
              <Ionicons name="person-circle" size={16} color={ACCENT.violet} />
            </LinearGradient>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('profile.preferences')}</Text>
          </View>
          <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08` }]}>
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <LinearGradient colors={[`${ACCENT.violet}15`, `${ACCENT.violet}08`]} style={styles.rowIcon}>
                  <Ionicons name="person" size={16} color={ACCENT.violet} />
                </LinearGradient>
                <Text style={[styles.label, { color: colors.textMuted }]}>{t('profile.name')}</Text>
              </View>
              <Text style={[styles.value, { color: colors.textPrimary }]}>{displayName}</Text>
            </View>
            <View style={[styles.divider, { backgroundColor: `${colors.textPrimary}08` }]} />
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <LinearGradient colors={[`${ACCENT.teal}15`, `${ACCENT.teal}08`]} style={styles.rowIcon}>
                  <Ionicons name="mail" size={16} color={ACCENT.teal} />
                </LinearGradient>
                <Text style={[styles.label, { color: colors.textMuted }]}>{t('profile.email')}</Text>
              </View>
              <Text style={[styles.value, { color: colors.textPrimary }]} numberOfLines={1}>{displayEmail}</Text>
            </View>
          </View>
        </FadeInUp>

        {/* Preferences Section */}
        <FadeInUp delay={150} style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <LinearGradient colors={[`${ACCENT.amber}20`, `${ACCENT.amber}12`]} style={styles.sectionIcon}>
              <Ionicons name="settings" size={16} color={ACCENT.amber} />
            </LinearGradient>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('profile.preferences')}</Text>
          </View>
          <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08` }]}>
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <LinearGradient colors={[`${ACCENT.amber}15`, `${ACCENT.amber}08`]} style={styles.rowIcon}>
                  <Ionicons name="language" size={16} color={ACCENT.amber} />
                </LinearGradient>
                <Text style={[styles.label, { color: colors.textMuted }]}>{t('common.language')}</Text>
              </View>
              <View style={styles.rowRight}>
                <Text style={[styles.value, { color: colors.textPrimary }]}>{currentLang === 'ar' ? t('common.arabic') : t('common.english')}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </View>
            </View>
            <View style={[styles.divider, { backgroundColor: `${colors.textPrimary}08` }]} />
            <TouchableOpacity style={styles.row} onPress={toggleTheme} activeOpacity={0.7}>
              <View style={styles.rowLeft}>
                <LinearGradient colors={mode === 'dark' ? [`${ACCENT.violet}15`, `${ACCENT.violet}08`] : [`${ACCENT.sky}15`, `${ACCENT.sky}08`]} style={styles.rowIcon}>
                  <Ionicons name={mode === 'dark' ? 'moon' : 'sunny'} size={16} color={mode === 'dark' ? ACCENT.violet : ACCENT.sky} />
                </LinearGradient>
                <Text style={[styles.label, { color: colors.textMuted }]}>{t('common.theme')}</Text>
              </View>
              <View style={styles.rowRight}>
                <Text style={[styles.value, { color: colors.textPrimary }]}>{mode === 'dark' ? t('common.dark') : t('common.light')}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </View>
            </TouchableOpacity>
          </View>
        </FadeInUp>

        {/* Admin Tools Section */}
        {isAdmin && (
          <FadeInUp delay={200} style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <LinearGradient colors={[`${ACCENT.rose}20`, `${ACCENT.rose}12`]} style={styles.sectionIcon}>
                <Ionicons name="shield-checkmark" size={16} color={ACCENT.rose} />
              </LinearGradient>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('profile.adminTools')}</Text>
            </View>
            <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08` }]}>
              <TouchableOpacity style={styles.row} activeOpacity={0.75} onPress={() => navigation?.navigate('AdminDashboard')}>
                <View style={styles.rowLeft}>
                  <LinearGradient colors={[`${ACCENT.teal}15`, `${ACCENT.teal}08`]} style={styles.rowIcon}>
                    <Ionicons name="shield-checkmark" size={16} color={ACCENT.teal} />
                  </LinearGradient>
                  <Text style={[styles.label, { color: colors.textMuted }]}>{t('profile.adminLinks.dashboard')}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </TouchableOpacity>
              <View style={[styles.divider, { backgroundColor: `${colors.textPrimary}08` }]} />
              <TouchableOpacity style={styles.row} activeOpacity={0.75} onPress={() => navigation?.navigate('Users')}>
                <View style={styles.rowLeft}>
                  <LinearGradient colors={[`${ACCENT.sky}15`, `${ACCENT.sky}08`]} style={styles.rowIcon}>
                    <Ionicons name="people" size={16} color={ACCENT.sky} />
                  </LinearGradient>
                  <Text style={[styles.label, { color: colors.textMuted }]}>{t('profile.adminLinks.users')}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </TouchableOpacity>
              <View style={[styles.divider, { backgroundColor: `${colors.textPrimary}08` }]} />
              <TouchableOpacity style={styles.row} activeOpacity={0.75} onPress={() => navigation?.navigate('AuditLogs')}>
                <View style={styles.rowLeft}>
                  <LinearGradient colors={[`${ACCENT.amber}15`, `${ACCENT.amber}08`]} style={styles.rowIcon}>
                    <Ionicons name="document-text" size={16} color={ACCENT.amber} />
                  </LinearGradient>
                  <Text style={[styles.label, { color: colors.textMuted }]}>{t('profile.adminLinks.auditLogs')}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </TouchableOpacity>
              <View style={[styles.divider, { backgroundColor: `${colors.textPrimary}08` }]} />
              <TouchableOpacity style={styles.row} activeOpacity={0.75} onPress={() => navigation?.navigate('Settings')}>
                <View style={styles.rowLeft}>
                  <LinearGradient colors={[`${ACCENT.emerald}15`, `${ACCENT.emerald}08`]} style={styles.rowIcon}>
                    <Ionicons name="settings" size={16} color={ACCENT.emerald} />
                  </LinearGradient>
                  <Text style={[styles.label, { color: colors.textMuted }]}>{t('profile.adminLinks.settings')}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          </FadeInUp>
        )}

        {/* Logout Button */}
        <FadeInUp delay={250}>
          <TouchableOpacity style={[styles.logoutButton, { backgroundColor: `${ACCENT.rose}08`, borderColor: `${ACCENT.rose}30` }]} activeOpacity={0.8} onPress={handleLogout}>
            <LinearGradient colors={[`${ACCENT.rose}15`, `${ACCENT.rose}05`]} style={styles.logoutGradient}>
              <Ionicons name="log-out-outline" size={20} color={ACCENT.rose} />
              <Text style={[styles.logoutText, { color: ACCENT.rose }]}>{t('common.logout')}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </FadeInUp>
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
  center: { alignItems: 'center', marginBottom: 28 },
  avatarWrapper: { position: 'relative', marginBottom: 14 },
  avatarGradientBorder: { width: 116, height: 116, borderRadius: 58, padding: 3 },
  avatarInner: { flex: 1, borderRadius: 55, padding: 2, overflow: 'hidden' },
  avatarGradient: { flex: 1, borderRadius: 53, overflow: 'hidden' },
  avatar: { width: '100%', height: '100%', borderRadius: 50 },
  avatarBadge: { position: 'absolute', bottom: 4, right: 4, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#0f0f0f' },
  name: { fontSize: 24, fontWeight: '800', marginBottom: 4, letterSpacing: -0.5 },
  email: { fontSize: 14, marginBottom: 10 },
  roleBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  roleBadgeText: { fontSize: 12, fontWeight: '700' },
  section: { marginBottom: 20 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  sectionIcon: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '700', letterSpacing: -0.3 },
  card: { borderRadius: 18, borderWidth: 1, paddingHorizontal: 14, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12 }, android: { elevation: 2 } }) },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 14, fontWeight: '600' },
  value: { fontSize: 14, fontWeight: '600', maxWidth: 150 },
  divider: { height: 1, marginLeft: 46 },
  logoutButton: { marginTop: 8, borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  logoutGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16 },
  logoutText: { fontSize: 16, fontWeight: '700' },
});

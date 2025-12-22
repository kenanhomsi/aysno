import React from 'react';
import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity, Platform, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import ScreenShell from '../../components/ScreenShell';
import { useTheme } from '../../state/ThemeContext';
import { useAuth } from '../../hooks/useAuth';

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

  const handleLogout = async () => {
    try {
      console.log('Logout initiated...');
      await signOut();
      console.log('Logout completed - redirecting to login');
    } catch (error) {
      console.error('Error during logout:', error);
      // Even if there's an error, try to sign out again to ensure logout
      try {
        console.log('Retrying logout...');
        await signOut();
        console.log('Logout retry completed');
      } catch (retryError) {
        console.error('Error during logout retry:', retryError);
      }
    }
  };

  return (
    <ScreenShell>
      <ScrollView 
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {t('profile.title')}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {t('profile.subtitle')}
          </Text>
        </View>

        <View style={styles.center}>
          <View
            style={[
              styles.avatarWrapper,
              {
                borderColor: colors.primary,
                ...Platform.select({
                  ios: {
                    shadowColor: colors.primary,
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.3,
                    shadowRadius: 8,
                  },
                  android: {
                    elevation: 6,
                  },
                }),
              },
            ]}
          >
            <LinearGradient
              colors={[colors.primary, colors.primaryLight]}
              style={styles.avatarGradient}
            >
              <Image
                source={{ uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=6366f1&color=fff&size=128` }}
                style={styles.avatar}
              />
            </LinearGradient>
          </View>
          <Text style={[styles.name, { color: colors.textPrimary }]}>
            {displayName}
          </Text>
          <Text style={[styles.email, { color: colors.textMuted }]}>
            {displayEmail}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            {t('profile.preferences')}
          </Text>
          <View
            style={[
              styles.card,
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
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconContainer, { backgroundColor: `${colors.primary}15` }]}>
                  <Ionicons name="person" size={18} color={colors.primary} />
                </View>
                <Text style={[styles.label, { color: colors.textMuted }]}>
                  {t('profile.name')}
                </Text>
              </View>
              <Text style={[styles.value, { color: colors.textPrimary }]}>
                {displayName}
              </Text>
            </View>
            <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconContainer, { backgroundColor: `${colors.info}15` }]}>
                  <Ionicons name="mail" size={18} color={colors.info} />
                </View>
                <Text style={[styles.label, { color: colors.textMuted }]}>
                  {t('profile.email')}
                </Text>
              </View>
              <Text style={[styles.value, { color: colors.textPrimary }]}>
                {displayEmail}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            {t('profile.preferences')}
          </Text>
          <View
            style={[
              styles.card,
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
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconContainer, { backgroundColor: `${colors.warning}15` }]}>
                  <Ionicons name="language" size={18} color={colors.warning} />
                </View>
                <Text style={[styles.label, { color: colors.textMuted }]}>
                  {t('common.language')}
                </Text>
              </View>
              <View style={styles.rowRight}>
                <Text style={[styles.value, { color: colors.textPrimary }]}>
                  {currentLang === 'ar'
                    ? t('common.arabic')
                    : t('common.english')}
                </Text>
                <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
              </View>
            </View>
            <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />
            <TouchableOpacity
              style={styles.row}
              onPress={toggleTheme}
              activeOpacity={0.7}
            >
              <View style={styles.rowLeft}>
                <View style={[styles.iconContainer, { backgroundColor: `${colors.primary}15` }]}>
                  <Ionicons
                    name={mode === 'dark' ? 'moon' : 'sunny'}
                    size={18}
                    color={colors.primary}
                  />
                </View>
                <Text style={[styles.label, { color: colors.textMuted }]}>
                  {t('common.theme')}
                </Text>
              </View>
              <View style={styles.rowRight}>
                <Text style={[styles.value, { color: colors.textPrimary }]}>
                  {mode === 'dark' ? t('common.dark') : t('common.light')}
                </Text>
                <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.logoutButton,
            {
              backgroundColor: colors.cardBg,
              borderColor: colors.error,
              ...Platform.select({
                ios: {
                  shadowColor: colors.error,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.2,
                  shadowRadius: 4,
                },
                android: {
                  elevation: 3,
                },
              }),
            },
          ]}
          activeOpacity={0.8}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={[styles.logoutText, { color: colors.error }]}>
            {t('common.logout')}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingBottom: 24,
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
  },
  center: {
    alignItems: 'center',
    marginBottom: 32,
  },
  avatarWrapper: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 3,
    padding: 3,
    marginBottom: 16,
  },
  avatarGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
  },
  name: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  email: {
    fontSize: 14,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
    letterSpacing: -0.3,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 4,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
  },
  value: {
    fontSize: 15,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginLeft: 48,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
    borderRadius: 16,
    paddingVertical: 16,
    borderWidth: 2,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '700',
  },
});


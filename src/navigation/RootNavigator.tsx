import React, { useEffect } from 'react';
import { NavigationContainer, useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator, BottomTabBar } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { View, Text, TouchableOpacity, StyleSheet, Platform, ColorValue, TextStyle } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import DashboardScreen from '../screens/dashboard/DashboardScreen';
import CompaniesScreen from '../screens/companies/CompaniesScreen';
import ContactsScreen from '../screens/contacts/ContactsScreen';
import QuotesScreen from '../screens/quotes/QuotesScreen';
import InvoicesScreen from '../screens/invoices/InvoicesScreen';
import ProductsScreen from '../screens/products/ProductsScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import UsersScreen from '../screens/admin/UsersScreen';
import { useTheme } from '../state/ThemeContext';
import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../context/NotificationContext';
import NotificationsScreen from '../screens/notifications/NotificationsScreen';
import ActivityFeedScreen from '../screens/activity/ActivityFeedScreen';
import AuditLogScreen from '../screens/admin/AuditLogScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function BellIcon() {
  const { colors, isDark } = useTheme();
  const { unreadCount } = useNotifications();
  const navigation = useNavigation<any>();

  return (
    <View style={styles.bellContainer}>
      <TouchableOpacity
        style={[
          styles.bellButton,
          {
            borderColor: unreadCount > 0 ? colors.primary + '40' : colors.pillBorder,
            backgroundColor: unreadCount > 0
              ? (isDark ? colors.primary + '25' : colors.primary + '12')
              : colors.pillBg,
            ...Platform.select({
              ios: {
                shadowColor: unreadCount > 0 ? colors.primary : 'transparent',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: unreadCount > 0 ? 0.2 : 0,
                shadowRadius: 6,
              },
              android: {
                elevation: unreadCount > 0 ? 4 : 0,
              },
            }),
          }
        ]}
        onPress={() => navigation.navigate('Notifications')}
        activeOpacity={0.65}
      >
        <Ionicons
          name={unreadCount > 0 ? "notifications" : "notifications-outline"}
          size={21}
          color={unreadCount > 0 ? colors.primary : colors.pillText}
        />
        {unreadCount > 0 && (
          <View style={[
            styles.badge,
            {
              backgroundColor: colors.error,
              borderColor: colors.headerBg,
            }
          ]}>
            <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : String(unreadCount)}</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

function OtherControls() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language === 'ar' ? 'ar' : 'en';
  const { colors, mode, toggleTheme } = useTheme();

  const switchLanguage = (lang: string) => {
    i18n.changeLanguage(lang);
  };

  return (
    <View style={styles.controlsRow}>
      <View style={styles.langSwitchRow}>
        <TouchableOpacity
          style={[
            styles.langPill,
            { backgroundColor: colors.pillBg, borderColor: colors.pillBorder },
            currentLang === 'en' && {
              backgroundColor: colors.pillActiveBg,
              borderColor: colors.pillActiveBg,
            },
          ]}
          onPress={() => switchLanguage('en')}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.langPillText,
              { color: colors.pillText },
              currentLang === 'en' && { color: colors.pillActiveText },
            ]}
          >
            EN
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.langPill,
            { backgroundColor: colors.pillBg, borderColor: colors.pillBorder },
            currentLang === 'ar' && {
              backgroundColor: colors.pillActiveBg,
              borderColor: colors.pillActiveBg,
            },
          ]}
          onPress={() => switchLanguage('ar')}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.langPillText,
              { color: colors.pillText },
              currentLang === 'ar' && { color: colors.pillActiveText },
            ]}
          >
            AR
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={[
          styles.themePill,
          { backgroundColor: colors.pillBg, borderColor: colors.pillBorder },
        ]}
        onPress={toggleTheme}
        activeOpacity={0.7}
      >
        <Ionicons
          name={mode === 'dark' ? 'sunny-outline' : 'moon-outline'}
          size={18}
          color={colors.pillText}
        />
      </TouchableOpacity>
    </View>
  );
}

function HeaderControls() {
  return (
    <View style={styles.headerControlsRow}>
      <OtherControls />
    </View>
  );
}

function CustomTabBar(props: any) {
  const { i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';

  const tabBarProps = isRTL
    ? {
      ...props,
      style: [
        props.style,
        { flexDirection: 'row-reverse' as const }
      ]
    }
    : props;

  return <BottomTabBar {...tabBarProps} />;
}

function MainTabs() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { appUser } = useAuth();
  const isRTL = i18n.language === 'ar';

  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={({ route }) => ({
        headerShown: true,
        headerStyle: {
          backgroundColor: colors.headerBg,
          borderBottomWidth: 1,
          borderBottomColor: colors.headerBorder,
        },
        headerTitleStyle: {
          color: colors.headerText,
        },
        headerTintColor: colors.headerText,
        headerLeft: () => <BellIcon />,
        headerRight: () => <HeaderControls />,
        tabBarStyle: {
          backgroundColor: colors.tabBarBg,
          borderTopWidth: 1,
          borderTopColor: colors.headerBorder,
          height: Platform.OS === 'ios' ? 88 : 64 + insets.bottom,
          paddingBottom: Platform.OS === 'ios' ? 24 : Math.max(insets.bottom, 8),
          paddingTop: 8,
          flexDirection: isRTL ? 'row-reverse' : 'row',
          ...Platform.select({
            ios: {
              shadowColor: colors.shadow,
              shadowOffset: { width: 0, height: -2 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
            },
            android: {
              elevation: 8,
            },
          }),
        },
        tabBarActiveTintColor: colors.tabBarActive,
        tabBarInactiveTintColor: colors.tabBarInactive,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarIcon: ({ color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'grid-outline';
          if (route.name === 'Dashboard') iconName = 'grid-outline';
          else if (route.name === 'AdminDashboard') iconName = 'shield-checkmark-outline';
          else if (route.name === 'Companies') iconName = 'business-outline';
          else if (route.name === 'Contacts') iconName = 'people-circle-outline';
          else if (route.name === 'Quotes') iconName = 'document-text-outline';
          else if (route.name === 'Invoices') iconName = 'receipt-outline';
          else if (route.name === 'Products') iconName = 'cube-outline';
          else if (route.name === 'Settings') iconName = 'settings-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      {appUser?.role !== 'admin' && (
        <Tab.Screen
          name="Dashboard"
          component={DashboardScreen}
          options={{ title: t('tabs.dashboard') }}
        />
      )}
      {(appUser?.role === 'admin' || appUser?.role === 'super-admin') && (
        <Tab.Screen
          name="AdminDashboard"
          component={AdminDashboardScreen}
          options={{ title: t('tabs.adminDashboard') }}
        />
      )}
      <Tab.Screen
        name="Companies"
        component={CompaniesScreen}
        options={{ title: t('tabs.companies') }}
      />
      <Tab.Screen
        name="Contacts"
        component={ContactsScreen}
        options={{ title: t('tabs.contacts') }}
      />
      <Tab.Screen
        name="Quotes"
        component={QuotesScreen}
        options={{ title: t('tabs.quotes') }}
      />
      <Tab.Screen
        name="Invoices"
        component={InvoicesScreen}
        options={{ title: t('tabs.invoices') }}
      />
      <Tab.Screen
        name="Products"
        component={ProductsScreen}
        options={{ title: t('tabs.products') }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: t('tabs.profile') }}
      />
    </Tab.Navigator>
  );
}

function AuthNavigator() {
  const { isDark, colors } = useTheme();
  const { t } = useTranslation();
  const { session, loading } = useAuth();
  const isAuthenticated = !!session;

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <Text style={[styles.loadingText, { color: colors.textPrimary }]}>
          {t('common.loading')}
        </Text>
      </View>
    );
  }

  return (
    <>
      <NavigationContainer>
        <Stack.Navigator
          key={isAuthenticated ? 'authenticated' : 'unauthenticated'}
          screenOptions={{ headerShown: false }}
          initialRouteName={isAuthenticated ? 'Main' : 'Login'}
        >
          {!isAuthenticated ? (
            <>
              <Stack.Screen
                name="Login"
                component={LoginScreen}
                options={{ animation: 'none' }}
              />
              <Stack.Screen
                name="Register"
                component={RegisterScreen}
                options={{ animation: 'none' }}
              />
            </>
          ) : (
            <>
              <Stack.Screen
                name="Main"
                component={MainTabs}
                options={{ animation: 'none' }}
              />
              <Stack.Screen
                name="Notifications"
                component={NotificationsScreen}
                options={{
                  headerShown: true,
                  title: t('tabs.notifications'),
                  headerStyle: { backgroundColor: colors.headerBg },
                  headerTintColor: colors.headerText,
                  headerTitleStyle: { color: colors.headerText },
                }}
              />
              <Stack.Screen
                name="ActivityFeed"
                component={ActivityFeedScreen}
                options={{
                  headerShown: true,
                  title: t('tabs.activityFeed'),
                  headerStyle: { backgroundColor: colors.headerBg },
                  headerTintColor: colors.headerText,
                  headerTitleStyle: { color: colors.headerText },
                }}
              />
              <Stack.Screen
                name="AuditLogs"
                component={AuditLogScreen}
                options={{
                  headerShown: true,
                  title: t('tabs.auditLogs'),
                  headerStyle: { backgroundColor: colors.headerBg },
                  headerTintColor: colors.headerText,
                  headerTitleStyle: { color: colors.headerText },
                }}
              />
              <Stack.Screen
                name="Users"
                component={UsersScreen}
                options={{
                  headerShown: true,
                  title: t('tabs.users'),
                  headerStyle: { backgroundColor: colors.headerBg },
                  headerTintColor: colors.headerText,
                  headerTitleStyle: { color: colors.headerText },
                }}
              />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </>
  );
}

export default function RootNavigator() {
  return <AuthNavigator />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
  },
  bellContainer: {
    paddingLeft: 4,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 4,
  },
  headerControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 4,
  },
  langSwitchRow: {
    flexDirection: 'row',
    gap: 8,
  },
  langPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  langPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  themePill: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  bellButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1.5,
    position: 'relative',
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    right: -3,
    top: -3,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  badgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
});

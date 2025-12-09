import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import DashboardScreen from '../screens/dashboard/DashboardScreen';
import CompaniesScreen from '../screens/companies/CompaniesScreen';
import ContactsScreen from '../screens/contacts/ContactsScreen';
import OpportunitiesScreen from '../screens/opportunities/OpportunitiesScreen';
import QuotesScreen from '../screens/quotes/QuotesScreen';
import ProductsScreen from '../screens/products/ProductsScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import { ThemeProvider, useTheme } from '../state/ThemeContext';
import { useAuth } from '../hooks/useAuth';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function HeaderControls() {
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

function MainTabs() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { appUser } = useAuth();

  return (
    <Tab.Navigator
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
        headerRight: () => (
          <HeaderControls />
        ),
        tabBarStyle: {
          backgroundColor: colors.tabBarBg,
          borderTopWidth: 1,
          borderTopColor: colors.headerBorder,
          height: Platform.OS === 'ios' ? 88 : 64 + insets.bottom,
          paddingBottom: Platform.OS === 'ios' ? 24 : Math.max(insets.bottom, 8),
          paddingTop: 8,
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
          else if (route.name === 'Opportunities') iconName = 'trending-up-outline';
          else if (route.name === 'Quotes') iconName = 'document-text-outline';
          else if (route.name === 'Products') iconName = 'cube-outline';
          else if (route.name === 'Settings') iconName = 'settings-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ title: t('tabs.dashboard') }}
      />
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
        name="Opportunities"
        component={OpportunitiesScreen}
        options={{ title: t('tabs.opportunities') }}
      />
      <Tab.Screen
        name="Quotes"
        component={QuotesScreen}
        options={{ title: t('tabs.quotes') }}
      />
      <Tab.Screen
        name="Products"
        component={ProductsScreen}
        options={{ title: t('tabs.products') }}
      />
      {appUser?.role === 'super-admin' && (
        <Tab.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ title: t('tabs.settings') }}
        />
      )}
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
        <Text style={[styles.loadingText, { color: colors.text }]}>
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
                options={{ animationEnabled: false }}
              />
              <Stack.Screen 
                name="Register" 
                component={RegisterScreen}
                options={{ animationEnabled: false }}
              />
            </>
          ) : (
            <Stack.Screen 
              name="Main" 
              component={MainTabs}
              options={{ animationEnabled: false }}
            />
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
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginRight: 4,
  },
  langSwitchRow: {
    flexDirection: 'row',
    gap: 8,
  },
  langPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  langPillText: {
    fontSize: 12,
  },
  themePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
});


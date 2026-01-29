import React, { createContext, useContext, useMemo, useState, ReactNode } from 'react';

interface Colors {
  mode: string;
  background: string;
  surface: string;
  headerBg: string;
  headerText: string;
  headerBorder: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  cardBg: string;
  cardBorder: string;
  chipBg: string;
  tabBarBg: string;
  tabBarActive: string;
  tabBarInactive: string;
  pillBg: string;
  pillBorder: string;
  pillText: string;
  pillActiveBg: string;
  pillActiveText: string;
  primary: string;
  primaryLight: string;
  primaryDark: string;
  success: string;
  warning: string;
  error: string;
  info: string;
  shadow: string;
  shadowDark: string;
  gradientStart: string;
  gradientEnd: string;
}

interface ThemeContextType {
  mode: 'light' | 'dark';
  colors: Colors;
  isDark: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

const lightColors: Colors = {
  mode: 'light',
  background: '#f5f7fb',
  surface: '#ffffff',
  headerBg: '#ffffff',
  headerText: '#0f172a',
  headerBorder: '#e2e8f0',
  textPrimary: '#0f172a',
  textSecondary: '#1f2937',
  textMuted: '#64748b',
  cardBg: '#ffffff',
  cardBorder: '#e2e8f0',
  chipBg: '#eef2ff',
  tabBarBg: '#ffffff',
  tabBarActive: '#2563eb',
  tabBarInactive: '#94a3b8',
  pillBg: '#eef2ff',
  pillBorder: '#e2e8f0',
  pillText: '#1f2937',
  pillActiveBg: '#2563eb',
  pillActiveText: '#ffffff',
  primary: '#2563eb',
  primaryLight: '#3b82f6',
  primaryDark: '#1d4ed8',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
  shadow: 'rgba(15, 23, 42, 0.08)',
  shadowDark: 'rgba(15, 23, 42, 0.16)',
  gradientStart: '#2563eb',
  gradientEnd: '#7c3aed',
};

const darkColors: Colors = {
  mode: 'dark',
  background: '#0c1224',
  surface: '#111a2f',
  headerBg: '#111a2f',
  headerText: '#e9eefb',
  headerBorder: '#1c2740',
  textPrimary: '#e9eefb',
  textSecondary: '#c7d0e8',
  textMuted: '#9aa4bf',
  cardBg: '#15203a',
  cardBorder: '#203054',
  chipBg: '#15203a',
  tabBarBg: '#111a2f',
  tabBarActive: '#7f91ff',
  tabBarInactive: '#6b7690',
  pillBg: '#15203a',
  pillBorder: '#203054',
  pillText: '#9aa4bf',
  pillActiveBg: '#4f5be5',
  pillActiveText: '#ffffff',
  primary: '#4f5be5',
  primaryLight: '#6c78f2',
  primaryDark: '#3944c4',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
  shadow: 'rgba(0, 0, 0, 0.3)',
  shadowDark: 'rgba(0, 0, 0, 0.5)',
  gradientStart: '#4f5be5',
  gradientEnd: '#7a6bf8',
};

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  // Default to dark theme
  const [mode, setMode] = useState<'light' | 'dark'>('dark');

  const toggleTheme = () => {
    setMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const value = useMemo(
    () => ({
      mode,
      colors: mode === 'dark' ? darkColors : lightColors,
      isDark: mode === 'dark',
      toggleTheme,
    }),
    [mode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextType {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}


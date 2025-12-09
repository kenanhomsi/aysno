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
  background: '#f8fafc',
  surface: '#ffffff',
  headerBg: '#ffffff',
  headerText: '#0f172a',
  headerBorder: '#e2e8f0',
  textPrimary: '#0f172a',
  textSecondary: '#475569',
  textMuted: '#64748b',
  cardBg: '#ffffff',
  cardBorder: '#e2e8f0',
  chipBg: '#f1f5f9',
  tabBarBg: '#ffffff',
  tabBarActive: '#6366f1',
  tabBarInactive: '#94a3b8',
  pillBg: '#f1f5f9',
  pillBorder: '#e2e8f0',
  pillText: '#475569',
  pillActiveBg: '#6366f1',
  pillActiveText: '#ffffff',
  primary: '#6366f1',
  primaryLight: '#818cf8',
  primaryDark: '#4f46e5',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
  shadow: 'rgba(0, 0, 0, 0.1)',
  shadowDark: 'rgba(0, 0, 0, 0.2)',
  gradientStart: '#6366f1',
  gradientEnd: '#8b5cf6',
};

const darkColors: Colors = {
  mode: 'dark',
  background: '#0a0e27',
  surface: '#0f172a',
  headerBg: '#0f172a',
  headerText: '#f8fafc',
  headerBorder: '#1e293b',
  textPrimary: '#f8fafc',
  textSecondary: '#cbd5e1',
  textMuted: '#94a3b8',
  cardBg: '#1e293b',
  cardBorder: '#334155',
  chipBg: '#1e293b',
  tabBarBg: '#0f172a',
  tabBarActive: '#a78bfa',
  tabBarInactive: '#64748b',
  pillBg: '#1e293b',
  pillBorder: '#334155',
  pillText: '#94a3b8',
  pillActiveBg: '#6366f1',
  pillActiveText: '#ffffff',
  primary: '#6366f1',
  primaryLight: '#818cf8',
  primaryDark: '#4f46e5',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
  shadow: 'rgba(0, 0, 0, 0.3)',
  shadowDark: 'rgba(0, 0, 0, 0.5)',
  gradientStart: '#6366f1',
  gradientEnd: '#8b5cf6',
};

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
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


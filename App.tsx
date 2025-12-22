import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { ThemeProvider } from './src/state/ThemeContext';
import { ToastProvider } from './src/context/ToastContext';
import { DeleteConfirmProvider } from './src/context/DeleteConfirmContext';
import { NotificationProvider } from './src/context/NotificationContext';
import RootNavigator from './src/navigation/RootNavigator';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import './src/i18n/i18n';

export default function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>
              <DeleteConfirmProvider>
                <NotificationProvider>
                  <RootNavigator />
                </NotificationProvider>
              </DeleteConfirmProvider>
            </ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
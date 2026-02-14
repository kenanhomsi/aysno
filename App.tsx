import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { AuthProvider } from './src/context/AuthContext';
import { ThemeProvider } from './src/state/ThemeContext';
import { ToastProvider } from './src/context/ToastContext';
import { DeleteConfirmProvider } from './src/context/DeleteConfirmContext';
import { NotificationProvider } from './src/context/NotificationContext';
import RootNavigator from './src/navigation/RootNavigator';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import {
  queryClient,
  asyncStoragePersister,
  PERSIST_MAX_AGE_MS,
  PERSIST_BUSTER,
} from './src/lib/queryClient';
import './src/i18n/i18n';

export default function App() {
  return (
    <ErrorBoundary>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={{
          persister: asyncStoragePersister,
          maxAge: PERSIST_MAX_AGE_MS,
          buster: PERSIST_BUSTER,
        }}
      >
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
      </PersistQueryClientProvider>
    </ErrorBoundary>
  );
}
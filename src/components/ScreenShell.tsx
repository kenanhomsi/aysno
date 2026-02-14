import React, { ReactNode } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../state/ThemeContext';

const IS_WEB = Platform.OS === 'web';

interface ScreenShellProps {
  children: ReactNode;
}

export default function ScreenShell({ children }: ScreenShellProps) {
  const { colors } = useTheme();

  if (IS_WEB) {
    return (
      <View style={[styles.fullScreenContainer, { backgroundColor: colors.surface }]}>
        {children}
      </View>
    );
  }

  return (
    <SafeAreaView
      edges={['left', 'right']}
      style={[styles.fullScreenContainer, { backgroundColor: colors.surface }]}
    >
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fullScreenContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
    paddingHorizontal: 0,
    paddingTop: 10,
  },
});

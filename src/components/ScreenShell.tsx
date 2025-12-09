import React, { ReactNode } from 'react';
import { SafeAreaView, View, StyleSheet, Platform, Dimensions } from 'react-native';
import { useTheme } from '../state/ThemeContext';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const IS_WEB = Platform.OS === 'web';

interface ScreenShellProps {
  children: ReactNode;
}

export default function ScreenShell({ children }: ScreenShellProps) {
  const { colors } = useTheme();

  // Use full‑screen layout on all platforms. The screen itself is responsible
  // for any inner padding or card‑like layouts.
  if (IS_WEB) {
    return (
      <View style={[styles.fullScreenContainer, { backgroundColor: colors.surface }]}>
        {children}
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.fullScreenContainer, { backgroundColor: colors.surface }]}>
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fullScreenContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
    padding: 20,
  },
});


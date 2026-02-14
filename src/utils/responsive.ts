import { Platform, Dimensions } from 'react-native';
import { useState, useEffect } from 'react';

export function isSmallScreen(): boolean {
  const { width } = Dimensions.get('window');
  return width < 768;
}

export function shouldUseMobileFilter(): boolean {
  if (Platform.OS !== 'web') {
    return true;
  }
  return isSmallScreen();
}

export function useResponsive() {
  const [dimensions, setDimensions] = useState(Dimensions.get('window'));

  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setDimensions(window);
    });

    return () => subscription?.remove();
  }, []);

  return {
    isSmallScreen: dimensions.width < 768,
    shouldUseMobileFilter: Platform.OS !== 'web' ? true : dimensions.width < 768,
    width: dimensions.width,
    height: dimensions.height,
  };
}

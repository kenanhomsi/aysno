import { Platform, Dimensions } from 'react-native';
import { useState, useEffect } from 'react';

/**
 * Check if the current screen size is considered "mobile" (small screen)
 * @returns true if screen width is less than 768px (tablet breakpoint)
 */
export function isSmallScreen(): boolean {
  const { width } = Dimensions.get('window');
  return width < 768;
}

/**
 * Check if we should use mobile filter (modal) or web filter (inline)
 * @returns true if should use mobile filter modal
 */
export function shouldUseMobileFilter(): boolean {
  if (Platform.OS !== 'web') {
    return true; // Always use mobile filter on native platforms
  }
  return isSmallScreen(); // Use mobile filter on web if screen is small
}

/**
 * React hook to get responsive screen size
 * Updates when window dimensions change (useful for web)
 */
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


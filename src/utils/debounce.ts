import React from 'react';

/**
 * Debounce utility function
 * Delays execution of a function until after a specified delay
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null;
      func(...args);
    };

    if (timeout) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(later, wait);
  };
}

/**
 * Debounce hook for React components
 * Returns a debounced version of the callback
 */
export function useDebounce<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T {
  const [debouncedCallback, setDebouncedCallback] = React.useState(() =>
    debounce(callback, delay)
  );

  React.useEffect(() => {
    setDebouncedCallback(() => debounce(callback, delay));
  }, [callback, delay]);

  return debouncedCallback as T;
}

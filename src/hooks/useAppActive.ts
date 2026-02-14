import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';

export function useAppActive(onActive?: () => void | Promise<void>) {
  const onActiveRef = useRef(onActive);
  useEffect(() => {
    onActiveRef.current = onActive;
  }, [onActive]);

  useEffect(() => {
    const fire = () => {
      try {
        onActiveRef.current?.();
      } catch {
      }
    };

    if (Platform.OS === 'web') {
      const handler = () => {
        if (document.visibilityState === 'visible') fire();
      };
      document.addEventListener('visibilitychange', handler);
      return () => document.removeEventListener('visibilitychange', handler);
    }

    const prev = { current: AppState.currentState };
    const sub = AppState.addEventListener('change', (next: AppStateStatus) => {
      if (prev.current.match(/inactive|background/) && next === 'active') {
        fire();
      }
      prev.current = next;
    });
    return () => sub.remove();
  }, []);
}

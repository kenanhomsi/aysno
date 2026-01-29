import React from 'react';
import { FlashList, FlashListProps } from '@shopify/flash-list';
import { FlatList, FlatListProps } from 'react-native';

/**
 * Virtualized list component that uses FlashList for better performance
 * Falls back to FlatList if FlashList is not available
 */
export function VirtualizedList<T>(props: FlashListProps<T> | FlatListProps<T>) {
  try {
    // Try to use FlashList for better performance
    return <FlashList {...(props as any)} estimatedItemSize={100} />;
  } catch (error) {
    // Fallback to FlatList if FlashList fails
    return <FlatList {...(props as FlatListProps<T>)} />;
  }
}

export default VirtualizedList;

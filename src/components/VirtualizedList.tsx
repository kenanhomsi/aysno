import React from 'react';
import { FlashList, FlashListProps } from '@shopify/flash-list';
import { FlatList, FlatListProps } from 'react-native';

export function VirtualizedList<T>(props: FlashListProps<T> | FlatListProps<T>) {
  try {
    return <FlashList {...(props as any)} estimatedItemSize={100} />;
  } catch (error) {
    return <FlatList {...(props as FlatListProps<T>)} />;
  }
}

export default VirtualizedList;

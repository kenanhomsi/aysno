import React, { useMemo, useState } from 'react';
import { View, StyleSheet, Text, Platform } from 'react-native';
import { useTheme } from '../state/ThemeContext';

interface LocationPickerMapProps {
  height?: number;
  latitude: number | null;
  longitude: number | null;
  onLocationSelect: (lat: number, lng: number) => void;
}

export default function LocationPickerMap({
  height = 200,
  onLocationSelect,
}: LocationPickerMapProps) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState<{ lat: number; lng: number } | null>(
    null,
  );

  const initialRegion = useMemo(
    () => ({
      latitude: 33.5138,
      longitude: 36.2765,
      latitudeDelta: 0.5,
      longitudeDelta: 0.5,
    }),
    [],
  );

  let MapViewNative: any = null;
  let MarkerNative: any = null;
  let PROVIDER_GOOGLE: any = null;

  if (Platform.OS !== 'web') {
    try {
      const Maps = require('react-native-maps');
      MapViewNative = Maps.default;
      MarkerNative = Maps.Marker;
      PROVIDER_GOOGLE = Maps.PROVIDER_GOOGLE;
    } catch (error) {
      console.warn('react-native-maps is not available on this build:', error);
    }
  }

  // If react-native-maps is not available (e.g. Expo Go) show a safe placeholder
  if (!MapViewNative || !MarkerNative) {
    return (
      <View style={[styles.container, { height }]}>
        <View style={styles.placeholderContainer}>
          <Text style={[styles.placeholderText, { color: colors.textMuted }]}>
            Map picker is not available in this build.
          </Text>
        </View>
      </View>
    );
  }

  const handlePress = (e: any) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    setSelected({ lat: latitude, lng: longitude });
    if (typeof onLocationSelect === 'function') {
      onLocationSelect(latitude, longitude);
    }
  };

  return (
    <View style={[styles.container, { height }]}>
      <MapViewNative
        style={styles.map}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={initialRegion}
        onPress={handlePress}
      >
        {selected && (
          <MarkerNative
            coordinate={{
              latitude: selected.lat,
              longitude: selected.lng,
            }}
          />
        )}
      </MapViewNative>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  map: {
    width: '100%',
    height: '100%',
  },
});


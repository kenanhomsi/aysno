import React, { useMemo } from 'react';
import { View, StyleSheet, Text, Platform } from 'react-native';
import { useTheme } from '../state/ThemeContext';
import { Company } from '../types/database';

interface LeafletMapProps {
  height?: number;
  showUserLocation?: boolean;
  showFullscreenButton?: boolean;
  companies?: Company[];
}

let MapViewNative: any = null;
let MarkerNative: any = null;
let PROVIDER_GOOGLE: any = null;
let mapsLoadError: Error | null = null;

if (Platform.OS !== 'web') {
  try {
    const Maps = require('react-native-maps');
    MapViewNative = Maps.default;
    MarkerNative = Maps.Marker;
    PROVIDER_GOOGLE = Maps.PROVIDER_GOOGLE;
  } catch (error) {
    mapsLoadError = error as Error;
    console.warn('react-native-maps is not available on this build:', error);
  }
}

export default function LeafletMap({
  height = 300,
  companies = [],
}: LeafletMapProps) {
  const { colors } = useTheme();

  const companiesWithLocation = useMemo(
    () =>
      companies.filter(
        (c) =>
          typeof c.latitude === 'number' &&
          typeof c.longitude === 'number' &&
          c.latitude !== null &&
          c.longitude !== null,
      ),
    [companies],
  );

  // Fallback when react-native-maps is not available (e.g. Expo Go) or failed to load
  if (!MapViewNative || !MarkerNative) {
    return (
      <View style={[styles.container, { height }]}>
        <View style={styles.placeholderContainer}>
          <Text style={[styles.placeholderText, { color: colors.textMuted }]}>
            {mapsLoadError
              ? 'Map module failed to load. Please install the release build.'
              : 'Map is not available in this build. Install the native app build to see company locations.'}
          </Text>
        </View>
      </View>
    );
  }

  const initialRegion = useMemo(() => {
    if (companiesWithLocation.length > 0) {
      const first = companiesWithLocation[0];
      return {
        latitude: first.latitude as number,
        longitude: first.longitude as number,
        latitudeDelta: 0.2,
        longitudeDelta: 0.2,
      };
    }

    // Default: Damascus region
    return {
      latitude: 33.5138,
      longitude: 36.2765,
      latitudeDelta: 0.5,
      longitudeDelta: 0.5,
    };
  }, [companiesWithLocation]);

  try {
    return (
      <View style={[styles.container, { height }]}>
        <MapViewNative
          style={styles.map}
          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
          initialRegion={initialRegion}
        >
          {companiesWithLocation.map((company) => (
            <MarkerNative
              key={company.id}
              coordinate={{
                latitude: company.latitude as number,
                longitude: company.longitude as number,
              }}
              title={company.name}
              description={
                company.address ||
                [company.city, company.country].filter(Boolean).join(', ')
              }
            />
          ))}
        </MapViewNative>
      </View>
    );
  } catch (err) {
    console.error('Map rendering error (native):', err);
    return (
      <View style={[styles.container, { height }]}>
        <View style={styles.placeholderContainer}>
          <Text style={[styles.placeholderText, { color: colors.textMuted }]}>
            Map failed to render on this device. Please try again later.
          </Text>
        </View>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
  },
  map: {
    width: '100%',
    height: '100%',
  },
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  placeholderText: {
    fontSize: 14,
    textAlign: 'center',
  },
});


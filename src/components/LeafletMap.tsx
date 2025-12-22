import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, Text, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import { useTheme } from '../state/ThemeContext';
import { Company } from '../types/database';

interface LeafletMapProps {
  height?: number;
  showUserLocation?: boolean;
  showFullscreenButton?: boolean;
  companies?: Company[];
}

export default function LeafletMap({
  height = 300,
  showUserLocation = false,
  companies = [],
}: LeafletMapProps) {
  const { colors } = useTheme();
  const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | null>(
    null,
  );
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (!showUserLocation) return;

    let cancelled = false;
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setLocationError('Location permission denied');
          return;
        }
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (cancelled) return;
        setUserCoords({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });
      } catch {
        setLocationError('Failed to get location');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [showUserLocation]);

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

  // Web platform - this component shouldn't be used on web, but handle gracefully
  if (Platform.OS === 'web') {
    return (
      <View style={[styles.container, { height }]}>
        <View style={styles.placeholderContainer}>
          <Text style={[styles.placeholderText, { color: colors.textMuted }]}>
            Use LeafletMap.web.tsx for web platform
          </Text>
        </View>
      </View>
    );
  }

  const center = useMemo(() => {
    if (companiesWithLocation.length > 0) {
      const first = companiesWithLocation[0];
      return { latitude: first.latitude as number, longitude: first.longitude as number, zoom: 11 };
    }
    if (userCoords) {
      return { latitude: userCoords.latitude, longitude: userCoords.longitude, zoom: 14 };
    }
    return { latitude: 33.5138, longitude: 36.2765, zoom: 10 };
  }, [companiesWithLocation, userCoords]);

  const html = useMemo(() => {
    const markers = companiesWithLocation.map((c) => ({
      id: c.id,
      name: c.name ?? '',
      lat: c.latitude as number,
      lng: c.longitude as number,
      desc:
        c.address ||
        [c.city, c.country].filter(Boolean).join(', ') ||
        '',
    }));

    const you = userCoords ? { lat: userCoords.latitude, lng: userCoords.longitude } : null;

    // NOTE: This is a self-contained Leaflet map rendered in a WebView.
    // No Google Maps key, no paid services: tiles come from OpenStreetMap.
    return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css" />
    <style>
      html, body { height: 100%; margin: 0; padding: 0; background: transparent; }
      #map { height: 100%; width: 100%; }
      .leaflet-container { background: #e5e7eb; }
      .leaflet-control-attribution { font-size: 10px; }
    </style>
  </head>
  <body>
    <div id="map"></div>
    <script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"></script>
    <script>
      const center = ${JSON.stringify(center)};
      const markers = ${JSON.stringify(markers)};
      const you = ${JSON.stringify(you)};

      const map = L.map('map', { zoomControl: true }).setView([center.latitude, center.longitude], center.zoom);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      function safeText(v) {
        return String(v || '').replace(/[&<>"']/g, s => ({
          '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[s]));
      }

      markers.forEach(m => {
        const popup = '<b>' + safeText(m.name) + '</b>' + (m.desc ? '<br />' + safeText(m.desc) : '');
        L.marker([m.lat, m.lng]).addTo(map).bindPopup(popup);
      });

      if (you) {
        L.circleMarker([you.lat, you.lng], {
          radius: 7,
          color: '#2563eb',
          fillColor: '#3b82f6',
          fillOpacity: 0.9
        }).addTo(map).bindPopup('You are here');
      }
    </script>
  </body>
</html>`;
  }, [center, companiesWithLocation, userCoords]);

  return (
    <View style={[styles.container, { height }]}>
      <WebView
        originWhitelist={['*']}
        source={{ html }}
        style={styles.map}
        javaScriptEnabled
        domStorageEnabled
        cacheEnabled
        androidLayerType="hardware"
      />
      {locationError ? (
        <View style={styles.nativeOverlay} pointerEvents="none">
          <Text style={[styles.placeholderText, { color: colors.textMuted }]}>
            {locationError}
          </Text>
        </View>
      ) : null}
    </View>
  );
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
  nativeOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.06)',
    padding: 16,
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


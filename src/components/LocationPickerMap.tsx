import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  Text,
  Platform,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useTheme } from '../state/ThemeContext';

interface LocationPickerMapProps {
  height?: number;
  latitude: number | null;
  longitude: number | null;
  onLocationSelect: (lat: number, lng: number) => void;
  enableFullscreenToggle?: boolean;
}

export default function LocationPickerMap({
  height = 200,
  latitude,
  longitude,
  onLocationSelect,
  enableFullscreenToggle = true,
}: LocationPickerMapProps) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState<{ lat: number; lng: number } | null>(
    latitude && longitude ? { lat: latitude, lng: longitude } : null,
  );
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (latitude && longitude) {
      setSelected({ lat: latitude, lng: longitude });
    }
  }, [latitude, longitude]);

  const center = useMemo(() => {
    return {
      latitude: selected?.lat ?? 33.5138,
      longitude: selected?.lng ?? 36.2765,
      zoom: selected ? 14 : 10,
    };
  }, [selected]);

  // Web platform - this component shouldn't be used on web, but handle gracefully
  if (Platform.OS === 'web') {
    return (
      <View style={[styles.container, { height }]}>
        <View style={styles.placeholderContainer}>
          <Text style={[styles.placeholderText, { color: colors.textMuted }]}>
            Use LocationPickerMap.web.tsx for web platform
          </Text>
        </View>
      </View>
    );
  }

  const html = useMemo(() => {
    const initialSelected = selected ? { lat: selected.lat, lng: selected.lng } : null;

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
      .hint {
        position: absolute;
        left: 50%;
        bottom: 12px;
        transform: translateX(-50%);
        background: rgba(0,0,0,0.65);
        color: #fff;
        padding: 8px 12px;
        border-radius: 10px;
        font-family: -apple-system, system-ui, Segoe UI, Roboto, Arial;
        font-size: 12px;
        z-index: 1000;
        pointer-events: none;
        white-space: nowrap;
      }
    </style>
  </head>
  <body>
    <div id="map"></div>
    <div class="hint">Tap on the map to select location</div>
    <script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"></script>
    <script>
      const center = ${JSON.stringify(center)};
      const initialSelected = ${JSON.stringify(initialSelected)};
      const map = L.map('map', { zoomControl: true }).setView([center.latitude, center.longitude], center.zoom);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      let marker = null;
      function setMarker(lat, lng) {
        if (marker) map.removeLayer(marker);
        marker = L.marker([lat, lng]).addTo(map);
      }

      if (initialSelected) {
        setMarker(initialSelected.lat, initialSelected.lng);
      }

      map.on('click', function(e) {
        const lat = e.latlng.lat;
        const lng = e.latlng.lng;
        setMarker(lat, lng);
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'select', lat, lng }));
        }
      });
    </script>
  </body>
</html>`;
  }, [center, selected]);

  const onMessage = (event: any) => {
    try {
      const data = JSON.parse(event?.nativeEvent?.data ?? '{}');
      if (data?.type === 'select' && typeof data.lat === 'number' && typeof data.lng === 'number') {
        setSelected({ lat: data.lat, lng: data.lng });
        onLocationSelect(data.lat, data.lng);
      }
    } catch {
      // ignore malformed messages
    }
  };

  const renderMap = (variant: 'inline' | 'fullscreen') => (
    <View
      style={[
        styles.container,
        variant === 'fullscreen' ? styles.fullscreenMapContainer : null,
        variant === 'inline' ? { height } : null,
      ]}
    >
      <WebView
        key={`${variant}-${selected?.lat ?? 'na'}-${selected?.lng ?? 'na'}`}
        originWhitelist={['*']}
        source={{ html }}
        style={styles.map}
        javaScriptEnabled
        domStorageEnabled
        onMessage={onMessage}
        cacheEnabled
        androidLayerType="hardware"
      />

      {enableFullscreenToggle && variant === 'inline' && (
        <TouchableOpacity
          onPress={() => setIsFullscreen(true)}
          style={[
            styles.expandButton,
            {
              backgroundColor: colors.cardBg,
              borderColor: colors.cardBorder,
            },
          ]}
        >
          <Text style={[styles.expandButtonText, { color: colors.textPrimary }]}>
            ⤢
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <>
      {renderMap('inline')}

      <Modal
        visible={isFullscreen}
        animationType="fade"
        transparent
        onRequestClose={() => setIsFullscreen(false)}
      >
        <View style={styles.fullscreenModalBackdrop}>
          <View
            style={[
              styles.fullscreenModalCard,
              { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
            ]}
          >
            <View style={styles.fullscreenHeader}>
              <Text style={[styles.fullscreenTitle, { color: colors.textPrimary }]}>
                Select location
              </Text>
              <TouchableOpacity
                onPress={() => setIsFullscreen(false)}
                style={[
                  styles.closeButton,
                  { backgroundColor: colors.cardBorder || '#e5e7eb' },
                ]}
              >
                <Text style={[styles.closeButtonText, { color: colors.textPrimary }]}>
                  ×
                </Text>
              </TouchableOpacity>
            </View>
            <View style={styles.fullscreenBody}>{renderMap('fullscreen')}</View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  fullscreenMapContainer: {
    flex: 1,
  },
  map: {
    width: '100%',
    height: '100%',
  },
  expandButton: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    elevation: 2,
  },
  expandButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  fullscreenModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 12,
  },
  fullscreenModalCard: {
    flex: 1,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
  },
  fullscreenHeader: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fullscreenTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  fullscreenBody: {
    flex: 1,
  },
  closeButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  closeButtonText: {
    fontSize: 18,
    fontWeight: '800',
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


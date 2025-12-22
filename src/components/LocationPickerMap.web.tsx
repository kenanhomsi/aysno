import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Platform, ActivityIndicator, Text, TouchableOpacity, Modal } from 'react-native';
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
  const [MapContainer, setMapContainer] = useState<any>(null);
  const [TileLayer, setTileLayer] = useState<any>(null);
  const [Marker, setMarker] = useState<any>(null);
  const [Leaflet, setLeaflet] = useState<any>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Dynamic import for web only
  useEffect(() => {
    if (Platform.OS === 'web') {
      // Ensure Leaflet CSS is present (without it tiles render "scattered")
      try {
        const doc = (globalThis as any).document as Document | undefined;
        if (doc && !doc.getElementById('leaflet-css')) {
          const link = doc.createElement('link');
          link.id = 'leaflet-css';
          link.rel = 'stylesheet';
          link.href = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css';
          doc.head.appendChild(link);
        }
      } catch {
        // ignore
      }

      Promise.all([
        import('react-leaflet'),
        import('leaflet')
      ]).then(([reactLeaflet, leaflet]) => {
        setMapContainer(() => reactLeaflet.MapContainer);
        setTileLayer(() => reactLeaflet.TileLayer);
        setMarker(() => reactLeaflet.Marker);
        setLeaflet(leaflet.default);
      }).catch((error) => {
        console.error('Failed to load leaflet libraries:', error);
      });
    }
  }, []);

  // Default center (Damascus)
  const defaultLat = 33.5138;
  const defaultLng = 36.2765;

  const centerLat = latitude || defaultLat;
  const centerLng = longitude || defaultLng;

  // Loading state
  if (!MapContainer || !TileLayer || !Leaflet) {
    return (
      <View style={[styles.container, { height }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            Loading map...
          </Text>
        </View>
      </View>
    );
  }

  // Component to handle map click using react-leaflet hook
  const MapClickHandler = () => {
    const useMapEvents = require('react-leaflet').useMapEvents;
    useMapEvents({
      click: (e: any) => {
        const { lat, lng } = e.latlng;
        onLocationSelect(lat, lng);
      },
    });
    return null;
  };

  const renderMap = (variant: 'inline' | 'fullscreen') => (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: variant === 'inline' ? '12px' : '0px',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      <MapContainer
        key={variant}
        center={[centerLat, centerLng]}
        zoom={latitude && longitude ? 15 : 12}
        style={{ width: '100%', height: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Click handler */}
        <MapClickHandler />

        {/* Selected location marker */}
        {latitude && longitude && Marker && (
          <Marker
            position={[latitude, longitude]}
            icon={Leaflet.icon({
              iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
              shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
              iconSize: [25, 41],
              iconAnchor: [12, 41],
              popupAnchor: [1, -34],
              shadowSize: [41, 41]
            })}
          />
        )}
      </MapContainer>

      {/* Instructions overlay */}
      <div style={{
        position: 'absolute',
        bottom: 10,
        left: '50%',
        transform: 'translateX(-50%)',
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        color: 'white',
        padding: '8px 16px',
        borderRadius: '8px',
        fontSize: '12px',
        pointerEvents: 'none',
        zIndex: 1000,
      }}>
        Click on the map to select location
      </div>

      {enableFullscreenToggle && variant === 'inline' && (
        <TouchableOpacity
          onPress={() => setIsFullscreen(true)}
          style={[styles.expandButton, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
        >
          <Text style={[styles.expandButtonText, { color: colors.textPrimary }]}>⤢</Text>
        </TouchableOpacity>
      )}
    </div>
  );

  return (
    <>
      <View style={[styles.container, { height }]}>{renderMap('inline')}</View>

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
                style={[styles.closeButton, { backgroundColor: colors.cardBorder || '#e5e7eb' }]}
              >
                <Text style={[styles.closeButtonText, { color: colors.textPrimary }]}>×</Text>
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
  expandButton: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  expandButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    textAlign: 'center',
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
    borderWidth: 1,
    overflow: 'hidden',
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
});



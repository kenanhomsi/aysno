import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Platform, ActivityIndicator, Text } from 'react-native';
import { useTheme } from '../state/ThemeContext';

interface LocationPickerMapProps {
  height?: number;
  latitude: number | null;
  longitude: number | null;
  onLocationSelect: (lat: number, lng: number) => void;
}

export default function LocationPickerMap({
  height = 200,
  latitude,
  longitude,
  onLocationSelect,
}: LocationPickerMapProps) {
  const { colors } = useTheme();
  const [MapContainer, setMapContainer] = useState<any>(null);
  const [TileLayer, setTileLayer] = useState<any>(null);
  const [Marker, setMarker] = useState<any>(null);
  const [Leaflet, setLeaflet] = useState<any>(null);

  // Dynamic import for web only
  useEffect(() => {
    if (Platform.OS === 'web') {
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

  return (
    <View style={[styles.container, { height }]}>
      <div style={{ width: '100%', height: '100%', borderRadius: '12px', overflow: 'hidden', position: 'relative' }}>
        <MapContainer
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
      </div>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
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
});



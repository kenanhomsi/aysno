import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Platform, ActivityIndicator, Text, TouchableOpacity, Modal, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useTheme } from '../state/ThemeContext';
import { Company } from '../types/database';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface LeafletMapProps {
  height?: number;
  showUserLocation?: boolean;
  showFullscreenButton?: boolean;
  companies?: Company[];
}

export default function LeafletMap({
  height = 300,
  showUserLocation = true,
  showFullscreenButton = true,
  companies = []
}: LeafletMapProps) {
  const { colors } = useTheme();
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [locationLoading, setLocationLoading] = useState(true);
  const [MapContainer, setMapContainer] = useState<any>(null);
  const [TileLayer, setTileLayer] = useState<any>(null);
  const [Marker, setMarker] = useState<any>(null);
  const [Popup, setPopup] = useState<any>(null);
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
        setPopup(() => reactLeaflet.Popup);
        setLeaflet(leaflet.default);
      }).catch((error) => {
        console.error('Failed to load leaflet libraries:', error);
      });
    }
  }, []);

  useEffect(() => {
    if (showUserLocation && Platform.OS === 'web') {
      (async () => {
        try {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status !== 'granted') {
            setLocationError('Location permission denied');
            setLocationLoading(false);
            return;
          }

          const currentLocation = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          setLocation(currentLocation);
        } catch (error) {
          setLocationError('Failed to get location');
          console.error('Location error:', error);
        } finally {
          setLocationLoading(false);
        }
      })();
    } else {
      setLocationLoading(false);
    }
  }, [showUserLocation]);

  // Web version - loading map library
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

  // Web version - loading location
  if (locationLoading) {
    return (
      <View style={[styles.container, { height }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            Getting your location...
          </Text>
        </View>
      </View>
    );
  }

  // Web version - location error
  if (locationError) {
    return (
      <View style={[styles.container, { height }]}>
        <View style={styles.errorContainer}>
          <Text style={[styles.errorText, { color: colors.textMuted }]}>
            {locationError}
          </Text>
        </View>
      </View>
    );
  }

  // Calculate map center - use first company with location, or user location, or default
  const getMapCenter = () => {
    // Find first company with valid coordinates
    const companyWithLocation = companies.find(
      (c) => c.latitude !== null && c.longitude !== null
    );

    if (companyWithLocation && companyWithLocation.latitude && companyWithLocation.longitude) {
      return {
        lat: companyWithLocation.latitude,
        lng: companyWithLocation.longitude,
        zoom: 12,
      };
    }

    if (location) {
      return {
        lat: location.coords.latitude,
        lng: location.coords.longitude,
        zoom: 15,
      };
    }

    // Default: Damascus
    return {
      lat: 33.5138,
      lng: 36.2765,
      zoom: 10,
    };
  };

  const mapCenter = getMapCenter();
  const lat = mapCenter.lat;
  const lng = mapCenter.lng;
  const zoom = mapCenter.zoom;

  // Filter companies with valid coordinates
  const companiesWithLocation = companies.filter(
    (c) => c.latitude !== null && c.longitude !== null && c.latitude !== undefined && c.longitude !== undefined
  );

  // Render map component
  const renderMapContent = (isFullscreenMode: boolean = false) => {
    return (
      <div style={{ width: '100%', height: '100%', borderRadius: isFullscreenMode ? '0px' : '20px', overflow: 'hidden', position: 'relative' }}>
        <MapContainer
          center={[lat, lng]}
          zoom={zoom}
          style={{ width: '100%', height: '100%' }}
          scrollWheelZoom={true}
          key={isFullscreenMode ? 'fullscreen' : 'normal'}
        >
          <TileLayer
            attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* User location marker */}
          {location && Marker && Leaflet && (
            <Marker
              position={[location.coords.latitude, location.coords.longitude]}
              icon={Leaflet.icon({
                iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
                shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
                iconSize: [25, 41],
                iconAnchor: [12, 41],
                popupAnchor: [1, -34],
                shadowSize: [41, 41]
              })}
            >
              {Popup && <Popup>Your Location</Popup>}
            </Marker>
          )}

          {/* Company markers */}
          {companiesWithLocation.map((company) => {
            if (!company.latitude || !company.longitude || !Marker || !Leaflet) return null;

            return (
              <Marker
                key={company.id}
                position={[company.latitude, company.longitude]}
                icon={Leaflet.icon({
                  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
                  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
                  iconSize: [25, 41],
                  iconAnchor: [12, 41],
                  popupAnchor: [1, -34],
                  shadowSize: [41, 41]
                })}
              >
                {Popup && (
                  <Popup>
                    <div style={{ minWidth: '150px' }}>
                      <strong>{company.name}</strong>
                      {company.address && (
                        <div style={{ marginTop: '4px', fontSize: '12px', color: '#666' }}>
                          {company.address}
                        </div>
                      )}
                      {company.city && company.country && (
                        <div style={{ fontSize: '12px', color: '#666' }}>
                          {company.city}, {company.country}
                        </div>
                      )}
                    </div>
                  </Popup>
                )}
              </Marker>
            );
          })}
        </MapContainer>

        {/* Fullscreen button */}
        {showFullscreenButton && !isFullscreenMode && (
          <TouchableOpacity
            style={[styles.fullscreenButton, { backgroundColor: colors.primary }]}
            onPress={() => setIsFullscreen(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="expand" size={28} color="#ffffff" />
          </TouchableOpacity>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Normal map view */}
      {!isFullscreen && (
        <View style={[styles.container, { height }]}>
          {renderMapContent(false)}
        </View>
      )}

      {/* Fullscreen modal */}
      <Modal
        visible={isFullscreen}
        animationType="fade"
        transparent={false}
        onRequestClose={() => setIsFullscreen(false)}
      >
        <View style={styles.fullscreenModal}>
          {/* Close button */}
          <TouchableOpacity
            style={[styles.closeButton, { backgroundColor: colors.primary }]}
            onPress={() => setIsFullscreen(false)}
            activeOpacity={0.8}
          >
            <Ionicons name="close" size={32} color="#ffffff" />
          </TouchableOpacity>

          {/* Fullscreen map */}
          <View style={styles.fullscreenContainer}>
            {renderMapContent(true)}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
  },
  fullscreenContainer: {
    width: '100%',
    height: '100%',
  },
  fullscreenModal: {
    flex: 1,
    backgroundColor: '#000',
  },
  fullscreenButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    borderRadius: 12,
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
    borderWidth: 2,
    borderColor: '#ffffff',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
      web: {
        boxShadow: '0 4px 12px rgba(99, 102, 241, 0.5), 0 0 0 2px rgba(255, 255, 255, 0.3)',
        cursor: 'pointer',
      },
    }),
  },
  closeButton: {
    position: 'absolute',
    top: Platform.OS === 'web' ? 20 : 50,
    right: 20,
    borderRadius: 24,
    width: 52,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1001,
    borderWidth: 2,
    borderColor: '#ffffff',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
      web: {
        boxShadow: '0 4px 12px rgba(99, 102, 241, 0.5), 0 0 0 2px rgba(255, 255, 255, 0.3)',
        cursor: 'pointer',
      },
    }),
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
  },
});



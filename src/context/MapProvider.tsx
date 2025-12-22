import React, { createContext, useContext, ReactNode } from 'react';

interface MapContextType {
  // Deprecated: Native maps now use OSM via WebView (Leaflet).
  // This context remains only to avoid breaking old imports if any.
  MapView: null;
  Marker: null;
  UrlTile: null;
  isLoaded: true;
  loadError: null;
}

const MapContext = createContext<MapContextType | undefined>(undefined);

interface MapProviderProps {
  children: ReactNode;
}

export function MapProvider({ children }: MapProviderProps) {
  const value: MapContextType = {
    MapView: null,
    Marker: null,
    UrlTile: null,
    isLoaded: true,
    loadError: null,
  };

  return <MapContext.Provider value={value}>{children}</MapContext.Provider>;
}

export function useMap() {
  const context = useContext(MapContext);
  if (context === undefined) {
    throw new Error('useMap must be used within a MapProvider');
  }
  return context;
}

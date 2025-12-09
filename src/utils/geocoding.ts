/**
 * Geocoding utility using OpenStreetMap Nominatim API (free, no API key required)
 */

export interface GeocodeResult {
  latitude: number;
  longitude: number;
  display_name: string;
}

/**
 * Geocode an address to get latitude and longitude
 * Uses OpenStreetMap Nominatim API (free, no API key required)
 */
export async function geocodeAddress(
  address: string,
  city?: string,
  country?: string
): Promise<GeocodeResult | null> {
  if (!address || !address.trim()) {
    return null;
  }

  try {
    // Build the query string
    let query = address.trim();
    if (city) {
      query += `, ${city}`;
    }
    if (country) {
      query += `, ${country}`;
    }

    // Use Nominatim API (OpenStreetMap's geocoding service)
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`;
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'AysnoApp/1.0', // Required by Nominatim
      },
    });

    if (!response.ok) {
      console.error('Geocoding API error:', response.statusText);
      return null;
    }

    const data = await response.json();

    if (!data || data.length === 0) {
      console.warn('No geocoding results found for:', query);
      return null;
    }

    const result = data[0];
    return {
      latitude: parseFloat(result.lat),
      longitude: parseFloat(result.lon),
      display_name: result.display_name,
    };
  } catch (error) {
    console.error('Geocoding error:', error);
    return null;
  }
}

/**
 * Reverse geocode: Get address from latitude and longitude
 */
export async function reverseGeocode(
  latitude: number,
  longitude: number
): Promise<string | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`;
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'AysnoApp/1.0',
      },
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    return data.display_name || null;
  } catch (error) {
    console.error('Reverse geocoding error:', error);
    return null;
  }
}


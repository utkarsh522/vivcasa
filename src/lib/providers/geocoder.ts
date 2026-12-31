export interface GeocodeResult {
  label: string;
  city: string;
  locality: string;
  adminArea1?: string;
  countryCode: string;
  postalCode?: string;
  lat: number;
  lng: number;
}

export interface GeocoderProvider {
  search(query: string, limit?: number): Promise<GeocodeResult[]>;
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    name?: string;
    city?: string;
    district?: string;
    locality?: string;
    state?: string;
    countrycode?: string;
    postcode?: string;
    country?: string;
  };
}

class PhotonGeocoder implements GeocoderProvider {
  async search(query: string, limit = 5): Promise<GeocodeResult[]> {
    const url = new URL("https://photon.komoot.io/api/");
    url.searchParams.set("q", query);
    url.searchParams.set("limit", String(limit));

    const res = await fetch(url.toString(), {
      headers: { "User-Agent": "ViVCASA/0.1 (geocoding-adapter)" },
      next: { revalidate: 3600 },
    });

    if (!res.ok) return [];
    const data = (await res.json()) as { features?: PhotonFeature[] };

    const results: GeocodeResult[] = [];
    for (const f of data.features ?? []) {
      const coords = f.geometry?.coordinates;
      const p = f.properties;
      if (!coords || !p?.countrycode) continue;
      const city = p.city ?? p.district ?? p.name ?? "";
      const locality = p.locality ?? p.district ?? p.name ?? city;
      const label = [p.name, p.city, p.state, p.country]
        .filter(Boolean)
        .join(", ");
      results.push({
        label: label || query,
        city,
        locality,
        adminArea1: p.state,
        countryCode: p.countrycode.toUpperCase(),
        postalCode: p.postcode,
        lng: coords[0],
        lat: coords[1],
      });
    }
    return results;
  }
}

export function getGeocoder(): GeocoderProvider {
  // Future: check process.env.GEOCODER_PROVIDER === "mapbox" and return MapboxGeocoder
  return new PhotonGeocoder();
}

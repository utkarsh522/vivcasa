"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Loader2, MapPin, Search } from "lucide-react";
import { configureMapLibre } from "@/lib/map/setup";
import type { GeocodeResult } from "@/lib/providers/geocoder";

interface MapPinPickerProps {
  lat: number;
  lng: number;
  onLocationChange: (coords: { lat: number; lng: number }) => void;
  onSelectAddress?: (result: GeocodeResult) => void;
}

const TILE_STYLE =
  "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";

export function MapPinPicker({
  lat,
  lng,
  onLocationChange,
  onSelectAddress,
}: MapPinPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    configureMapLibre();

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: TILE_STYLE,
      center: [lng, lat],
      zoom: 12,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    const marker = new maplibregl.Marker({
      color: "#1d4d42",
      draggable: true,
    })
      .setLngLat([lng, lat])
      .addTo(map);

    marker.on("dragend", () => {
      const pos = marker.getLngLat();
      onLocationChange({
        lat: Number(pos.lat.toFixed(6)),
        lng: Number(pos.lng.toFixed(6)),
      });
    });

    map.on("click", (e: maplibregl.MapMouseEvent) => {
      marker.setLngLat(e.lngLat);
      onLocationChange({
        lat: Number(e.lngLat.lat.toFixed(6)),
        lng: Number(e.lngLat.lng.toFixed(6)),
      });
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      marker.remove();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Intentionally initialize map once on mount; position updates handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    markerRef.current.setLngLat([lng, lat]);
    mapRef.current.flyTo({ center: [lng, lat], zoom: 14, duration: 600 });
  }, [lat, lng]);

  async function handleSearch() {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchError("Type at least 2 characters to search.");
      return;
    }
    setSearching(true);
    setSearchError(null);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}`);
      const data = (await res.json()) as {
        results?: GeocodeResult[];
        error?: string;
      };
      if (!res.ok) {
        setSearchError(data.error ?? "Location lookup failed.");
        setResults([]);
      } else {
        setResults(data.results ?? []);
        if ((data.results ?? []).length === 0) {
          setSearchError("No matching locations found. Try a broader city name.");
        }
      }
    } catch {
      setSearchError("Could not reach geocoding service.");
    } finally {
      setSearching(false);
    }
  }

  function handleSelect(result: GeocodeResult) {
    setResults([]);
    setQuery(result.label);
    onLocationChange({
      lat: Number(result.lat.toFixed(6)),
      lng: Number(result.lng.toFixed(6)),
    });
    onSelectAddress?.(result);
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleSearch();
                }
              }}
              placeholder="Search neighborhood, street, city, or postcode..."
              className="w-full rounded-xl border border-border bg-surface py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
            />
          </div>
          <button
            type="button"
            onClick={() => void handleSearch()}
            disabled={searching}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-surface-muted disabled:opacity-60"
          >
            {searching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <span>Find</span>
            )}
          </button>
        </div>

        {results.length > 0 && (
          <ul className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-xl border border-border bg-surface shadow-lg">
            {results.map((item, idx) => (
              <li key={`${item.lat}-${item.lng}-${idx}`}>
                <button
                  type="button"
                  onClick={() => handleSelect(item)}
                  className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left text-sm transition hover:bg-surface-muted"
                >
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <span>{item.label}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {searchError && (
        <p className="text-xs text-warm">{searchError}</p>
      )}

      <div className="overflow-hidden rounded-2xl border border-border">
        <div ref={containerRef} className="h-72 w-full bg-surface-muted" />
      </div>

      <p className="text-xs text-muted-foreground">
        Click anywhere on the map or drag the green pin to fine-tune the
        position. Current coordinates:{" "}
        <span className="font-medium text-foreground">
          {lat.toFixed(5)}, {lng.toFixed(5)}
        </span>
      </p>
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { configureMapLibre } from "@/lib/map/setup";

interface ListingDetailMapProps {
  lat: number;
  lng: number;
  approximate?: boolean;
}

const TILE_STYLE =
  "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";

export function ListingDetailMap({
  lat,
  lng,
  approximate = false,
}: ListingDetailMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    configureMapLibre();

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: TILE_STYLE,
      center: [lng, lat],
      zoom: approximate ? 13 : 15,
    });

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      "top-right",
    );

    if (approximate) {
      map.on("load", () => {
        map.addSource("approx-zone", {
          type: "geojson",
          data: {
            type: "Feature",
            geometry: { type: "Point", coordinates: [lng, lat] },
            properties: {},
          },
        });
        map.addLayer({
          id: "approx-circle",
          type: "circle",
          source: "approx-zone",
          paint: {
            "circle-radius": 52,
            "circle-color": "#1d4d42",
            "circle-opacity": 0.18,
            "circle-stroke-width": 2,
            "circle-stroke-color": "#1d4d42",
          },
        });
      });
    } else {
      new maplibregl.Marker({ color: "#1d4d42" })
        .setLngLat([lng, lat])
        .addTo(map);
    }

    return () => {
      map.remove();
    };
  }, [lat, lng, approximate]);

  return (
    <div className="overflow-hidden rounded-2xl border border-border">
      <div ref={containerRef} className="h-72 w-full bg-surface-muted" />
    </div>
  );
}

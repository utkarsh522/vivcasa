"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { RefreshCw } from "lucide-react";
import { configureMapLibre } from "@/lib/map/setup";
import { formatMoney } from "@/lib/currency";
import type { SearchListingItem } from "@/lib/properties/search";

interface ExploreMapProps {
  listings: SearchListingItem[];
  highlightedId: string | null;
  onHighlight: (id: string | null) => void;
  onSearchBounds: (bbox: string) => void;
  loading?: boolean;
}

const TILE_STYLE =
  "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";

export function ExploreMap({
  listings,
  highlightedId,
  onHighlight,
  onSearchBounds,
  loading = false,
}: ExploreMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, { marker: maplibregl.Marker; el: HTMLButtonElement }>>(
    new Map(),
  );
  const hasFittedRef = useRef(false);
  const [moved, setMoved] = useState(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    configureMapLibre();

    const firstWithCoords = listings.find((l) => l.lat != null && l.lng != null);
    const center: [number, number] = firstWithCoords
      ? [firstWithCoords.lng!, firstWithCoords.lat!]
      : [20, 20];

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: TILE_STYLE,
      center,
      zoom: firstWithCoords ? 11 : 1.5,
    });

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      "top-right",
    );

    map.on("moveend", () => {
      if (hasFittedRef.current) {
        setMoved(true);
      }
    });

    mapRef.current = map;
    const markers = markersRef.current;

    return () => {
      markers.forEach(({ marker }) => marker.remove());
      markers.clear();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync markers whenever listings change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach(({ marker }) => marker.remove());
    markersRef.current.clear();

    const bounds = new maplibregl.LngLatBounds();
    let count = 0;

    for (const item of listings) {
      if (item.lat == null || item.lng == null) continue;

      const el = document.createElement("button");
      el.type = "button";
      el.className =
        "rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-bold text-foreground shadow-md transition hover:z-10 hover:scale-105 hover:bg-accent hover:text-white";
      el.textContent = formatMoney(BigInt(item.priceMinor), item.currencyCode);

      el.addEventListener("mouseenter", () => onHighlight(item.id));
      el.addEventListener("mouseleave", () => onHighlight(null));

      const popupHtml = `
        <div style="font-family: inherit; max-width: 220px;">
          <a href="/listings/${encodeURIComponent(item.slug)}" style="text-decoration:none; color:#181a18;">
            ${
              item.coverUrl
                ? `<img src="${item.coverUrl.replace(/"/g, "&quot;")}" alt="" style="width:100%;height:110px;object-fit:cover;border-radius:8px;margin-bottom:6px;" />`
                : ""
            }
            <div style="font-weight:700;font-size:13px;">${formatMoney(
              BigInt(item.priceMinor),
              item.currencyCode,
            )}${item.pricePeriod === "monthly" ? "/mo" : ""}</div>
            <div style="font-size:12px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${item.title
              .replace(/</g, "&lt;")
              .replace(/>/g, "&gt;")}</div>
            <div style="font-size:11px;color:#5c615b;margin-top:2px;">${item.locality
              .replace(/</g, "&lt;")
              .replace(/>/g, "&gt;")}, ${item.city
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")}</div>
          </a>
        </div>
      `;

      const popup = new maplibregl.Popup({ offset: 18, closeButton: false }).setHTML(
        popupHtml,
      );

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([item.lng, item.lat])
        .setPopup(popup)
        .addTo(map);

      markersRef.current.set(item.id, { marker, el });
      bounds.extend([item.lng, item.lat]);
      count += 1;
    }

    if (count > 0 && !hasFittedRef.current) {
      hasFittedRef.current = true;
      map.fitBounds(bounds, { padding: 60, maxZoom: 13, duration: 500 });
      setMoved(false);
    }
  }, [listings, onHighlight]);

  // Highlight active card pin
  useEffect(() => {
    markersRef.current.forEach(({ el }, id) => {
      if (id === highlightedId) {
        el.style.backgroundColor = "#1d4d42";
        el.style.color = "#ffffff";
        el.style.transform = "scale(1.12)";
        el.style.zIndex = "20";
      } else {
        el.style.backgroundColor = "";
        el.style.color = "";
        el.style.transform = "";
        el.style.zIndex = "";
      }
    });
  }, [highlightedId]);

  function handleSearchArea() {
    const map = mapRef.current;
    if (!map) return;
    const b = map.getBounds();
    const bbox = [
      b.getWest().toFixed(5),
      b.getSouth().toFixed(5),
      b.getEast().toFixed(5),
      b.getNorth().toFixed(5),
    ].join(",");
    setMoved(false);
    onSearchBounds(bbox);
  }

  return (
    <div className="relative h-full min-h-[420px] w-full overflow-hidden rounded-2xl border border-border bg-surface-muted">
      <div ref={containerRef} className="h-full min-h-[420px] w-full" />

      {moved && (
        <button
          type="button"
          onClick={handleSearchArea}
          disabled={loading}
          className="absolute left-1/2 top-4 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-xs font-semibold text-foreground shadow-lg transition hover:bg-surface-muted disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Search this area</span>
        </button>
      )}
    </div>
  );
}

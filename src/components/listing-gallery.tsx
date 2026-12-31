"use client";

import { useState } from "react";
import { Building2, ChevronLeft, ChevronRight } from "lucide-react";

interface GalleryItem {
  id: string;
  publicUrl: string;
}

interface ListingGalleryProps {
  title: string;
  items: GalleryItem[];
}

export function ListingGallery({ title, items }: ListingGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (items.length === 0) {
    return (
      <div className="flex aspect-[16/9] w-full flex-col items-center justify-center rounded-2xl border border-border bg-surface-muted text-muted-foreground">
        <Building2 className="h-10 w-10" />
        <p className="mt-2 text-sm">No photos uploaded yet</p>
      </div>
    );
  }

  const current = items[activeIndex] ?? items[0];

  function prev() {
    setActiveIndex((i) => (i === 0 ? items.length - 1 : i - 1));
  }

  function next() {
    setActiveIndex((i) => (i === items.length - 1 ? 0 : i + 1));
  }

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-surface-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current.publicUrl}
          alt={`${title} — photo ${activeIndex + 1}`}
          className="aspect-[16/9] w-full object-cover"
        />

        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-foreground shadow-md backdrop-blur transition hover:bg-surface"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-foreground shadow-md backdrop-blur transition hover:bg-surface"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">
              {activeIndex + 1} / {items.length}
            </span>
          </>
        )}
      </div>

      {items.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                idx === activeIndex
                  ? "border-accent"
                  : "border-transparent opacity-75 hover:opacity-100"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.publicUrl}
                alt={`${title} thumbnail ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

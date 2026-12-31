"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { List, Map as MapIcon, Search, SlidersHorizontal } from "lucide-react";
import type { AreaUnit } from "@/lib/units";
import type { SearchListingItem } from "@/lib/properties/search";
import { ListingCard } from "@/components/listing-card";
import { ExploreMap } from "@/components/explore-map";

interface InitialFilters {
  purpose: string;
  q: string;
  country: string;
  city: string;
  type: string;
  beds: string;
  furnishing: string;
  sort: string;
}

interface ExploreClientProps {
  initialItems: SearchListingItem[];
  initialTotal: number;
  initialFilters: InitialFilters;
  dbReady: boolean;
  preferredCurrency: string;
  preferredAreaUnit: AreaUnit;
  exchangeRates: Record<string, number>;
  savedIds: string[];
  heading: string;
  subtitle: string;
  basePath?: string;
}

export function ExploreClient({
  initialItems,
  initialTotal,
  initialFilters,
  dbReady,
  preferredCurrency,
  preferredAreaUnit,
  exchangeRates,
  savedIds,
  heading,
  subtitle,
  basePath = "/explore",
}: ExploreClientProps) {
  const router = useRouter();
  const [items, setItems] = useState<SearchListingItem[]>(initialItems);
  const [total, setTotal] = useState<number>(initialTotal);
  const [filters, setFilters] = useState<InitialFilters>(initialFilters);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");

  const savedSet = new Set(savedIds);

  const runSearch = useCallback(
    async (next: InitialFilters, bbox?: string) => {
      const qs = new URLSearchParams();
      if (next.purpose) qs.set("purpose", next.purpose);
      if (next.q.trim()) qs.set("q", next.q.trim());
      if (next.country) qs.set("country", next.country);
      if (next.city) qs.set("city", next.city);
      if (next.type) qs.set("type", next.type);
      if (next.beds) qs.set("beds", next.beds);
      if (next.furnishing) qs.set("furnishing", next.furnishing);
      if (next.sort && next.sort !== "newest") qs.set("sort", next.sort);

      const urlQs = qs.toString();
      if (!bbox) {
        router.replace(urlQs ? `${basePath}?${urlQs}` : basePath, {
          scroll: false,
        });
      }

      if (bbox) qs.set("bbox", bbox);

      setLoading(true);
      try {
        const res = await fetch(`/api/properties/search?${qs.toString()}`);
        const data = (await res.json()) as {
          items?: SearchListingItem[];
          total?: number;
        };
        setItems(data.items ?? []);
        setTotal(data.total ?? 0);
      } finally {
        setLoading(false);
      }
    },
    [basePath, router],
  );

  function updateFilter(key: keyof InitialFilters, value: string, immediate = false) {
    const next = { ...filters, [key]: value };
    setFilters(next);
    if (immediate) {
      void runSearch(next);
    }
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Header + Filter Bar */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {heading}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {subtitle}{" "}
              <span className="font-medium text-foreground">
                · {total} {total === 1 ? "home" : "homes"}
              </span>
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-border bg-surface p-1 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileView("list")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                mobileView === "list"
                  ? "bg-accent text-white"
                  : "text-muted-foreground"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setMobileView("map")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                mobileView === "map"
                  ? "bg-accent text-white"
                  : "text-muted-foreground"
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch(filters);
          }}
          className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface p-2.5"
        >
          <select
            value={filters.purpose}
            onChange={(e) => updateFilter("purpose", e.target.value, true)}
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm font-medium outline-none focus:border-accent"
          >
            <option value="">Rent &amp; Buy</option>
            <option value="rent">Rent</option>
            <option value="sale">Buy</option>
          </select>

          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => updateFilter("q", e.target.value)}
              placeholder="City, locality, or title"
              className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-sm outline-none focus:border-accent"
            />
          </div>

          <select
            value={filters.type}
            onChange={(e) => updateFilter("type", e.target.value, true)}
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
          >
            <option value="">Any type</option>
            <option value="apartment">Apartment</option>
            <option value="house">House</option>
            <option value="villa">Villa</option>
            <option value="studio">Studio</option>
          </select>

          <select
            value={filters.beds}
            onChange={(e) => updateFilter("beds", e.target.value, true)}
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
          >
            <option value="">Any beds</option>
            <option value="1">1+ bd</option>
            <option value="2">2+ bd</option>
            <option value="3">3+ bd</option>
            <option value="4">4+ bd</option>
          </select>

          <select
            value={filters.furnishing}
            onChange={(e) => updateFilter("furnishing", e.target.value, true)}
            className="hidden rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent sm:flex"
          >
            <option value="">Any furnishing</option>
            <option value="furnished">Furnished</option>
            <option value="semi_furnished">Semi-furnished</option>
            <option value="unfurnished">Unfurnished</option>
          </select>

          <select
            value={filters.sort}
            onChange={(e) => updateFilter("sort", e.target.value, true)}
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:opacity-60"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{loading ? "..." : "Apply"}</span>
          </button>
        </form>
      </div>

      {/* Split Results + Map */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        {/* List Pane */}
        <div className={mobileView === "map" ? "hidden lg:block" : "block"}>
          {!dbReady ? (
            <div className="rounded-2xl border border-warm/30 bg-warm/10 p-8 text-center text-sm text-foreground">
              Add your Supabase database password to <code>DATABASE_URL</code> in{" "}
              <code>.env.local</code> to load live listings.
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
              <p className="text-base font-semibold text-foreground">
                No matching homes found
              </p>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Try clearing a filter, zooming out on the map, or publish the
                first listing in this area.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const cleared: InitialFilters = {
                      purpose: "",
                      q: "",
                      country: "",
                      city: "",
                      type: "",
                      beds: "",
                      furnishing: "",
                      sort: "newest",
                    };
                    setFilters(cleared);
                    void runSearch(cleared);
                  }}
                  className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-muted"
                >
                  Clear filters
                </button>
                <Link
                  href="/list-property"
                  className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
                >
                  List a property
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {items.map((item) => (
                <ListingCard
                  key={item.id}
                  listing={item}
                  preferredCurrency={preferredCurrency}
                  preferredAreaUnit={preferredAreaUnit}
                  exchangeRates={exchangeRates}
                  isSaved={savedSet.has(item.id)}
                  isHighlighted={highlightedId === item.id}
                  onMouseEnter={() => setHighlightedId(item.id)}
                  onMouseLeave={() => setHighlightedId(null)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Sticky Map Pane */}
        <div
          className={`${
            mobileView === "list" ? "hidden lg:block" : "block"
          } lg:sticky lg:top-20 lg:h-[calc(100vh-7rem)]`}
        >
          <ExploreMap
            listings={items}
            highlightedId={highlightedId}
            onHighlight={setHighlightedId}
            onSearchBounds={(bbox) => void runSearch(filters, bbox)}
            loading={loading}
          />
        </div>
      </div>
    </div>
  );
}

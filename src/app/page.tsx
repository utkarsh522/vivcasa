import Link from "next/link";
import {
  ArrowRight,
  Globe2,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getCurrentProfile } from "@/lib/auth/session";
import {
  getExchangeRateMap,
  getSavedPropertyIds,
  searchProperties,
} from "@/lib/properties/search";
import { ListingCard } from "@/components/listing-card";
import messages from "@/messages/en.json";

const FEATURED_MARKETS = [
  { city: "Bengaluru", slug: "bengaluru", country: "IN", label: "India · INR" },
  { city: "London", slug: "london", country: "GB", label: "United Kingdom · GBP" },
  { city: "Dubai", slug: "dubai", country: "AE", label: "UAE · AED" },
  { city: "New York", slug: "new-york", country: "US", label: "United States · USD" },
];

export default async function HomePage() {
  const [profile, exchangeRates, recent] = await Promise.all([
    getCurrentProfile().catch(() => null),
    getExchangeRateMap(),
    searchProperties({ limit: 6, sort: "newest" }).catch(() => ({
      items: [],
      total: 0,
      dbReady: false,
    })),
  ]);

  const savedIds = new Set(await getSavedPropertyIds(profile?.id));

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
              <Globe2 className="h-3.5 w-3.5" />
              {messages.home.eyebrow}
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              {messages.home.title}
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
              {messages.home.subtitle}
            </p>
          </div>

          {/* Search bar */}
          <form
            action="/explore"
            method="get"
            className="mt-10 grid max-w-3xl gap-3 rounded-2xl border border-border bg-background p-3 shadow-sm sm:grid-cols-[140px_1fr_auto]"
          >
            <select
              name="purpose"
              aria-label="Listing purpose"
              defaultValue="rent"
              className="rounded-xl border border-border bg-surface px-3 py-2.5 text-sm font-medium text-foreground outline-none focus:border-accent"
            >
              <option value="rent">{messages.home.rent}</option>
              <option value="sale">{messages.home.sale}</option>
            </select>

            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                name="q"
                placeholder={messages.home.searchPlaceholder}
                className="w-full rounded-xl border border-border bg-surface py-2.5 pl-9 pr-3 text-sm text-foreground outline-none focus:border-accent"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover"
            >
              <span>{messages.home.searchCta}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </section>

      {/* Value props */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Globe2 className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-foreground">
              Multi-region by design
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Browse prices in your preferred currency (USD, INR, EUR, GBP, AED
              &amp; more) and toggle effortlessly between sq ft and m².
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-foreground">
              Phone-verified listings
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Owners verify their phone before publishing, and community
              reporting keeps fraudulent or stale listings out of search.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-foreground">
              Direct owner inquiries
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Send structured inquiries, request property tours, or reveal
              direct phone and WhatsApp contact with a single verified account.
            </p>
          </div>
        </div>
      </section>

      {/* Latest live listings (shown once listings are published) */}
      {recent.items.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                Latest homes
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Freshly published residential listings.
              </p>
            </div>
            <Link
              href="/explore"
              className="text-sm font-medium text-accent hover:underline"
            >
              Explore all →
            </Link>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recent.items.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                preferredCurrency={profile?.preferredCurrency?.trim() || "USD"}
                preferredAreaUnit={profile?.preferredAreaUnit ?? "sqft"}
                exchangeRates={exchangeRates}
                isSaved={savedIds.has(item.id)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Launch Regions (SEO routes) */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Explore launch regions
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Built on PostGIS spatial search to scale from your first city to
              global coverage.
            </p>
          </div>
          <Link
            href="/explore"
            className="hidden text-sm font-medium text-accent hover:underline sm:inline-flex"
          >
            View all →
          </Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED_MARKETS.map((market) => (
            <Link
              key={`${market.country}-${market.city}`}
              href={`/explore/${market.country.toLowerCase()}/${market.slug}`}
              className="group rounded-2xl border border-border bg-surface p-5 transition hover:border-accent/40 hover:shadow-sm"
            >
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 text-accent" />
                <span>{market.label}</span>
              </div>
              <p className="mt-3 text-lg font-semibold text-foreground group-hover:text-accent">
                {market.city}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Browse homes →
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

import Link from "next/link";
import { Heart } from "lucide-react";
import { getCurrentProfile, requireAuth } from "@/lib/auth/session";
import { getExchangeRateMap, getSavedProperties } from "@/lib/properties/search";
import { isDatabaseConfigured } from "@/lib/utils";
import { ListingCard } from "@/components/listing-card";

export default async function SavedPropertiesPage() {
  const user = await requireAuth("/dashboard/saved");
  const dbReady = isDatabaseConfigured();
  const [profile, exchangeRates, items] = await Promise.all([
    dbReady ? getCurrentProfile().catch(() => null) : Promise.resolve(null),
    getExchangeRateMap(),
    dbReady ? getSavedProperties(user.id) : Promise.resolve([]),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight text-foreground">
        Saved homes
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Homes you&apos;ve bookmarked across cities and currencies.
      </p>

      {!dbReady && (
        <div className="mt-6 rounded-2xl border border-warm/30 bg-warm/10 p-4 text-sm text-foreground">
          Add your Supabase database password to <code>DATABASE_URL</code> in{" "}
          <code>.env.local</code> to load saved properties.
        </div>
      )}

      {items.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center">
          <Heart className="h-9 w-9 text-accent" />
          <p className="mt-3 text-base font-semibold text-foreground">
            No saved homes yet
          </p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Tap the heart icon on any listing in Explore to compare your
            favorites here.
          </p>
          <Link
            href="/explore"
            className="mt-5 inline-flex rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            Browse listings
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <ListingCard
              key={item.id}
              listing={item}
              preferredCurrency={profile?.preferredCurrency?.trim() || "USD"}
              preferredAreaUnit={profile?.preferredAreaUnit ?? "sqft"}
              exchangeRates={exchangeRates}
              isSaved
            />
          ))}
        </div>
      )}
    </div>
  );
}

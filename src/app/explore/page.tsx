import { getCurrentProfile } from "@/lib/auth/session";
import {
  getExchangeRateMap,
  getSavedPropertyIds,
  searchProperties,
} from "@/lib/properties/search";
import { ExploreClient } from "@/components/explore-client";

interface ExplorePageProps {
  searchParams: Promise<{
    purpose?: string;
    q?: string;
    country?: string;
    city?: string;
    type?: string;
    beds?: string;
    furnishing?: string;
    sort?: string;
  }>;
}

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const sp = await searchParams;
  const purpose =
    sp.purpose === "rent" || sp.purpose === "sale" ? sp.purpose : undefined;
  const type =
    sp.type && ["apartment", "house", "villa", "studio"].includes(sp.type)
      ? (sp.type as "apartment" | "house" | "villa" | "studio")
      : undefined;
  const furnishing =
    sp.furnishing &&
    ["unfurnished", "semi_furnished", "furnished"].includes(sp.furnishing)
      ? (sp.furnishing as "unfurnished" | "semi_furnished" | "furnished")
      : undefined;
  const sort =
    sp.sort && ["newest", "price_asc", "price_desc"].includes(sp.sort)
      ? (sp.sort as "newest" | "price_asc" | "price_desc")
      : "newest";

  const [profile, exchangeRates] = await Promise.all([
    getCurrentProfile().catch(() => null),
    getExchangeRateMap(),
  ]);

  const [{ items, total, dbReady }, savedIds] = await Promise.all([
    searchProperties({
      purpose,
      q: sp.q,
      country: sp.country,
      city: sp.city,
      propertyType: type,
      bedrooms: sp.beds ? Number(sp.beds) : undefined,
      furnishing,
      sort,
    }),
    getSavedPropertyIds(profile?.id),
  ]);

  const heading =
    purpose === "sale"
      ? "Homes for sale"
      : purpose === "rent"
        ? "Homes for rent"
        : "Explore residential homes";

  return (
    <ExploreClient
      initialItems={items}
      initialTotal={total}
      dbReady={dbReady}
      preferredCurrency={profile?.preferredCurrency?.trim() || "USD"}
      preferredAreaUnit={profile?.preferredAreaUnit ?? "sqft"}
      exchangeRates={exchangeRates}
      savedIds={savedIds}
      heading={heading}
      subtitle={
        sp.q
          ? `Results matching "${sp.q}"`
          : "Live map search powered by PostGIS"
      }
      initialFilters={{
        purpose: purpose ?? "",
        q: sp.q ?? "",
        country: sp.country ?? "",
        city: sp.city ?? "",
        type: type ?? "",
        beds: sp.beds ?? "",
        furnishing: furnishing ?? "",
        sort,
      }}
    />
  );
}

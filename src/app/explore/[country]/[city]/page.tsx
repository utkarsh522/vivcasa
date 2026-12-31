import type { Metadata } from "next";
import { getCurrentProfile } from "@/lib/auth/session";
import {
  getExchangeRateMap,
  getSavedPropertyIds,
  searchProperties,
} from "@/lib/properties/search";
import { ExploreClient } from "@/components/explore-client";

interface CityExplorePageProps {
  params: Promise<{ country: string; city: string }>;
  searchParams: Promise<{
    purpose?: string;
    type?: string;
    beds?: string;
    furnishing?: string;
    sort?: string;
  }>;
}

function unslug(slug: string): string {
  return decodeURIComponent(slug)
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function generateMetadata({
  params,
}: CityExplorePageProps): Promise<Metadata> {
  const { country, city } = await params;
  const cityLabel = unslug(city);
  const countryCode = country.toUpperCase();
  return {
    title: `Homes for Rent & Sale in ${cityLabel}, ${countryCode}`,
    description: `Browse verified apartments, houses, villas, and studios for rent and sale in ${cityLabel}, ${countryCode} on ViVCASA.`,
  };
}

export default async function CityExplorePage({
  params,
  searchParams,
}: CityExplorePageProps) {
  const { country, city } = await params;
  const sp = await searchParams;
  const countryCode = country.toUpperCase();
  const cityLabel = unslug(city);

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
      country: countryCode,
      city: cityLabel,
      propertyType: type,
      bedrooms: sp.beds ? Number(sp.beds) : undefined,
      furnishing,
      sort,
    }),
    getSavedPropertyIds(profile?.id),
  ]);

  return (
    <ExploreClient
      initialItems={items}
      initialTotal={total}
      dbReady={dbReady}
      preferredCurrency={profile?.preferredCurrency?.trim() || "USD"}
      preferredAreaUnit={profile?.preferredAreaUnit ?? "sqft"}
      exchangeRates={exchangeRates}
      savedIds={savedIds}
      heading={`Homes in ${cityLabel}`}
      subtitle={`Residential listings in ${cityLabel}, ${countryCode}`}
      basePath={`/explore/${country.toLowerCase()}/${city.toLowerCase()}`}
      initialFilters={{
        purpose: purpose ?? "",
        q: "",
        country: countryCode,
        city: cityLabel,
        type: type ?? "",
        beds: sp.beds ?? "",
        furnishing: furnishing ?? "",
        sort,
      }}
    />
  );
}

import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "@/db";
import {
  amenities,
  exchangeRates,
  profiles,
  properties,
  propertyAmenities,
  propertyMedia,
  savedProperties,
} from "@/db/schema";
import { toMinorUnits, type CurrencyCode } from "@/lib/currency";
import { isDatabaseConfigured } from "@/lib/utils";

export interface PropertySearchFilters {
  purpose?: "rent" | "sale";
  q?: string;
  country?: string;
  city?: string;
  propertyType?: "apartment" | "house" | "villa" | "studio";
  bedrooms?: number;
  furnishing?: "unfurnished" | "semi_furnished" | "furnished";
  minPrice?: number;
  maxPrice?: number;
  sort?: "newest" | "price_asc" | "price_desc";
  bbox?: { west: number; south: number; east: number; north: number };
  limit?: number;
  offset?: number;
}

export interface SearchListingItem {
  id: string;
  slug: string;
  title: string;
  purpose: "rent" | "sale";
  propertyType: "apartment" | "house" | "villa" | "studio";
  priceMinor: string; // Serialized bigint for safe client JSON
  currencyCode: string;
  pricePeriod: "total" | "monthly" | "yearly";
  bedrooms: number;
  bathrooms: number;
  areaSqm: number;
  furnishing: "unfurnished" | "semi_furnished" | "furnished";
  city: string;
  locality: string;
  countryCode: string;
  hideExactAddress: boolean;
  isFeatured: boolean;
  lat: number | null;
  lng: number | null;
  coverUrl: string | null;
  publishedAt: string | null;
}

export const FALLBACK_USD_RATES: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  INR: 84.5,
  AED: 3.6725,
  CAD: 1.38,
  AUD: 1.52,
  SGD: 1.34,
  JPY: 152,
};

export async function getExchangeRateMap(): Promise<Record<string, number>> {
  if (!isDatabaseConfigured()) return FALLBACK_USD_RATES;
  try {
    const rows = await db.select().from(exchangeRates);
    if (rows.length === 0) return FALLBACK_USD_RATES;
    const map: Record<string, number> = { ...FALLBACK_USD_RATES };
    for (const row of rows) {
      map[row.targetCurrency.trim()] = Number(row.rate);
    }
    return map;
  } catch {
    return FALLBACK_USD_RATES;
  }
}

export function parseBbox(raw?: string | null) {
  if (!raw) return undefined;
  const parts = raw.split(",").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return undefined;
  const [west, south, east, north] = parts;
  if (west < -180 || east > 180 || south < -90 || north > 90) return undefined;
  if (west >= east || south >= north) return undefined;
  return { west, south, east, north };
}

export async function searchProperties(
  filters: PropertySearchFilters,
): Promise<{ items: SearchListingItem[]; total: number; dbReady: boolean }> {
  if (!isDatabaseConfigured()) {
    return { items: [], total: 0, dbReady: false };
  }

  const conditions: SQL[] = [eq(properties.status, "active")];

  if (filters.purpose) {
    conditions.push(eq(properties.purpose, filters.purpose));
  }
  if (filters.propertyType) {
    conditions.push(eq(properties.propertyType, filters.propertyType));
  }
  if (filters.furnishing) {
    conditions.push(eq(properties.furnishing, filters.furnishing));
  }
  if (filters.country && /^[A-Z]{2}$/i.test(filters.country)) {
    conditions.push(eq(properties.countryCode, filters.country.toUpperCase()));
  }
  if (filters.city) {
    conditions.push(ilike(properties.city, `%${filters.city.trim()}%`));
  }
  if (filters.bedrooms != null && filters.bedrooms > 0) {
    conditions.push(gte(properties.bedrooms, filters.bedrooms));
  }
  if (filters.minPrice != null && filters.minPrice > 0) {
    conditions.push(
      gte(properties.priceUsdSnapshot, toMinorUnits(filters.minPrice, "USD")),
    );
  }
  if (filters.maxPrice != null && filters.maxPrice > 0) {
    conditions.push(
      lte(properties.priceUsdSnapshot, toMinorUnits(filters.maxPrice, "USD")),
    );
  }
  if (filters.q && filters.q.trim().length > 0) {
    const pattern = `%${filters.q.trim()}%`;
    conditions.push(
      or(
        ilike(properties.title, pattern),
        ilike(properties.city, pattern),
        ilike(properties.locality, pattern),
        ilike(properties.adminArea1, pattern),
        ilike(properties.postalCode, pattern),
      )!,
    );
  }
  if (filters.bbox) {
    const { west, south, east, north } = filters.bbox;
    conditions.push(
      sql`extensions.ST_Intersects(${properties.location}, extensions.ST_MakeEnvelope(${west}, ${south}, ${east}, ${north}, 4326)::extensions.geography)`,
    );
  }

  const whereClause = and(...conditions);
  const limit = Math.min(Math.max(filters.limit ?? 30, 1), 60);
  const offset = Math.max(filters.offset ?? 0, 0);

  const orderBy =
    filters.sort === "price_asc"
      ? [desc(properties.isFeatured), asc(properties.priceUsdSnapshot)]
      : filters.sort === "price_desc"
        ? [desc(properties.isFeatured), desc(properties.priceUsdSnapshot)]
        : [desc(properties.isFeatured), desc(properties.publishedAt), desc(properties.createdAt)];

  let countRow: { total: number } | undefined;
  let rows: Array<{
    id: string;
    slug: string;
    title: string;
    purpose: "rent" | "sale";
    propertyType: "apartment" | "house" | "villa" | "studio";
    priceMinor: bigint;
    currencyCode: string;
    pricePeriod: "total" | "monthly" | "yearly";
    bedrooms: number;
    bathrooms: string;
    areaSqm: string;
    furnishing: "unfurnished" | "semi_furnished" | "furnished";
    city: string;
    locality: string;
    countryCode: string;
    hideExactAddress: boolean;
    isFeatured: boolean;
    lat: number | null;
    lng: number | null;
    publishedAt: Date | null;
  }>;

  try {
    [countRow] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(properties)
      .where(whereClause);

    rows = await db
      .select({
        id: properties.id,
        slug: properties.slug,
        title: properties.title,
        purpose: properties.purpose,
        propertyType: properties.propertyType,
        priceMinor: properties.priceMinor,
        currencyCode: properties.currencyCode,
        pricePeriod: properties.pricePeriod,
        bedrooms: properties.bedrooms,
        bathrooms: properties.bathrooms,
        areaSqm: properties.areaSqm,
        furnishing: properties.furnishing,
        city: properties.city,
        locality: properties.locality,
        countryCode: properties.countryCode,
        hideExactAddress: properties.hideExactAddress,
        isFeatured: properties.isFeatured,
        lat: sql<number | null>`extensions.ST_Y(${properties.location}::extensions.geometry)`,
        lng: sql<number | null>`extensions.ST_X(${properties.location}::extensions.geometry)`,
        publishedAt: properties.publishedAt,
      })
      .from(properties)
      .where(whereClause)
      .orderBy(...orderBy)
      .limit(limit)
      .offset(offset);
  } catch (err) {
    console.error("[properties/search] database error:", err);
    return { items: [], total: 0, dbReady: false };
  }

  const coverMap = new Map<string, string>();
  if (rows.length > 0) {
    const mediaRows = await db
      .select({
        propertyId: propertyMedia.propertyId,
        publicUrl: propertyMedia.publicUrl,
        isCover: propertyMedia.isCover,
      })
      .from(propertyMedia)
      .where(
        inArray(
          propertyMedia.propertyId,
          rows.map((r) => r.id),
        ),
      )
      .orderBy(desc(propertyMedia.isCover), asc(propertyMedia.sortOrder));

    for (const m of mediaRows) {
      if (!coverMap.has(m.propertyId)) {
        coverMap.set(m.propertyId, m.publicUrl);
      }
    }
  }

  const items: SearchListingItem[] = rows.map((r) => {
    // Slightly obfuscate pin (~300m grid) when owner hides exact address
    const rawLat = r.lat != null ? Number(r.lat) : null;
    const rawLng = r.lng != null ? Number(r.lng) : null;
    const lat =
      rawLat != null && r.hideExactAddress
        ? Math.round(rawLat * 300) / 300
        : rawLat;
    const lng =
      rawLng != null && r.hideExactAddress
        ? Math.round(rawLng * 300) / 300
        : rawLng;

    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      purpose: r.purpose,
      propertyType: r.propertyType,
      priceMinor: r.priceMinor.toString(),
      currencyCode: r.currencyCode.trim(),
      pricePeriod: r.pricePeriod,
      bedrooms: r.bedrooms,
      bathrooms: Number(r.bathrooms),
      areaSqm: Number(r.areaSqm),
      furnishing: r.furnishing,
      city: r.city,
      locality: r.locality,
      countryCode: r.countryCode.trim(),
      hideExactAddress: r.hideExactAddress,
      isFeatured: r.isFeatured,
      lat,
      lng,
      coverUrl: coverMap.get(r.id) ?? null,
      publishedAt: r.publishedAt ? r.publishedAt.toISOString() : null,
    };
  });

  return { items, total: countRow?.total ?? items.length, dbReady: true };
}

export async function getPropertyBySlug(slug: string, viewerId?: string | null) {
  if (!isDatabaseConfigured()) return null;

  const [property] = await db
    .select({
      id: properties.id,
      slug: properties.slug,
      ownerId: properties.ownerId,
      title: properties.title,
      description: properties.description,
      purpose: properties.purpose,
      propertyType: properties.propertyType,
      status: properties.status,
      priceMinor: properties.priceMinor,
      currencyCode: properties.currencyCode,
      pricePeriod: properties.pricePeriod,
      depositMinor: properties.depositMinor,
      maintenanceMinor: properties.maintenanceMinor,
      bedrooms: properties.bedrooms,
      bathrooms: properties.bathrooms,
      areaSqm: properties.areaSqm,
      furnishing: properties.furnishing,
      floorNumber: properties.floorNumber,
      totalFloors: properties.totalFloors,
      parkingSpaces: properties.parkingSpaces,
      yearBuilt: properties.yearBuilt,
      availableFrom: properties.availableFrom,
      countryCode: properties.countryCode,
      adminArea1: properties.adminArea1,
      city: properties.city,
      locality: properties.locality,
      postalCode: properties.postalCode,
      addressLine1: properties.addressLine1,
      hideExactAddress: properties.hideExactAddress,
      isFeatured: properties.isFeatured,
      publishedAt: properties.publishedAt,
      lat: sql<number | null>`extensions.ST_Y(${properties.location}::extensions.geometry)`,
      lng: sql<number | null>`extensions.ST_X(${properties.location}::extensions.geometry)`,
    })
    .from(properties)
    .where(eq(properties.slug, slug))
    .limit(1);

  if (!property) return null;
  if (property.status !== "active" && property.ownerId !== viewerId) {
    return null;
  }

  const [media, linkedAmenities, ownerRows, savedRows] = await Promise.all([
    db
      .select({
        id: propertyMedia.id,
        publicUrl: propertyMedia.publicUrl,
        isCover: propertyMedia.isCover,
        sortOrder: propertyMedia.sortOrder,
      })
      .from(propertyMedia)
      .where(eq(propertyMedia.propertyId, property.id))
      .orderBy(desc(propertyMedia.isCover), asc(propertyMedia.sortOrder)),
    db
      .select({
        id: amenities.id,
        label: amenities.label,
        category: amenities.category,
      })
      .from(propertyAmenities)
      .innerJoin(amenities, eq(propertyAmenities.amenityId, amenities.id))
      .where(eq(propertyAmenities.propertyId, property.id))
      .orderBy(asc(amenities.label)),
    db
      .select({
        fullName: profiles.fullName,
        avatarUrl: profiles.avatarUrl,
        phoneVerifiedAt: profiles.phoneVerifiedAt,
        whatsappEnabled: profiles.whatsappEnabled,
      })
      .from(profiles)
      .where(eq(profiles.id, property.ownerId))
      .limit(1),
    viewerId
      ? db
          .select({ propertyId: savedProperties.propertyId })
          .from(savedProperties)
          .where(
            and(
              eq(savedProperties.profileId, viewerId),
              eq(savedProperties.propertyId, property.id),
            ),
          )
          .limit(1)
      : Promise.resolve([]),
  ]);

  const rawLat = property.lat != null ? Number(property.lat) : null;
  const rawLng = property.lng != null ? Number(property.lng) : null;

  return {
    ...property,
    currencyCode: property.currencyCode.trim() as CurrencyCode,
    countryCode: property.countryCode.trim(),
    bathrooms: Number(property.bathrooms),
    areaSqm: Number(property.areaSqm),
    addressLine1: property.hideExactAddress ? null : property.addressLine1,
    lat:
      rawLat != null && property.hideExactAddress
        ? Math.round(rawLat * 300) / 300
        : rawLat,
    lng:
      rawLng != null && property.hideExactAddress
        ? Math.round(rawLng * 300) / 300
        : rawLng,
    media,
    amenities: linkedAmenities,
    owner: ownerRows[0] ?? null,
    isSaved: savedRows.length > 0,
  };
}

export async function getSavedPropertyIds(
  profileId?: string | null,
): Promise<string[]> {
  if (!profileId || !isDatabaseConfigured()) return [];
  try {
    const rows = await db
      .select({ propertyId: savedProperties.propertyId })
      .from(savedProperties)
      .where(eq(savedProperties.profileId, profileId));
    return rows.map((r) => r.propertyId);
  } catch {
    return [];
  }
}

export async function getSavedProperties(
  profileId: string,
): Promise<SearchListingItem[]> {
  if (!isDatabaseConfigured()) return [];

  const saved = await db
    .select({ propertyId: savedProperties.propertyId })
    .from(savedProperties)
    .where(eq(savedProperties.profileId, profileId))
    .orderBy(desc(savedProperties.createdAt));

  if (saved.length === 0) return [];
  const ids = saved.map((s) => s.propertyId);

  const rows = await db
    .select({
      id: properties.id,
      slug: properties.slug,
      title: properties.title,
      purpose: properties.purpose,
      propertyType: properties.propertyType,
      priceMinor: properties.priceMinor,
      currencyCode: properties.currencyCode,
      pricePeriod: properties.pricePeriod,
      bedrooms: properties.bedrooms,
      bathrooms: properties.bathrooms,
      areaSqm: properties.areaSqm,
      furnishing: properties.furnishing,
      city: properties.city,
      locality: properties.locality,
      countryCode: properties.countryCode,
      hideExactAddress: properties.hideExactAddress,
      isFeatured: properties.isFeatured,
      lat: sql<number | null>`extensions.ST_Y(${properties.location}::extensions.geometry)`,
      lng: sql<number | null>`extensions.ST_X(${properties.location}::extensions.geometry)`,
      publishedAt: properties.publishedAt,
    })
    .from(properties)
    .where(and(inArray(properties.id, ids), eq(properties.status, "active")));

  const coverMap = new Map<string, string>();
  if (rows.length > 0) {
    const mediaRows = await db
      .select({
        propertyId: propertyMedia.propertyId,
        publicUrl: propertyMedia.publicUrl,
        isCover: propertyMedia.isCover,
      })
      .from(propertyMedia)
      .where(
        inArray(
          propertyMedia.propertyId,
          rows.map((r) => r.id),
        ),
      )
      .orderBy(desc(propertyMedia.isCover), asc(propertyMedia.sortOrder));

    for (const m of mediaRows) {
      if (!coverMap.has(m.propertyId)) {
        coverMap.set(m.propertyId, m.publicUrl);
      }
    }
  }

  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    purpose: r.purpose,
    propertyType: r.propertyType,
    priceMinor: r.priceMinor.toString(),
    currencyCode: r.currencyCode.trim(),
    pricePeriod: r.pricePeriod,
    bedrooms: r.bedrooms,
    bathrooms: Number(r.bathrooms),
    areaSqm: Number(r.areaSqm),
    furnishing: r.furnishing,
    city: r.city,
    locality: r.locality,
    countryCode: r.countryCode.trim(),
    hideExactAddress: r.hideExactAddress,
    isFeatured: r.isFeatured,
    lat: r.lat != null ? Number(r.lat) : null,
    lng: r.lng != null ? Number(r.lng) : null,
    coverUrl: coverMap.get(r.id) ?? null,
    publishedAt: r.publishedAt ? r.publishedAt.toISOString() : null,
  }));
}

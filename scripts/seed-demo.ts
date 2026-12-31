import { config } from "dotenv";
config({ path: ".env.local" });

import { eq, sql } from "drizzle-orm";
import { db } from "../src/db";
import { profiles, properties, propertyAmenities } from "../src/db/schema";
import { toMinorUnits } from "../src/lib/currency";
import { toSqm } from "../src/lib/units";
import { isDatabaseConfigured } from "../src/lib/utils";

const DEMO_LISTINGS = [
  {
    slug: "demo-indiranagar-garden-apartment-bengaluru",
    purpose: "rent" as const,
    propertyType: "apartment" as const,
    title: "Sunlit 2BHK Corner Apartment in Indiranagar",
    description:
      "Bright, airy corner residence on a quiet tree-lined lane in Indiranagar. Features teak wood flooring, large wraparound balcony, backup power, and a short walk to metro and cafés.",
    priceAmount: 58000,
    currencyCode: "INR",
    pricePeriod: "monthly" as const,
    priceUsdApprox: 686,
    bedrooms: 2,
    bathrooms: "2.0",
    areaSqft: 1250,
    furnishing: "semi_furnished" as const,
    parkingSpaces: 1,
    countryCode: "IN",
    adminArea1: "Karnataka",
    city: "Bengaluru",
    locality: "Indiranagar",
    postalCode: "560038",
    lat: 12.9784,
    lng: 77.6408,
    isFeatured: true,
    amenities: ["wifi", "ac", "balcony", "parking", "security"],
  },
  {
    slug: "demo-marylebone-georgian-flat-london",
    purpose: "rent" as const,
    propertyType: "apartment" as const,
    title: "Refurbished Georgian 1BR Flat near Regent's Park",
    description:
      "Thoughtfully restored period apartment with high ceilings, sash windows, underfloor heating, and modern integrated kitchen steps from Marylebone High Street.",
    priceAmount: 2950,
    currencyCode: "GBP",
    pricePeriod: "monthly" as const,
    priceUsdApprox: 3734,
    bedrooms: 1,
    bathrooms: "1.0",
    areaSqft: 680,
    furnishing: "furnished" as const,
    parkingSpaces: 0,
    countryCode: "GB",
    adminArea1: "Greater London",
    city: "London",
    locality: "Marylebone",
    postalCode: "W1U 4AA",
    lat: 51.5194,
    lng: -0.1539,
    isFeatured: false,
    amenities: ["wifi", "heating", "laundry", "elevator"],
  },
  {
    slug: "demo-downtown-skyline-villa-dubai",
    purpose: "sale" as const,
    propertyType: "villa" as const,
    title: "Modern 4BR Pool Villa with Skyline Views",
    description:
      "Contemporary detached villa featuring floor-to-ceiling glass, private landscaped pool, shaded terrace, maid's room, and covered two-car garage inside a gated community.",
    priceAmount: 6850000,
    currencyCode: "AED",
    pricePeriod: "total" as const,
    priceUsdApprox: 1865214,
    bedrooms: 4,
    bathrooms: "4.5",
    areaSqft: 3900,
    furnishing: "unfurnished" as const,
    parkingSpaces: 2,
    countryCode: "AE",
    adminArea1: "Dubai",
    city: "Dubai",
    locality: "Dubai Hills Estate",
    postalCode: "00000",
    lat: 25.1072,
    lng: 55.2422,
    isFeatured: true,
    amenities: ["ac", "pool", "garden", "parking", "security", "gym"],
  },
  {
    slug: "demo-brooklyn-heights-brownstone-new-york",
    purpose: "sale" as const,
    propertyType: "house" as const,
    title: "Classic 3BR Brownstone Townhouse in Brooklyn Heights",
    description:
      "Historic tree-lined street townhouse with restored parlor fireplace, chef's kitchen opening to a private south-facing garden, and roof terrace overlooking Manhattan.",
    priceAmount: 2450000,
    currencyCode: "USD",
    pricePeriod: "total" as const,
    priceUsdApprox: 2450000,
    bedrooms: 3,
    bathrooms: "2.5",
    areaSqft: 2400,
    furnishing: "unfurnished" as const,
    parkingSpaces: 1,
    countryCode: "US",
    adminArea1: "New York",
    city: "New York",
    locality: "Brooklyn Heights",
    postalCode: "11201",
    lat: 40.696,
    lng: -73.9936,
    isFeatured: false,
    amenities: ["heating", "ac", "garden", "laundry", "pet_friendly"],
  },
];

async function main() {
  if (!isDatabaseConfigured()) {
    console.error(
      "DATABASE_URL is missing or still uses YOUR_DB_PASSWORD in .env.local. Update it and re-run `npm.cmd run db:seed`.",
    );
    process.exit(1);
  }

  const [owner] = await db.select().from(profiles).limit(1);
  if (!owner) {
    console.error(
      "No user profile found yet. Sign up once in the app (at /login) so your profile exists, then re-run `npm.cmd run db:seed`.",
    );
    process.exit(1);
  }

  for (const item of DEMO_LISTINGS) {
    const [existing] = await db
      .select({ id: properties.id })
      .from(properties)
      .where(eq(properties.slug, item.slug))
      .limit(1);

    if (existing) {
      console.log(`Skipping existing demo listing: ${item.slug}`);
      continue;
    }

    const locationExpr = sql`extensions.ST_SetSRID(extensions.ST_MakePoint(${item.lng}, ${item.lat}), 4326)::extensions.geography`;

    const [created] = await db
      .insert(properties)
      .values({
        slug: item.slug,
        ownerId: owner.id,
        purpose: item.purpose,
        category: "residential",
        propertyType: item.propertyType,
        status: "active",
        publishedAt: new Date(),
        title: item.title,
        description: item.description,
        priceMinor: toMinorUnits(item.priceAmount, item.currencyCode),
        currencyCode: item.currencyCode,
        pricePeriod: item.pricePeriod,
        priceUsdSnapshot: toMinorUnits(item.priceUsdApprox, "USD"),
        bedrooms: item.bedrooms,
        bathrooms: item.bathrooms,
        areaSqm: toSqm(item.areaSqft, "sqft").toFixed(2),
        furnishing: item.furnishing,
        parkingSpaces: item.parkingSpaces,
        countryCode: item.countryCode,
        adminArea1: item.adminArea1,
        city: item.city,
        locality: item.locality,
        postalCode: item.postalCode,
        isFeatured: item.isFeatured,
        location: sql`${locationExpr}` as unknown as { lng: number; lat: number },
      })
      .returning({ id: properties.id });

    await db
      .insert(propertyAmenities)
      .values(
        item.amenities.map((amenityId) => ({
          propertyId: created.id,
          amenityId,
        })),
      )
      .onConflictDoNothing();

    console.log(`Seeded: ${item.title} (${item.city}, ${item.currencyCode})`);
  }

  console.log("Demo seed complete!");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});

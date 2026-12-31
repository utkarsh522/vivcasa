import {
  bigint,
  boolean,
  char,
  customType,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import {
  furnishingStatusEnum,
  mediaTypeEnum,
  pricePeriodEnum,
  propertyCategoryEnum,
  propertyPurposeEnum,
  propertyStatusEnum,
  propertyTypeEnum,
} from "./enums";
import { agencies, profiles } from "./profiles";

export interface GeoPoint {
  lng: number;
  lat: number;
}

// Custom PostGIS geography(Point, 4326) column type.
// Drizzle sends WKT via SQL helper (`ST_GeogFromText('POINT(lng lat)')`) and reads GeoJSON/WKT.
export const geographyPoint = customType<{
  data: GeoPoint | null;
  driverData: string | null;
}>({
  dataType() {
    return "geography(Point, 4326)";
  },
  toDriver(value) {
    if (!value) return null;
    return `SRID=4326;POINT(${value.lng} ${value.lat})`;
  },
  fromDriver(value) {
    if (!value) return null;
    const match = /POINT\(([-\d.]+)\s+([-\d.]+)\)/i.exec(value);
    if (!match) return null;
    return { lng: Number(match[1]), lat: Number(match[2]) };
  },
});

export const properties = pgTable(
  "properties",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    agencyId: uuid("agency_id").references(() => agencies.id, {
      onDelete: "set null",
    }),

    // Classification
    purpose: propertyPurposeEnum("purpose").notNull(),
    category: propertyCategoryEnum("category").notNull().default("residential"),
    propertyType: propertyTypeEnum("property_type").notNull(),

    // Lifecycle & moderation
    status: propertyStatusEnum("status").notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    moderationReason: text("moderation_reason"),

    // Pricing (canonical integer minor units + ISO 4217 code)
    priceMinor: bigint("price_minor", { mode: "bigint" }).notNull(),
    currencyCode: char("currency_code", { length: 3 }).notNull(),
    pricePeriod: pricePeriodEnum("price_period").notNull().default("total"),
    depositMinor: bigint("deposit_minor", { mode: "bigint" }),
    maintenanceMinor: bigint("maintenance_minor", { mode: "bigint" }),
    priceUsdSnapshot: bigint("price_usd_snapshot", { mode: "bigint" }),

    // Physical attributes (canonical square meters)
    bedrooms: smallint("bedrooms").notNull().default(0),
    bathrooms: numeric("bathrooms", { precision: 3, scale: 1 })
      .notNull()
      .default("1.0"),
    areaSqm: numeric("area_sqm", { precision: 10, scale: 2 }).notNull(),
    lotAreaSqm: numeric("lot_area_sqm", { precision: 10, scale: 2 }),
    furnishing: furnishingStatusEnum("furnishing")
      .notNull()
      .default("unfurnished"),
    floorNumber: smallint("floor_number"),
    totalFloors: smallint("total_floors"),
    parkingSpaces: smallint("parking_spaces").notNull().default(0),
    yearBuilt: smallint("year_built"),
    availableFrom: date("available_from"),
    extraAttributes: jsonb("extra_attributes")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),

    // Multi-region address & PostGIS location
    countryCode: char("country_code", { length: 2 }).notNull(),
    adminArea1: text("admin_area_1"),
    city: text("city").notNull(),
    locality: text("locality").notNull(),
    postalCode: text("postal_code"),
    addressLine1: text("address_line_1"),
    hideExactAddress: boolean("hide_exact_address").notNull().default(false),
    location: geographyPoint("location"),

    // Phase 2 monetization hooks
    isFeatured: boolean("is_featured").notNull().default(false),
    featuredUntil: timestamp("featured_until", { withTimezone: true }),

    // Content & metrics
    title: text("title").notNull(),
    description: text("description").notNull(),
    viewCount: integer("view_count").notNull().default(0),
    inquiryCount: integer("inquiry_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("properties_explore_idx").on(
      table.status,
      table.purpose,
      table.countryCode,
      table.city,
      table.priceUsdSnapshot,
    ),
    index("properties_owner_idx").on(table.ownerId, table.status),
    index("properties_location_gist_idx").using("gist", table.location),
    index("properties_fts_idx").using(
      "gin",
      sql`to_tsvector('simple', coalesce(${table.title}, '') || ' ' || coalesce(${table.city}, '') || ' ' || coalesce(${table.locality}, ''))`,
    ),
  ],
);

export const propertyMedia = pgTable(
  "property_media",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    storagePath: text("storage_path").notNull(),
    publicUrl: text("public_url").notNull(),
    mediaType: mediaTypeEnum("media_type").notNull().default("image"),
    sortOrder: smallint("sort_order").notNull().default(0),
    isCover: boolean("is_cover").notNull().default(false),
    width: integer("width"),
    height: integer("height"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("property_media_property_idx").on(table.propertyId)],
);

export const amenities = pgTable("amenities", {
  id: text("id").primaryKey(), // slug e.g. 'wifi', 'elevator', 'parking'
  label: text("label").notNull(),
  category: text("category").notNull().default("general"),
  icon: text("icon"),
});

export const propertyAmenities = pgTable(
  "property_amenities",
  {
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    amenityId: text("amenity_id")
      .notNull()
      .references(() => amenities.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.propertyId, table.amenityId] })],
);

export const savedProperties = pgTable(
  "saved_properties",
  {
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.profileId, table.propertyId] })],
);

export type Property = typeof properties.$inferSelect;
export type NewProperty = typeof properties.$inferInsert;
export type PropertyMedia = typeof propertyMedia.$inferSelect;
export type Amenity = typeof amenities.$inferSelect;

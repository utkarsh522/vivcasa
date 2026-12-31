import {
  boolean,
  char,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import {
  agencyMemberRoleEnum,
  agencyVerificationStatusEnum,
  areaUnitEnum,
} from "./enums";

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").primaryKey(), // References auth.users.id (FK added in SQL migration)
    fullName: text("full_name"),
    avatarUrl: text("avatar_url"),
    email: text("email"),
    phoneE164: text("phone_e164"),
    phoneVerifiedAt: timestamp("phone_verified_at", { withTimezone: true }),
    isAdmin: boolean("is_admin").notNull().default(false),
    preferredCurrency: char("preferred_currency", { length: 3 })
      .notNull()
      .default("USD"),
    preferredAreaUnit: areaUnitEnum("preferred_area_unit")
      .notNull()
      .default("sqft"),
    countryCode: char("country_code", { length: 2 }),
    whatsappEnabled: boolean("whatsapp_enabled").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("profiles_email_idx").on(table.email)],
);

export const agencies = pgTable(
  "agencies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    countryCode: char("country_code", { length: 2 }).notNull(),
    licenseNumber: text("license_number"),
    logoUrl: text("logo_url"),
    websiteUrl: text("website_url"),
    verificationStatus: agencyVerificationStatusEnum("verification_status")
      .notNull()
      .default("pending"),
    // Phase 2 Stripe hook
    billingCustomerId: text("billing_customer_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("agencies_country_status_idx").on(
      table.countryCode,
      table.verificationStatus,
    ),
  ],
);

export const agencyMembers = pgTable(
  "agency_members",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "cascade" }),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    role: agencyMemberRoleEnum("role").notNull().default("agent"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.agencyId, table.profileId] })],
);

export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;
export type Agency = typeof agencies.$inferSelect;
export type AgencyMember = typeof agencyMembers.$inferSelect;

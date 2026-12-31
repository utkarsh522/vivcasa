import {
  char,
  index,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import {
  contactChannelEnum,
  inquiryStatusEnum,
  inquiryTypeEnum,
  promotionStatusEnum,
  reportReasonEnum,
  reportStatusEnum,
} from "./enums";
import { profiles } from "./profiles";
import { properties } from "./properties";

export const inquiries = pgTable(
  "inquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    recipientId: uuid("recipient_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    inquiryType: inquiryTypeEnum("inquiry_type").notNull().default("general"),
    message: text("message").notNull(),
    preferredVisitAt: timestamp("preferred_visit_at", { withTimezone: true }),
    contactPhone: text("contact_phone"),
    contactEmail: text("contact_email"),
    status: inquiryStatusEnum("status").notNull().default("new"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("inquiries_recipient_idx").on(table.recipientId, table.status),
    index("inquiries_sender_idx").on(table.senderId),
    index("inquiries_property_idx").on(table.propertyId),
  ],
);

export const contactReveals = pgTable(
  "contact_reveals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    viewerId: uuid("viewer_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    channel: contactChannelEnum("channel").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("contact_reveals_viewer_time_idx").on(
      table.viewerId,
      table.createdAt,
    ),
  ],
);

export const propertyReports = pgTable(
  "property_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    reporterId: uuid("reporter_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    reason: reportReasonEnum("reason").notNull(),
    details: text("details"),
    status: reportStatusEnum("status").notNull().default("open"),
    resolvedBy: uuid("resolved_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("property_reports_status_idx").on(table.status, table.propertyId),
  ],
);

export const exchangeRates = pgTable(
  "exchange_rates",
  {
    baseCurrency: char("base_currency", { length: 3 }).notNull().default("USD"),
    targetCurrency: char("target_currency", { length: 3 }).notNull(),
    rate: numeric("rate", { precision: 18, scale: 8 }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.baseCurrency, table.targetCurrency] }),
  ],
);

// Phase 2 monetization hook for Stripe featured/boosted listings
export const listingPromotions = pgTable(
  "listing_promotions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    planType: text("plan_type").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    stripePaymentIntentId: text("stripe_payment_intent_id"),
    status: promotionStatusEnum("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("listing_promotions_property_idx").on(table.propertyId)],
);

import { pgEnum } from "drizzle-orm/pg-core";

export const areaUnitEnum = pgEnum("area_unit", ["sqft", "sqm"]);

export const agencyVerificationStatusEnum = pgEnum(
  "agency_verification_status",
  ["pending", "verified", "rejected"],
);

export const agencyMemberRoleEnum = pgEnum("agency_member_role", [
  "owner",
  "agent",
]);

export const propertyPurposeEnum = pgEnum("property_purpose", ["rent", "sale"]);

// Extensible later to 'commercial' | 'coliving'
export const propertyCategoryEnum = pgEnum("property_category", [
  "residential",
]);

export const propertyTypeEnum = pgEnum("property_type", [
  "apartment",
  "house",
  "villa",
  "studio",
]);

export const propertyStatusEnum = pgEnum("property_status", [
  "draft",
  "active",
  "paused",
  "rented",
  "sold",
  "flagged",
  "removed",
]);

export const pricePeriodEnum = pgEnum("price_period", [
  "total",
  "monthly",
  "yearly",
]);

export const furnishingStatusEnum = pgEnum("furnishing_status", [
  "unfurnished",
  "semi_furnished",
  "furnished",
]);

export const mediaTypeEnum = pgEnum("media_type", ["image", "floorplan"]);

export const inquiryTypeEnum = pgEnum("inquiry_type", [
  "general",
  "tour_request",
]);

export const inquiryStatusEnum = pgEnum("inquiry_status", [
  "new",
  "replied",
  "scheduled",
  "closed",
]);

export const contactChannelEnum = pgEnum("contact_channel", [
  "phone",
  "whatsapp",
]);

export const reportReasonEnum = pgEnum("report_reason", [
  "spam",
  "fraud",
  "inaccurate",
  "sold",
  "offensive",
  "other",
]);

export const reportStatusEnum = pgEnum("report_status", [
  "open",
  "reviewed",
  "dismissed",
  "actioned",
]);

export const promotionStatusEnum = pgEnum("promotion_status", [
  "pending",
  "active",
  "expired",
  "cancelled",
]);

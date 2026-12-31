import { z } from "zod";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";

export const createPropertyDraftSchema = z.object({
  id: z.string().uuid().optional(),
  purpose: z.enum(["rent", "sale"]),
  propertyType: z.enum(["apartment", "house", "villa", "studio"]),
  title: z
    .string()
    .trim()
    .min(8, "Title must be at least 8 characters")
    .max(120, "Title must be 120 characters or fewer"),
  description: z
    .string()
    .trim()
    .min(30, "Description must be at least 30 characters")
    .max(5000, "Description must be 5000 characters or fewer"),
  priceAmount: z.coerce.number().positive("Price must be greater than 0"),
  currencyCode: z.enum(SUPPORTED_CURRENCIES),
  pricePeriod: z.enum(["total", "monthly", "yearly"]),
  depositAmount: z.coerce.number().min(0).optional().nullable(),
  maintenanceAmount: z.coerce.number().min(0).optional().nullable(),
  bedrooms: z.coerce.number().int().min(0).max(25),
  bathrooms: z.coerce.number().min(0.5).max(25),
  areaValue: z.coerce.number().positive("Area must be greater than 0"),
  areaUnit: z.enum(["sqft", "sqm"]),
  furnishing: z.enum(["unfurnished", "semi_furnished", "furnished"]),
  floorNumber: z.coerce.number().int().min(-5).max(200).optional().nullable(),
  totalFloors: z.coerce.number().int().min(1).max(200).optional().nullable(),
  parkingSpaces: z.coerce.number().int().min(0).max(20).default(0),
  yearBuilt: z.coerce
    .number()
    .int()
    .min(1800)
    .max(new Date().getFullYear() + 5)
    .optional()
    .nullable(),
  availableFrom: z.string().trim().optional().nullable(),
  amenityIds: z.array(z.string().trim().min(1)).default([]),
  countryCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, "Use a 2-letter ISO country code"),
  adminArea1: z.string().trim().max(100).optional().nullable(),
  city: z.string().trim().min(1, "City is required").max(100),
  locality: z.string().trim().min(1, "Neighborhood / locality is required").max(120),
  postalCode: z.string().trim().max(24).optional().nullable(),
  addressLine1: z.string().trim().max(200).optional().nullable(),
  hideExactAddress: z.boolean().default(false),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

export type CreatePropertyDraftInput = z.infer<typeof createPropertyDraftSchema>;

export const attachMediaSchema = z.object({
  propertyId: z.string().uuid(),
  storagePath: z.string().trim().min(3),
  publicUrl: z.string().url(),
  width: z.number().int().positive().optional().nullable(),
  height: z.number().int().positive().optional().nullable(),
});

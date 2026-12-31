import { z } from "zod";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";

export const updatePreferencesSchema = z.object({
  fullName: z.string().trim().min(1, "Name is required").max(120),
  preferredCurrency: z.enum(SUPPORTED_CURRENCIES),
  preferredAreaUnit: z.enum(["sqft", "sqm"]),
  countryCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, "Use a 2-letter ISO country code (e.g. IN, US, GB)")
    .optional()
    .or(z.literal("")),
  whatsappEnabled: z.boolean().default(false),
});

export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>;

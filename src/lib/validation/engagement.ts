import { z } from "zod";

export const inquirySchema = z.object({
  propertyId: z.string().uuid(),
  inquiryType: z.enum(["general", "tour_request"]),
  message: z
    .string()
    .trim()
    .min(10, "Write at least 10 characters so the owner can help you.")
    .max(2000, "Message must be 2000 characters or fewer."),
  preferredVisitAt: z.string().trim().optional().nullable(),
  contactPhone: z.string().trim().max(32).optional().nullable(),
  contactEmail: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .optional()
    .or(z.literal("")),
});

export const reportPropertySchema = z.object({
  propertyId: z.string().uuid(),
  reason: z.enum(["spam", "fraud", "inaccurate", "sold", "offensive", "other"]),
  details: z.string().trim().max(1000).optional().nullable(),
});

export const contactRevealSchema = z.object({
  propertyId: z.string().uuid(),
  channel: z.enum(["phone", "whatsapp"]),
});

"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { inquiries, profiles, properties, propertyReports } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { getEmailProvider } from "@/lib/providers/email";
import { isDatabaseConfigured } from "@/lib/utils";
import { inquirySchema, reportPropertySchema } from "@/lib/validation/engagement";

const AUTO_FLAG_REPORTER_THRESHOLD = 3;

export interface EngagementActionResult {
  ok: boolean;
  error?: string;
  message?: string;
  requiresAuth?: boolean;
  requiresPhoneVerification?: boolean;
  flagged?: boolean;
}

export async function submitInquiryAction(input: {
  propertyId: string;
  inquiryType: "general" | "tour_request";
  message: string;
  preferredVisitAt?: string | null;
  contactPhone?: string | null;
  contactEmail?: string;
}): Promise<EngagementActionResult> {
  if (!isDatabaseConfigured()) {
    return {
      ok: false,
      error: "Add your database password to DATABASE_URL in .env.local first.",
    };
  }

  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      requiresAuth: true,
      error: "Please sign in to contact the owner.",
    };
  }

  const parsed = inquirySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check your message.",
    };
  }

  const [sender] = await db
    .select({
      fullName: profiles.fullName,
      email: profiles.email,
      phoneE164: profiles.phoneE164,
      phoneVerifiedAt: profiles.phoneVerifiedAt,
    })
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);

  if (!sender?.phoneVerifiedAt) {
    return {
      ok: false,
      requiresPhoneVerification: true,
      error: "Verify your phone number in Settings before sending inquiries.",
    };
  }

  const [property] = await db
    .select({
      id: properties.id,
      slug: properties.slug,
      title: properties.title,
      ownerId: properties.ownerId,
      status: properties.status,
    })
    .from(properties)
    .where(eq(properties.id, parsed.data.propertyId))
    .limit(1);

  if (!property || property.status !== "active") {
    return { ok: false, error: "This listing is no longer available." };
  }

  if (property.ownerId === user.id) {
    return { ok: false, error: "You cannot send an inquiry to your own listing." };
  }

  const preferredVisit =
    parsed.data.inquiryType === "tour_request" && parsed.data.preferredVisitAt
      ? new Date(parsed.data.preferredVisitAt)
      : null;

  await db.insert(inquiries).values({
    propertyId: property.id,
    senderId: user.id,
    recipientId: property.ownerId,
    inquiryType: parsed.data.inquiryType,
    message: parsed.data.message,
    preferredVisitAt:
      preferredVisit && !Number.isNaN(preferredVisit.getTime())
        ? preferredVisit
        : null,
    contactPhone: parsed.data.contactPhone || sender.phoneE164 || null,
    contactEmail: parsed.data.contactEmail || sender.email || user.email || null,
    status: "new",
  });

  await db
    .update(properties)
    .set({ inquiryCount: sql`${properties.inquiryCount} + 1` })
    .where(eq(properties.id, property.id));

  // Notify owner via Resend adapter (safely skips if RESEND_API_KEY is unset)
  const [owner] = await db
    .select({ email: profiles.email, fullName: profiles.fullName })
    .from(profiles)
    .where(eq(profiles.id, property.ownerId))
    .limit(1);

  if (owner?.email) {
    const emailProvider = getEmailProvider();
    const safeTitle = property.title.replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const safeMsg = parsed.data.message
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\n/g, "<br/>");
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

    try {
      await emailProvider.send({
        to: owner.email,
        replyTo: parsed.data.contactEmail || user.email || undefined,
        subject:
          parsed.data.inquiryType === "tour_request"
            ? `New tour request for ${property.title}`
            : `New inquiry for ${property.title}`,
        html: `
          <h2>New ${parsed.data.inquiryType === "tour_request" ? "tour request" : "inquiry"} on ViVCASA</h2>
          <p><strong>Listing:</strong> ${safeTitle}</p>
          <p><strong>From:</strong> ${sender.fullName || user.email || "A ViVCASA user"}</p>
          ${preferredVisit ? `<p><strong>Preferred visit:</strong> ${preferredVisit.toUTCString()}</p>` : ""}
          <p><strong>Message:</strong><br/>${safeMsg}</p>
          <p><a href="${appUrl}/dashboard/inquiries">Open your Inquiries dashboard</a></p>
        `,
      });
    } catch (err) {
      console.error("[inquiries] email notification failed:", err);
    }
  }

  revalidatePath("/dashboard/inquiries");
  revalidatePath("/dashboard/listings");
  return {
    ok: true,
    message:
      parsed.data.inquiryType === "tour_request"
        ? "Tour request sent! The owner will follow up shortly."
        : "Inquiry sent! The owner has been notified.",
  };
}

export async function updateInquiryStatusAction(
  inquiryId: string,
  status: "replied" | "scheduled" | "closed",
): Promise<EngagementActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  await db
    .update(inquiries)
    .set({ status, updatedAt: new Date() })
    .where(
      and(eq(inquiries.id, inquiryId), eq(inquiries.recipientId, user.id)),
    );

  revalidatePath("/dashboard/inquiries");
  return { ok: true };
}

export async function reportPropertyAction(input: {
  propertyId: string;
  reason: "spam" | "fraud" | "inaccurate" | "sold" | "offensive" | "other";
  details?: string | null;
}): Promise<EngagementActionResult> {
  if (!isDatabaseConfigured()) {
    return {
      ok: false,
      error: "Add your database password to DATABASE_URL in .env.local first.",
    };
  }

  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      requiresAuth: true,
      error: "Please sign in to report a listing.",
    };
  }

  const parsed = reportPropertySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid report.",
    };
  }

  const [existing] = await db
    .select({ id: propertyReports.id })
    .from(propertyReports)
    .where(
      and(
        eq(propertyReports.propertyId, parsed.data.propertyId),
        eq(propertyReports.reporterId, user.id),
        eq(propertyReports.status, "open"),
      ),
    )
    .limit(1);

  if (existing) {
    return {
      ok: true,
      message: "You already have an open report on this listing. Our team is reviewing it.",
    };
  }

  await db.insert(propertyReports).values({
    propertyId: parsed.data.propertyId,
    reporterId: user.id,
    reason: parsed.data.reason,
    details: parsed.data.details || null,
    status: "open",
  });

  // Auto-flag when distinct open reporters hit threshold
  const [distinctRow] = await db
    .select({
      count: sql<number>`count(distinct ${propertyReports.reporterId})::int`,
    })
    .from(propertyReports)
    .where(
      and(
        eq(propertyReports.propertyId, parsed.data.propertyId),
        eq(propertyReports.status, "open"),
      ),
    );

  let flagged = false;
  if ((distinctRow?.count ?? 0) >= AUTO_FLAG_REPORTER_THRESHOLD) {
    await db
      .update(properties)
      .set({
        status: "flagged",
        moderationReason: `Auto-flagged after ${distinctRow.count} user reports.`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(properties.id, parsed.data.propertyId),
          eq(properties.status, "active"),
        ),
      );
    flagged = true;
  }

  revalidatePath("/admin/reports");
  revalidatePath("/explore");
  return {
    ok: true,
    flagged,
    message: flagged
      ? "Thanks — this listing has been temporarily hidden pending admin review."
      : "Thanks for reporting. Our moderation team will review this listing.",
  };
}

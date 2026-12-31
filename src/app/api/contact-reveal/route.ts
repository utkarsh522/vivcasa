import { NextRequest, NextResponse } from "next/server";
import { and, count, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { contactReveals, profiles, properties } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/utils";
import { contactRevealSchema } from "@/lib/validation/engagement";

const MAX_REVEALS_PER_HOUR = 15;

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database password not configured yet in .env.local." },
      { status: 503 },
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to view contact details.", requiresAuth: true },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = contactRevealSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const [viewer] = await db
    .select({ phoneVerifiedAt: profiles.phoneVerifiedAt })
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);

  if (!viewer?.phoneVerifiedAt) {
    return NextResponse.json(
      {
        error: "Verify your phone number in Settings before revealing contacts.",
        requiresPhoneVerification: true,
      },
      { status: 403 },
    );
  }

  // Per-user hourly rate limit to deter scraping
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const [{ value: recentCount }] = await db
    .select({ value: count() })
    .from(contactReveals)
    .where(
      and(
        eq(contactReveals.viewerId, user.id),
        gte(contactReveals.createdAt, oneHourAgo),
      ),
    );

  if (Number(recentCount) >= MAX_REVEALS_PER_HOUR) {
    return NextResponse.json(
      {
        error:
          "Hourly contact reveal limit reached (15/hour). Please try again later.",
      },
      { status: 429 },
    );
  }

  const [property] = await db
    .select({
      id: properties.id,
      title: properties.title,
      ownerId: properties.ownerId,
      status: properties.status,
    })
    .from(properties)
    .where(eq(properties.id, parsed.data.propertyId))
    .limit(1);

  if (!property || (property.status !== "active" && property.ownerId !== user.id)) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  const [owner] = await db
    .select({
      phoneE164: profiles.phoneE164,
      whatsappEnabled: profiles.whatsappEnabled,
    })
    .from(profiles)
    .where(eq(profiles.id, property.ownerId))
    .limit(1);

  if (!owner?.phoneE164) {
    return NextResponse.json(
      { error: "Owner has not added a public phone number yet. Send an inquiry instead." },
      { status: 404 },
    );
  }

  if (parsed.data.channel === "whatsapp" && !owner.whatsappEnabled) {
    return NextResponse.json(
      { error: "Owner has not enabled WhatsApp contact. Try phone or inquiry." },
      { status: 400 },
    );
  }

  await db.insert(contactReveals).values({
    propertyId: property.id,
    viewerId: user.id,
    channel: parsed.data.channel,
  });

  const digitsOnly = owner.phoneE164.replace(/[^\d]/g, "");
  const prefill = encodeURIComponent(
    `Hi, I saw your listing "${property.title}" on ViVCASA and would like to know more.`,
  );

  return NextResponse.json({
    phoneE164: owner.phoneE164,
    whatsappUrl:
      parsed.data.channel === "whatsapp"
        ? `https://wa.me/${digitsOnly}?text=${prefill}`
        : null,
  });
}

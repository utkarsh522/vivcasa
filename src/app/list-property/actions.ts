"use server";

import { and, count, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  exchangeRates,
  profiles,
  properties,
  propertyAmenities,
  propertyMedia,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { convertCurrencyMinor, toMinorUnits } from "@/lib/currency";
import { toSqm } from "@/lib/units";
import { isDatabaseConfigured, slugify } from "@/lib/utils";
import { createClient } from "@/lib/supabase/server";
import {
  attachMediaSchema,
  createPropertyDraftSchema,
  type CreatePropertyDraftInput,
} from "@/lib/validation/property";

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

function buildUniqueSlug(title: string, city: string): string {
  const base = slugify(`${title}-${city}`) || "property";
  const suffix = crypto.randomUUID().slice(0, 8);
  return `${base}-${suffix}`;
}

export async function savePropertyDraftAction(
  input: CreatePropertyDraftInput,
): Promise<ActionResult<{ id: string; slug: string }>> {
  if (!isDatabaseConfigured()) {
    return {
      ok: false,
      error:
        "Add your Supabase database password to DATABASE_URL in .env.local to save listings.",
    };
  }

  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Please sign in to save a property." };
  }

  const parsed = createPropertyDraftSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check your listing details.",
    };
  }

  const d = parsed.data;
  const priceMinor = toMinorUnits(d.priceAmount, d.currencyCode);
  const depositMinor =
    d.depositAmount != null && d.depositAmount > 0
      ? toMinorUnits(d.depositAmount, d.currencyCode)
      : null;
  const maintenanceMinor =
    d.maintenanceAmount != null && d.maintenanceAmount > 0
      ? toMinorUnits(d.maintenanceAmount, d.currencyCode)
      : null;
  const areaSqm = toSqm(d.areaValue, d.areaUnit).toFixed(2);

  // Compute USD snapshot for cross-currency sorting/filtering
  let priceUsdSnapshot: bigint | null = null;
  try {
    const rates = await db.select().from(exchangeRates);
    const rateMap: Record<string, number> = {};
    for (const r of rates) {
      rateMap[r.targetCurrency.trim()] = Number(r.rate);
    }
    if (rateMap[d.currencyCode] && rateMap.USD) {
      priceUsdSnapshot = convertCurrencyMinor(
        priceMinor,
        d.currencyCode,
        "USD",
        rateMap,
      );
    }
  } catch {
    // Non-fatal; cron refreshes snapshots
  }

  const locationExpr = sql`extensions.ST_SetSRID(extensions.ST_MakePoint(${d.lng}, ${d.lat}), 4326)::extensions.geography`;

  let propertyId: string;
  let propertySlug: string;

  if (d.id) {
    const [existing] = await db
      .select({ id: properties.id, slug: properties.slug })
      .from(properties)
      .where(and(eq(properties.id, d.id), eq(properties.ownerId, user.id)))
      .limit(1);

    if (!existing) {
      return { ok: false, error: "Listing not found or access denied." };
    }

    await db
      .update(properties)
      .set({
        purpose: d.purpose,
        propertyType: d.propertyType,
        title: d.title,
        description: d.description,
        priceMinor,
        currencyCode: d.currencyCode,
        pricePeriod: d.purpose === "sale" ? "total" : d.pricePeriod,
        depositMinor,
        maintenanceMinor,
        priceUsdSnapshot,
        bedrooms: d.bedrooms,
        bathrooms: String(d.bathrooms),
        areaSqm,
        furnishing: d.furnishing,
        floorNumber: d.floorNumber ?? null,
        totalFloors: d.totalFloors ?? null,
        parkingSpaces: d.parkingSpaces,
        yearBuilt: d.yearBuilt ?? null,
        availableFrom: d.availableFrom || null,
        countryCode: d.countryCode,
        adminArea1: d.adminArea1 || null,
        city: d.city,
        locality: d.locality,
        postalCode: d.postalCode || null,
        addressLine1: d.addressLine1 || null,
        hideExactAddress: d.hideExactAddress,
        location: sql`${locationExpr}` as unknown as { lng: number; lat: number },
        updatedAt: new Date(),
      })
      .where(eq(properties.id, existing.id));

    propertyId = existing.id;
    propertySlug = existing.slug;
  } else {
    propertySlug = buildUniqueSlug(d.title, d.city);
    const [created] = await db
      .insert(properties)
      .values({
        slug: propertySlug,
        ownerId: user.id,
        purpose: d.purpose,
        category: "residential",
        propertyType: d.propertyType,
        status: "draft",
        title: d.title,
        description: d.description,
        priceMinor,
        currencyCode: d.currencyCode,
        pricePeriod: d.purpose === "sale" ? "total" : d.pricePeriod,
        depositMinor,
        maintenanceMinor,
        priceUsdSnapshot,
        bedrooms: d.bedrooms,
        bathrooms: String(d.bathrooms),
        areaSqm,
        furnishing: d.furnishing,
        floorNumber: d.floorNumber ?? null,
        totalFloors: d.totalFloors ?? null,
        parkingSpaces: d.parkingSpaces,
        yearBuilt: d.yearBuilt ?? null,
        availableFrom: d.availableFrom || null,
        countryCode: d.countryCode,
        adminArea1: d.adminArea1 || null,
        city: d.city,
        locality: d.locality,
        postalCode: d.postalCode || null,
        addressLine1: d.addressLine1 || null,
        hideExactAddress: d.hideExactAddress,
        location: sql`${locationExpr}` as unknown as { lng: number; lat: number },
      })
      .returning({ id: properties.id, slug: properties.slug });

    propertyId = created.id;
    propertySlug = created.slug;
  }

  // Sync amenities
  await db
    .delete(propertyAmenities)
    .where(eq(propertyAmenities.propertyId, propertyId));

  if (d.amenityIds.length > 0) {
    await db
      .insert(propertyAmenities)
      .values(
        d.amenityIds.map((amenityId) => ({
          propertyId,
          amenityId,
        })),
      )
      .onConflictDoNothing();
  }

  revalidatePath("/dashboard/listings");
  revalidatePath(`/list-property/${propertyId}`);
  return { ok: true, data: { id: propertyId, slug: propertySlug } };
}

export async function attachPropertyMediaAction(input: {
  propertyId: string;
  storagePath: string;
  publicUrl: string;
  width?: number | null;
  height?: number | null;
}): Promise<
  ActionResult<{
    id: string;
    storagePath: string;
    publicUrl: string;
    sortOrder: number;
    isCover: boolean;
  }>
> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  const parsed = attachMediaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid media metadata" };
  }

  const [property] = await db
    .select({ id: properties.id })
    .from(properties)
    .where(
      and(
        eq(properties.id, parsed.data.propertyId),
        eq(properties.ownerId, user.id),
      ),
    )
    .limit(1);

  if (!property) {
    return { ok: false, error: "Property not found or access denied" };
  }

  const [{ value: existingCount }] = await db
    .select({ value: count() })
    .from(propertyMedia)
    .where(eq(propertyMedia.propertyId, property.id));

  const [row] = await db
    .insert(propertyMedia)
    .values({
      propertyId: property.id,
      storagePath: parsed.data.storagePath,
      publicUrl: parsed.data.publicUrl,
      mediaType: "image",
      sortOrder: Number(existingCount),
      isCover: Number(existingCount) === 0,
      width: parsed.data.width ?? null,
      height: parsed.data.height ?? null,
    })
    .returning();

  revalidatePath(`/list-property/${property.id}`);
  return {
    ok: true,
    data: {
      id: row.id,
      storagePath: row.storagePath,
      publicUrl: row.publicUrl,
      sortOrder: row.sortOrder,
      isCover: row.isCover,
    },
  };
}

export async function setCoverMediaAction(
  propertyId: string,
  mediaId: string,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  const [property] = await db
    .select({ id: properties.id })
    .from(properties)
    .where(and(eq(properties.id, propertyId), eq(properties.ownerId, user.id)))
    .limit(1);

  if (!property) return { ok: false, error: "Access denied" };

  await db
    .update(propertyMedia)
    .set({ isCover: false })
    .where(eq(propertyMedia.propertyId, propertyId));

  await db
    .update(propertyMedia)
    .set({ isCover: true })
    .where(
      and(
        eq(propertyMedia.id, mediaId),
        eq(propertyMedia.propertyId, propertyId),
      ),
    );

  revalidatePath(`/list-property/${propertyId}`);
  revalidatePath("/dashboard/listings");
  return { ok: true };
}

export async function deletePropertyMediaAction(
  propertyId: string,
  mediaId: string,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  const [property] = await db
    .select({ id: properties.id })
    .from(properties)
    .where(and(eq(properties.id, propertyId), eq(properties.ownerId, user.id)))
    .limit(1);

  if (!property) return { ok: false, error: "Access denied" };

  const [media] = await db
    .delete(propertyMedia)
    .where(
      and(
        eq(propertyMedia.id, mediaId),
        eq(propertyMedia.propertyId, propertyId),
      ),
    )
    .returning();

  if (media) {
    const supabase = await createClient();
    await supabase.storage.from("property-media").remove([media.storagePath]);

    if (media.isCover) {
      const [firstRemaining] = await db
        .select({ id: propertyMedia.id })
        .from(propertyMedia)
        .where(eq(propertyMedia.propertyId, propertyId))
        .limit(1);

      if (firstRemaining) {
        await db
          .update(propertyMedia)
          .set({ isCover: true })
          .where(eq(propertyMedia.id, firstRemaining.id));
      }
    }
  }

  revalidatePath(`/list-property/${propertyId}`);
  revalidatePath("/dashboard/listings");
  return { ok: true };
}

export async function publishPropertyAction(
  propertyId: string,
): Promise<ActionResult<{ slug: string }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please sign in first." };

  const [profile] = await db
    .select({ phoneVerifiedAt: profiles.phoneVerifiedAt })
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);

  if (!profile?.phoneVerifiedAt) {
    return {
      ok: false,
      error: "Verify your phone number in Settings before publishing.",
    };
  }

  const [property] = await db
    .select({
      id: properties.id,
      slug: properties.slug,
      priceMinor: properties.priceMinor,
      location: properties.location,
    })
    .from(properties)
    .where(and(eq(properties.id, propertyId), eq(properties.ownerId, user.id)))
    .limit(1);

  if (!property) {
    return { ok: false, error: "Listing not found." };
  }

  const [{ value: mediaCount }] = await db
    .select({ value: count() })
    .from(propertyMedia)
    .where(eq(propertyMedia.propertyId, property.id));

  if (Number(mediaCount) < 3) {
    return {
      ok: false,
      error: `Upload at least 3 photos to publish (currently ${mediaCount}/3).`,
    };
  }

  if (property.priceMinor <= BigInt(0)) {
    return { ok: false, error: "Price must be greater than zero." };
  }

  await db
    .update(properties)
    .set({
      status: "active",
      publishedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(properties.id, property.id));

  revalidatePath("/dashboard/listings");
  revalidatePath("/explore");
  return { ok: true, data: { slug: property.slug } };
}

export async function updateListingStatusAction(
  propertyId: string,
  status: "active" | "paused" | "rented" | "sold",
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  const [property] = await db
    .select({ id: properties.id })
    .from(properties)
    .where(and(eq(properties.id, propertyId), eq(properties.ownerId, user.id)))
    .limit(1);

  if (!property) return { ok: false, error: "Listing not found." };

  await db
    .update(properties)
    .set({ status, updatedAt: new Date() })
    .where(eq(properties.id, propertyId));

  revalidatePath("/dashboard/listings");
  revalidatePath("/explore");
  return { ok: true };
}

export async function deletePropertyAction(
  propertyId: string,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  const [property] = await db
    .select({ id: properties.id })
    .from(properties)
    .where(and(eq(properties.id, propertyId), eq(properties.ownerId, user.id)))
    .limit(1);

  if (!property) return { ok: false, error: "Listing not found." };

  const mediaRows = await db
    .select({ storagePath: propertyMedia.storagePath })
    .from(propertyMedia)
    .where(eq(propertyMedia.propertyId, propertyId));

  if (mediaRows.length > 0) {
    const supabase = await createClient();
    await supabase.storage
      .from("property-media")
      .remove(mediaRows.map((m) => m.storagePath));
  }

  await db.delete(properties).where(eq(properties.id, propertyId));
  revalidatePath("/dashboard/listings");
  revalidatePath("/explore");
  return { ok: true };
}

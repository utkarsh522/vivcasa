"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { savedProperties } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/utils";

export interface ToggleSaveResult {
  ok: boolean;
  saved?: boolean;
  requiresAuth?: boolean;
  error?: string;
}

export async function toggleSavePropertyAction(
  propertyId: string,
): Promise<ToggleSaveResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, requiresAuth: true, error: "Sign in to save homes." };
  }

  if (!isDatabaseConfigured()) {
    return {
      ok: false,
      error: "Add your database password to DATABASE_URL in .env.local first.",
    };
  }

  const [existing] = await db
    .select({ propertyId: savedProperties.propertyId })
    .from(savedProperties)
    .where(
      and(
        eq(savedProperties.profileId, user.id),
        eq(savedProperties.propertyId, propertyId),
      ),
    )
    .limit(1);

  if (existing) {
    await db
      .delete(savedProperties)
      .where(
        and(
          eq(savedProperties.profileId, user.id),
          eq(savedProperties.propertyId, propertyId),
        ),
      );
    revalidatePath("/dashboard/saved");
    return { ok: true, saved: false };
  }

  await db
    .insert(savedProperties)
    .values({ profileId: user.id, propertyId })
    .onConflictDoNothing();

  revalidatePath("/dashboard/saved");
  return { ok: true, saved: true };
}

"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { isDatabaseConfigured } from "@/lib/utils";
import { updatePreferencesSchema } from "@/lib/validation/profile";

export interface PreferencesActionState {
  ok: boolean;
  message: string;
}

export async function updatePreferencesAction(
  _prevState: PreferencesActionState,
  formData: FormData,
): Promise<PreferencesActionState> {
  if (!isDatabaseConfigured()) {
    return {
      ok: false,
      message: "Add your Supabase database password to DATABASE_URL in .env.local first.",
    };
  }

  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, message: "Please sign in to save your preferences." };
  }

  const parsed = updatePreferencesSchema.safeParse({
    fullName: formData.get("fullName"),
    preferredCurrency: formData.get("preferredCurrency"),
    preferredAreaUnit: formData.get("preferredAreaUnit"),
    countryCode: formData.get("countryCode") ?? "",
    whatsappEnabled: formData.get("whatsappEnabled") === "on",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  await db
    .update(profiles)
    .set({
      fullName: parsed.data.fullName,
      preferredCurrency: parsed.data.preferredCurrency,
      preferredAreaUnit: parsed.data.preferredAreaUnit,
      countryCode: parsed.data.countryCode || null,
      whatsappEnabled: parsed.data.whatsappEnabled,
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, user.id));

  revalidatePath("/dashboard/settings");
  return { ok: true, message: "Preferences updated." };
}

export async function syncVerifiedPhoneAction(): Promise<PreferencesActionState> {
  if (!isDatabaseConfigured()) {
    return {
      ok: false,
      message:
        "Phone verified in Auth, but DATABASE_URL needs your password in .env.local to sync to profiles.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Please sign in first." };
  }

  if (!user.phone || !user.phone_confirmed_at) {
    return {
      ok: false,
      message: "Phone number is not confirmed yet by Supabase Auth.",
    };
  }

  await db
    .update(profiles)
    .set({
      phoneE164: user.phone.startsWith("+") ? user.phone : `+${user.phone}`,
      phoneVerifiedAt: new Date(user.phone_confirmed_at),
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, user.id));

  revalidatePath("/dashboard/settings");
  revalidatePath("/list-property");
  return { ok: true, message: "Phone verification synced." };
}

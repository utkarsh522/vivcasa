import { ShieldAlert } from "lucide-react";
import { PreferencesForm } from "@/components/preferences-form";
import { PhoneVerifyCard } from "@/components/phone-verify-card";
import { getCurrentProfile, requireAuth } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/utils";

interface SettingsPageProps {
  searchParams: Promise<{ verifyPhone?: string }>;
}

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const user = await requireAuth("/dashboard/settings");
  const dbReady = isDatabaseConfigured();
  const profile = dbReady ? await getCurrentProfile() : null;
  const params = await searchParams;

  const isPhoneVerified = Boolean(
    profile?.phoneVerifiedAt || user.phone_confirmed_at,
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight text-foreground">
        Account &amp; region settings
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Signed in as{" "}
        <span className="font-medium text-foreground">{user.email}</span>
      </p>

      {!dbReady && (
        <div className="mt-6 rounded-2xl border border-warm/30 bg-warm/10 p-4 text-sm text-foreground">
          <strong>Database password needed:</strong> Replace{" "}
          <code>YOUR_DB_PASSWORD</code> in <code>.env.local</code> to load and
          save profile preferences.
        </div>
      )}

      {params.verifyPhone === "1" && !isPhoneVerified && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-warm/30 bg-warm/10 p-4 text-sm">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warm" />
          <p>
            Verify your phone number before publishing property listings or
            revealing owner contact details.
          </p>
        </div>
      )}

      <div className="mt-8 grid gap-6">
        <section className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-lg font-semibold text-foreground">
            Profile &amp; display preferences
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Control how prices and property areas are displayed across ViVCASA.
          </p>
          <div className="mt-5">
            <PreferencesForm
              initialValues={{
                fullName: profile?.fullName ?? "",
                preferredCurrency: profile?.preferredCurrency?.trim() ?? "USD",
                preferredAreaUnit: profile?.preferredAreaUnit ?? "sqft",
                countryCode: profile?.countryCode?.trim() ?? "",
                whatsappEnabled: profile?.whatsappEnabled ?? false,
              }}
            />
          </div>
        </section>

        <PhoneVerifyCard
          initialPhone={profile?.phoneE164 ?? user.phone ?? ""}
          isVerified={isPhoneVerified}
        />
      </div>
    </div>
  );
}

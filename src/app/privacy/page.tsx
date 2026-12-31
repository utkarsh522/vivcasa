import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight text-foreground">
        Privacy Policy
      </h1>
      <p className="text-sm text-muted-foreground">
        Last updated: December 31, 2026
      </p>

      <div className="space-y-4 text-sm leading-relaxed text-muted-foreground">
        <section>
          <h2 className="text-base font-semibold text-foreground">
            1. Information we collect
          </h2>
          <p className="mt-1">
            When you create a ViVCASA account, we store your email address,
            optional profile name, currency and area unit preferences, and any
            phone number you verify via OTP. If you publish listings, we store
            the property details, coordinates, and photos you upload.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">
            2. Contact privacy &amp; gating
          </h2>
          <p className="mt-1">
            Phone numbers and WhatsApp links are never publicly exposed on
            listing pages. They are only revealed to authenticated,
            phone-verified users subject to hourly rate limits to deter spam and
            scraping. Owners may also hide exact street addresses so only an
            approximate neighborhood circle appears on the map.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">
            3. Inquiries &amp; notifications
          </h2>
          <p className="mt-1">
            When you submit an inquiry or tour request, your message and chosen
            contact details are shared directly with the listing owner so they
            can respond.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">
            4. Storage &amp; cookies
          </h2>
          <p className="mt-1">
            We use Supabase for secure authentication cookies, PostgreSQL data
            storage, and property media hosting. You may request account or
            listing deletion at any time.
          </p>
        </section>
      </div>
    </div>
  );
}

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight text-foreground">
        Terms of Service
      </h1>
      <p className="text-sm text-muted-foreground">
        Last updated: December 31, 2026
      </p>

      <div className="space-y-4 text-sm leading-relaxed text-muted-foreground">
        <section>
          <h2 className="text-base font-semibold text-foreground">
            1. Listing accuracy
          </h2>
          <p className="mt-1">
            Owners and agents are responsible for keeping property descriptions,
            availability, photos, and pricing accurate and lawful. Misleading,
            duplicate, or fraudulent listings may be flagged or removed.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">
            2. Multi-currency estimates
          </h2>
          <p className="mt-1">
            Prices marked with &quot;≈&quot; are informational conversions based
            on periodic USD reference rates. The listing&apos;s original
            currency and amount are always authoritative.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">
            3. Community moderation
          </h2>
          <p className="mt-1">
            Listings reported by multiple verified users may be automatically
            paused pending moderation review. ViVCASA is a marketplace venue and
            does not act as a broker or party to lease/sale agreements.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">
            4. Acceptable use
          </h2>
          <p className="mt-1">
            Automated scraping, spam inquiries, harassment, and circumventing
            phone verification or rate limits are strictly prohibited and may
            result in account suspension.
          </p>
        </section>
      </div>
    </div>
  );
}

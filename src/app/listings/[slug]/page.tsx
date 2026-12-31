import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Calendar,
  Car,
  CheckCircle2,
  MapPin,
  Maximize2,
  ShieldCheck,
  Sofa,
} from "lucide-react";
import { getCurrentProfile } from "@/lib/auth/session";
import {
  convertCurrencyMinor,
  formatMoney,
  fromMinorUnits,
} from "@/lib/currency";
import { formatArea } from "@/lib/units";
import { getExchangeRateMap, getPropertyBySlug } from "@/lib/properties/search";
import { ListingGallery } from "@/components/listing-gallery";
import { ListingDetailMap } from "@/components/listing-detail-map";
import { SavePropertyButton } from "@/components/save-property-button";
import { InquiryPanel } from "@/components/inquiry-panel";
import { ReportListingButton } from "@/components/report-listing-button";

interface ListingDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ListingDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property) {
    return { title: "Listing not found" };
  }

  const price = formatMoney(property.priceMinor, property.currencyCode);
  return {
    title: `${property.title} — ${price}`,
    description: property.description.slice(0, 160),
    openGraph: {
      title: `${property.title} | ViVCASA`,
      description: `${price} · ${property.locality}, ${property.city}`,
      images: property.media[0]?.publicUrl
        ? [{ url: property.media[0].publicUrl }]
        : undefined,
    },
  };
}

export default async function ListingDetailPage({
  params,
}: ListingDetailPageProps) {
  const { slug } = await params;
  const [profile, exchangeRates] = await Promise.all([
    getCurrentProfile().catch(() => null),
    getExchangeRateMap(),
  ]);

  const property = await getPropertyBySlug(slug, profile?.id);
  if (!property) {
    notFound();
  }

  const preferredCurrency = profile?.preferredCurrency?.trim() || "USD";
  const preferredAreaUnit = profile?.preferredAreaUnit ?? "sqft";
  const periodSuffix =
    property.pricePeriod === "monthly"
      ? "/mo"
      : property.pricePeriod === "yearly"
        ? "/yr"
        : "";

  const originalPrice = formatMoney(property.priceMinor, property.currencyCode);
  let convertedPrice: string | null = null;
  if (
    preferredCurrency !== property.currencyCode &&
    exchangeRates[property.currencyCode] &&
    exchangeRates[preferredCurrency]
  ) {
    try {
      const convertedMinor = convertCurrencyMinor(
        property.priceMinor,
        property.currencyCode,
        preferredCurrency,
        exchangeRates,
      );
      convertedPrice = `≈ ${formatMoney(convertedMinor, preferredCurrency)}${periodSuffix}`;
    } catch {
      convertedPrice = null;
    }
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: property.title,
    description: property.description,
    url: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/listings/${property.slug}`,
    offers: {
      "@type": "Offer",
      price: fromMinorUnits(property.priceMinor, property.currencyCode),
      priceCurrency: property.currencyCode,
    },
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/explore/${property.countryCode.toLowerCase()}/${encodeURIComponent(
            property.city.toLowerCase().replace(/\s+/g, "-"),
          )}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to {property.city}</span>
        </Link>

        <SavePropertyButton
          propertyId={property.id}
          initialSaved={property.isSaved}
          variant="pill"
        />
      </div>

      <ListingGallery title={property.title} items={property.media} />

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Main column */}
        <div className="space-y-8">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent">
                For {property.purpose}
              </span>
              <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-medium capitalize text-muted-foreground">
                {property.propertyType}
              </span>
              {property.status !== "active" && (
                <span className="rounded-full bg-warm/15 px-3 py-1 text-xs font-semibold uppercase text-warm">
                  {property.status}
                </span>
              )}
            </div>

            <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
              {property.title}
            </h1>

            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4 text-accent" />
              <span>
                {[
                  property.addressLine1,
                  property.locality,
                  property.city,
                  property.adminArea1,
                  property.countryCode,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </span>
            </p>
          </div>

          {/* Key Specs */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-border bg-surface p-4">
              <BedDouble className="h-4 w-4 text-accent" />
              <p className="mt-2 text-lg font-bold text-foreground">
                {property.bedrooms === 0 ? "Studio" : property.bedrooms}
              </p>
              <p className="text-xs text-muted-foreground">Bedrooms</p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4">
              <Bath className="h-4 w-4 text-accent" />
              <p className="mt-2 text-lg font-bold text-foreground">
                {property.bathrooms}
              </p>
              <p className="text-xs text-muted-foreground">Bathrooms</p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4">
              <Maximize2 className="h-4 w-4 text-accent" />
              <p className="mt-2 text-lg font-bold text-foreground">
                {formatArea(property.areaSqm, preferredAreaUnit)}
              </p>
              <p className="text-xs text-muted-foreground">Living area</p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-4">
              <Sofa className="h-4 w-4 text-accent" />
              <p className="mt-2 text-base font-bold capitalize text-foreground">
                {property.furnishing.replace("_", " ")}
              </p>
              <p className="text-xs text-muted-foreground">Furnishing</p>
            </div>
          </div>

          {/* Description */}
          <section>
            <h2 className="text-xl font-semibold text-foreground">
              About this home
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {property.description}
            </p>
          </section>

          {/* Extra details */}
          <section className="grid gap-3 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-3">
            <div className="flex items-center gap-2.5 text-sm">
              <Car className="h-4 w-4 text-accent" />
              <span>{property.parkingSpaces} parking space(s)</span>
            </div>
            {property.floorNumber != null && (
              <div className="text-sm">
                <span className="text-muted-foreground">Floor: </span>
                <span className="font-medium text-foreground">
                  {property.floorNumber}
                  {property.totalFloors ? ` of ${property.totalFloors}` : ""}
                </span>
              </div>
            )}
            {property.availableFrom && (
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-accent" />
                <span>Available {property.availableFrom}</span>
              </div>
            )}
            {property.yearBuilt && (
              <div className="text-sm">
                <span className="text-muted-foreground">Built: </span>
                <span className="font-medium text-foreground">
                  {property.yearBuilt}
                </span>
              </div>
            )}
          </section>

          {/* Amenities */}
          {property.amenities.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold text-foreground">
                Amenities
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {property.amenities.map((amenity) => (
                  <div
                    key={amenity.id}
                    className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm"
                  >
                    <CheckCircle2 className="h-4 w-4 text-accent" />
                    <span>{amenity.label}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Map */}
          {property.lat != null && property.lng != null && (
            <section>
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <h2 className="text-xl font-semibold text-foreground">
                  Location
                </h2>
                {property.hideExactAddress && (
                  <span className="text-xs text-muted-foreground">
                    Approximate area shown for owner privacy
                  </span>
                )}
              </div>
              <ListingDetailMap
                lat={property.lat}
                lng={property.lng}
                approximate={property.hideExactAddress}
              />
            </section>
          )}
        </div>

        {/* Sticky sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
            <p className="text-3xl font-bold tracking-tight text-foreground">
              {originalPrice}
              <span className="text-base font-medium text-muted-foreground">
                {periodSuffix}
              </span>
            </p>
            {convertedPrice && (
              <p className="mt-1 text-sm font-medium text-muted-foreground">
                {convertedPrice} ({preferredCurrency})
              </p>
            )}

            {(property.depositMinor != null ||
              property.maintenanceMinor != null) && (
              <div className="mt-4 space-y-1.5 border-t border-border pt-4 text-sm">
                {property.depositMinor != null && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Deposit</span>
                    <span className="font-medium text-foreground">
                      {formatMoney(property.depositMinor, property.currencyCode)}
                    </span>
                  </div>
                )}
                {property.maintenanceMinor != null && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Maintenance</span>
                    <span className="font-medium text-foreground">
                      {formatMoney(
                        property.maintenanceMinor,
                        property.currencyCode,
                      )}
                      /mo
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 rounded-xl border border-border bg-background p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Listed by
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {property.owner?.fullName || "ViVCASA Owner"}
              </p>
              {property.owner?.phoneVerifiedAt && (
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-accent">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Phone verified
                </p>
              )}
            </div>

            <div className="mt-5">
              <InquiryPanel
                propertyId={property.id}
                isOwner={profile?.id === property.ownerId}
                isSignedIn={Boolean(profile)}
                isPhoneVerified={Boolean(profile?.phoneVerifiedAt)}
                whatsappEnabled={Boolean(property.owner?.whatsappEnabled)}
                defaultEmail={profile?.email ?? ""}
                defaultPhone={profile?.phoneE164 ?? ""}
              />
            </div>

            {profile?.id !== property.ownerId && (
              <div className="mt-4 border-t border-border pt-3">
                <ReportListingButton propertyId={property.id} />
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

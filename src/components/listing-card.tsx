import Link from "next/link";
import { Building2, MapPin } from "lucide-react";
import { convertCurrencyMinor, formatMoney } from "@/lib/currency";
import { formatArea, type AreaUnit } from "@/lib/units";
import type { SearchListingItem } from "@/lib/properties/search";
import { SavePropertyButton } from "@/components/save-property-button";

interface ListingCardProps {
  listing: SearchListingItem;
  preferredCurrency: string;
  preferredAreaUnit: AreaUnit;
  exchangeRates: Record<string, number>;
  isSaved: boolean;
  isHighlighted?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export function ListingCard({
  listing,
  preferredCurrency,
  preferredAreaUnit,
  exchangeRates,
  isSaved,
  isHighlighted = false,
  onMouseEnter,
  onMouseLeave,
}: ListingCardProps) {
  const originalMinor = BigInt(listing.priceMinor);
  const priceLabel = formatMoney(originalMinor, listing.currencyCode);
  const periodSuffix =
    listing.pricePeriod === "monthly"
      ? "/mo"
      : listing.pricePeriod === "yearly"
        ? "/yr"
        : "";

  let convertedLabel: string | null = null;
  if (
    preferredCurrency &&
    preferredCurrency !== listing.currencyCode &&
    exchangeRates[listing.currencyCode] &&
    exchangeRates[preferredCurrency]
  ) {
    try {
      const convertedMinor = convertCurrencyMinor(
        originalMinor,
        listing.currencyCode,
        preferredCurrency,
        exchangeRates,
      );
      convertedLabel = `≈ ${formatMoney(convertedMinor, preferredCurrency)}${periodSuffix}`;
    } catch {
      convertedLabel = null;
    }
  }

  return (
    <article
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`group overflow-hidden rounded-2xl border bg-surface transition ${
        isHighlighted
          ? "border-accent shadow-md ring-1 ring-accent/20"
          : "border-border hover:border-accent/40 hover:shadow-sm"
      }`}
    >
      <Link href={`/listings/${listing.slug}`} className="block">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-muted">
          {listing.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={listing.coverUrl}
              alt={listing.title}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
              <Building2 className="h-8 w-8" />
            </div>
          )}

          <div className="absolute left-3 top-3 flex items-center gap-1.5">
            <span className="rounded-full bg-surface/95 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-foreground shadow-sm">
              {listing.purpose === "sale" ? "For Sale" : "For Rent"}
            </span>
            {listing.isFeatured && (
              <span className="rounded-full bg-warm px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
                Featured
              </span>
            )}
          </div>

          <div className="absolute right-3 top-3">
            <SavePropertyButton propertyId={listing.id} initialSaved={isSaved} />
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-lg font-bold tracking-tight text-foreground">
              {priceLabel}
              <span className="text-sm font-medium text-muted-foreground">
                {periodSuffix}
              </span>
            </p>
            {convertedLabel && (
              <span className="text-xs font-medium text-muted-foreground">
                {convertedLabel}
              </span>
            )}
          </div>

          <h3 className="mt-1 line-clamp-1 text-sm font-semibold text-foreground group-hover:text-accent">
            {listing.title}
          </h3>

          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" />
            <span className="truncate">
              {listing.locality}, {listing.city}, {listing.countryCode}
            </span>
          </p>

          <div className="mt-3 flex items-center gap-3 border-t border-border/70 pt-3 text-xs font-medium text-muted-foreground">
            <span>{listing.bedrooms === 0 ? "Studio" : `${listing.bedrooms} bd`}</span>
            <span>·</span>
            <span>{listing.bathrooms} ba</span>
            <span>·</span>
            <span>{formatArea(listing.areaSqm, preferredAreaUnit)}</span>
            <span className="ml-auto capitalize">{listing.propertyType}</span>
          </div>
        </div>
      </Link>
    </article>
  );
}

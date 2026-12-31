"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  PhoneCall,
  Rocket,
  Save,
} from "lucide-react";
import { SUPPORTED_CURRENCIES, type CurrencyCode } from "@/lib/currency";
import type { AreaUnit } from "@/lib/units";
import {
  publishPropertyAction,
  savePropertyDraftAction,
} from "@/app/list-property/actions";
import { MapPinPicker } from "@/components/map-pin-picker";
import {
  PropertyPhotoUploader,
  type UploadedMediaItem,
} from "@/components/property-photo-uploader";

export interface AmenityOption {
  id: string;
  label: string;
  category: string;
}

export interface WizardInitialData {
  id?: string;
  status?: string;
  purpose: "rent" | "sale";
  propertyType: "apartment" | "house" | "villa" | "studio";
  title: string;
  description: string;
  priceAmount: number;
  currencyCode: CurrencyCode;
  pricePeriod: "total" | "monthly" | "yearly";
  depositAmount: string;
  maintenanceAmount: string;
  bedrooms: number;
  bathrooms: number;
  areaValue: number;
  areaUnit: AreaUnit;
  furnishing: "unfurnished" | "semi_furnished" | "furnished";
  floorNumber: string;
  totalFloors: string;
  parkingSpaces: number;
  yearBuilt: string;
  availableFrom: string;
  amenityIds: string[];
  countryCode: string;
  adminArea1: string;
  city: string;
  locality: string;
  postalCode: string;
  addressLine1: string;
  hideExactAddress: boolean;
  lat: number;
  lng: number;
  media: UploadedMediaItem[];
}

interface ListingWizardProps {
  initialData: WizardInitialData;
  amenities: AmenityOption[];
  isPhoneVerified: boolean;
  databaseConfigured: boolean;
}

const STEPS = [
  { id: 1, title: "Basics" },
  { id: 2, title: "Pricing & Details" },
  { id: 3, title: "Location" },
  { id: 4, title: "Photos & Publish" },
] as const;

export function ListingWizard({
  initialData,
  amenities,
  isPhoneVerified,
  databaseConfigured,
}: ListingWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState(initialData.id ? 4 : 1);
  const [propertyId, setPropertyId] = useState<string | undefined>(
    initialData.id,
  );
  const [form, setForm] = useState(initialData);
  const [media, setMedia] = useState<UploadedMediaItem[]>(initialData.media);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function update<K extends keyof WizardInitialData>(
    key: K,
    value: WizardInitialData[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function toggleAmenity(id: string) {
    setForm((prev) => ({
      ...prev,
      amenityIds: prev.amenityIds.includes(id)
        ? prev.amenityIds.filter((a) => a !== id)
        : [...prev.amenityIds, id],
    }));
  }

  async function saveDraft(advanceToStep?: number): Promise<boolean> {
    setSaving(true);
    setError(null);
    setNotice(null);

    const res = await savePropertyDraftAction({
      id: propertyId,
      purpose: form.purpose,
      propertyType: form.propertyType,
      title: form.title,
      description: form.description,
      priceAmount: Number(form.priceAmount),
      currencyCode: form.currencyCode,
      pricePeriod: form.purpose === "sale" ? "total" : form.pricePeriod,
      depositAmount: form.depositAmount ? Number(form.depositAmount) : null,
      maintenanceAmount: form.maintenanceAmount
        ? Number(form.maintenanceAmount)
        : null,
      bedrooms: Number(form.bedrooms),
      bathrooms: Number(form.bathrooms),
      areaValue: Number(form.areaValue),
      areaUnit: form.areaUnit,
      furnishing: form.furnishing,
      floorNumber: form.floorNumber ? Number(form.floorNumber) : null,
      totalFloors: form.totalFloors ? Number(form.totalFloors) : null,
      parkingSpaces: Number(form.parkingSpaces),
      yearBuilt: form.yearBuilt ? Number(form.yearBuilt) : null,
      availableFrom: form.availableFrom || null,
      amenityIds: form.amenityIds,
      countryCode: form.countryCode,
      adminArea1: form.adminArea1 || null,
      city: form.city,
      locality: form.locality,
      postalCode: form.postalCode || null,
      addressLine1: form.addressLine1 || null,
      hideExactAddress: form.hideExactAddress,
      lat: form.lat,
      lng: form.lng,
    });

    setSaving(false);

    if (!res.ok || !res.data) {
      setError(res.error ?? "Could not save draft.");
      return false;
    }

    setPropertyId(res.data.id);
    setNotice("Draft saved.");
    if (advanceToStep) setStep(advanceToStep);
    return true;
  }

  async function handlePublish() {
    if (!propertyId) {
      const saved = await saveDraft();
      if (!saved) return;
    }
    if (!propertyId) return;

    setPublishing(true);
    setError(null);
    setNotice(null);

    const res = await publishPropertyAction(propertyId);
    setPublishing(false);

    if (!res.ok) {
      setError(res.error ?? "Could not publish listing.");
      return;
    }

    router.push("/dashboard/listings?published=1");
  }

  const hasEnoughPhotos = media.length >= 3;
  const readyToPublish = Boolean(propertyId && isPhoneVerified && hasEnoughPhotos);

  return (
    <div className="space-y-6">
      {!databaseConfigured && (
        <div className="rounded-2xl border border-warm/30 bg-warm/10 p-4 text-sm text-foreground">
          <strong>One step left to save drafts:</strong> Add your Supabase
          database password to <code>DATABASE_URL</code> in{" "}
          <code>.env.local</code> and restart the dev server.
        </div>
      )}

      {/* Stepper */}
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((s) => {
          const active = step === s.id;
          const done = step > s.id;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => {
                  if (s.id === 4 && !propertyId) {
                    void saveDraft(4);
                    return;
                  }
                  setStep(s.id);
                }}
                className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                  active
                    ? "border-accent bg-accent text-white"
                    : done
                      ? "border-accent/30 bg-accent-soft text-accent"
                      : "border-border bg-surface text-muted-foreground hover:text-foreground"
                }`}
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-black/10 text-[11px]">
                  {s.id}
                </span>
                <span className="truncate">{s.title}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* Card */}
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                Listing basics
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Tell renters or buyers what you&apos;re offering.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Purpose
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["rent", "sale"] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        update("purpose", p);
                        update("pricePeriod", p === "sale" ? "total" : "monthly");
                      }}
                      className={`rounded-xl border px-3 py-2.5 text-sm font-semibold capitalize transition ${
                        form.purpose === p
                          ? "border-accent bg-accent-soft text-accent"
                          : "border-border bg-surface text-muted-foreground hover:bg-surface-muted"
                      }`}
                    >
                      For {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="propertyType"
                  className="mb-1.5 block text-sm font-medium"
                >
                  Property type
                </label>
                <select
                  id="propertyType"
                  value={form.propertyType}
                  onChange={(e) =>
                    update(
                      "propertyType",
                      e.target.value as WizardInitialData["propertyType"],
                    )
                  }
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                >
                  <option value="apartment">Apartment</option>
                  <option value="house">House</option>
                  <option value="villa">Villa</option>
                  <option value="studio">Studio</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="title"
                className="mb-1.5 block text-sm font-medium"
              >
                Headline
              </label>
              <input
                id="title"
                type="text"
                value={form.title}
                onChange={(e) => update("title", e.target.value)}
                placeholder="e.g. Sunlit 2BR Corner Apartment near Central Park"
                className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>

            <div>
              <label
                htmlFor="description"
                className="mb-1.5 block text-sm font-medium"
              >
                Description
              </label>
              <textarea
                id="description"
                rows={5}
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
                placeholder="Highlight natural light, transit access, neighborhood, and lease/sale terms (at least 30 characters)..."
                className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                Pricing &amp; property details
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Prices are stored in their original currency; area is normalized
                to m² automatically.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="currencyCode"
                  className="mb-1.5 block text-sm font-medium"
                >
                  Currency
                </label>
                <select
                  id="currencyCode"
                  value={form.currencyCode}
                  onChange={(e) =>
                    update("currencyCode", e.target.value as CurrencyCode)
                  }
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent"
                >
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="priceAmount"
                  className="mb-1.5 block text-sm font-medium"
                >
                  Price
                </label>
                <input
                  id="priceAmount"
                  type="number"
                  min={1}
                  step="any"
                  value={form.priceAmount || ""}
                  onChange={(e) =>
                    update("priceAmount", Number(e.target.value))
                  }
                  placeholder="2500"
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                />
              </div>

              <div>
                <label
                  htmlFor="pricePeriod"
                  className="mb-1.5 block text-sm font-medium"
                >
                  Period
                </label>
                <select
                  id="pricePeriod"
                  disabled={form.purpose === "sale"}
                  value={form.purpose === "sale" ? "total" : form.pricePeriod}
                  onChange={(e) =>
                    update(
                      "pricePeriod",
                      e.target.value as WizardInitialData["pricePeriod"],
                    )
                  }
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent disabled:opacity-60"
                >
                  {form.purpose === "sale" ? (
                    <option value="total">Total price</option>
                  ) : (
                    <>
                      <option value="monthly">Per month</option>
                      <option value="yearly">Per year</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            {form.purpose === "rent" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="depositAmount"
                    className="mb-1.5 block text-sm font-medium"
                  >
                    Security deposit (optional)
                  </label>
                  <input
                    id="depositAmount"
                    type="number"
                    min={0}
                    step="any"
                    value={form.depositAmount}
                    onChange={(e) => update("depositAmount", e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label
                    htmlFor="maintenanceAmount"
                    className="mb-1.5 block text-sm font-medium"
                  >
                    Monthly maintenance (optional)
                  </label>
                  <input
                    id="maintenanceAmount"
                    type="number"
                    min={0}
                    step="any"
                    value={form.maintenanceAmount}
                    onChange={(e) =>
                      update("maintenanceAmount", e.target.value)
                    }
                    className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                  />
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Bedrooms
                </label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  value={form.bedrooms}
                  onChange={(e) => update("bedrooms", Number(e.target.value))}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Bathrooms
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={25}
                  step={0.5}
                  value={form.bathrooms}
                  onChange={(e) => update("bathrooms", Number(e.target.value))}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Area</label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={form.areaValue || ""}
                  onChange={(e) => update("areaValue", Number(e.target.value))}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Unit</label>
                <select
                  value={form.areaUnit}
                  onChange={(e) =>
                    update("areaUnit", e.target.value as AreaUnit)
                  }
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent"
                >
                  <option value="sqft">sq ft</option>
                  <option value="sqm">m²</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Furnishing
                </label>
                <select
                  value={form.furnishing}
                  onChange={(e) =>
                    update(
                      "furnishing",
                      e.target.value as WizardInitialData["furnishing"],
                    )
                  }
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent"
                >
                  <option value="unfurnished">Unfurnished</option>
                  <option value="semi_furnished">Semi-furnished</option>
                  <option value="furnished">Furnished</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Parking spaces
                </label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={form.parkingSpaces}
                  onChange={(e) =>
                    update("parkingSpaces", Number(e.target.value))
                  }
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Available from
                </label>
                <input
                  type="date"
                  value={form.availableFrom}
                  onChange={(e) => update("availableFrom", e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent"
                />
              </div>
            </div>

            {amenities.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-medium">Amenities</p>
                <div className="flex flex-wrap gap-2">
                  {amenities.map((item) => {
                    const checked = form.amenityIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleAmenity(item.id)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                          checked
                            ? "border-accent bg-accent-soft text-accent"
                            : "border-border bg-surface text-muted-foreground hover:bg-surface-muted"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                Location &amp; map pin
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Search your address to auto-fill details, then drag the pin to
                the exact building.
              </p>
            </div>

            <MapPinPicker
              lat={form.lat}
              lng={form.lng}
              onLocationChange={({ lat, lng }) => {
                update("lat", lat);
                update("lng", lng);
              }}
              onSelectAddress={(result) => {
                setForm((prev) => ({
                  ...prev,
                  lat: Number(result.lat.toFixed(6)),
                  lng: Number(result.lng.toFixed(6)),
                  countryCode: result.countryCode,
                  adminArea1: result.adminArea1 ?? prev.adminArea1,
                  city: result.city || prev.city,
                  locality: result.locality || prev.locality,
                  postalCode: result.postalCode ?? prev.postalCode,
                }));
              }}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Country (2-letter ISO)
                </label>
                <input
                  type="text"
                  maxLength={2}
                  value={form.countryCode}
                  onChange={(e) =>
                    update("countryCode", e.target.value.toUpperCase())
                  }
                  placeholder="IN, US, GB, AE"
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm uppercase outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  State / Province / Region
                </label>
                <input
                  type="text"
                  value={form.adminArea1}
                  onChange={(e) => update("adminArea1", e.target.value)}
                  placeholder="Karnataka, California, etc."
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">City</label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => update("city", e.target.value)}
                  placeholder="Bengaluru"
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Neighborhood / Locality
                </label>
                <input
                  type="text"
                  value={form.locality}
                  onChange={(e) => update("locality", e.target.value)}
                  placeholder="Indiranagar"
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Postal / ZIP code
                </label>
                <input
                  type="text"
                  value={form.postalCode}
                  onChange={(e) => update("postalCode", e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Street address (optional)
                </label>
                <input
                  type="text"
                  value={form.addressLine1}
                  onChange={(e) => update("addressLine1", e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                />
              </div>
            </div>

            <label className="flex items-center gap-3 rounded-xl border border-border bg-surface-muted/50 px-4 py-3 text-sm">
              <input
                type="checkbox"
                checked={form.hideExactAddress}
                onChange={(e) => update("hideExactAddress", e.target.checked)}
                className="h-4 w-4 accent-accent"
              />
              <span>
                Hide exact street address publicly (show approximate area only)
              </span>
            </label>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                Photos &amp; publish checklist
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Add at least 3 clear photos. Your listing auto-publishes once
                every check below is green.
              </p>
            </div>

            {propertyId ? (
              <PropertyPhotoUploader
                propertyId={propertyId}
                initialMedia={media}
                onMediaChange={setMedia}
              />
            ) : (
              <div className="rounded-xl border border-border bg-surface-muted p-5 text-sm text-muted-foreground">
                Save your listing details first to unlock photo uploads.
              </div>
            )}

            <div className="rounded-2xl border border-border bg-background p-5">
              <h3 className="text-sm font-semibold text-foreground">
                Publish readiness
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2
                    className={`h-4 w-4 ${
                      propertyId ? "text-accent" : "text-muted-foreground"
                    }`}
                  />
                  <span>Listing details saved as draft</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2
                    className={`h-4 w-4 ${
                      hasEnoughPhotos ? "text-accent" : "text-muted-foreground"
                    }`}
                  />
                  <span>At least 3 photos uploaded ({media.length}/3)</span>
                </li>
                <li className="flex items-center justify-between gap-2.5">
                  <span className="flex items-center gap-2.5">
                    <PhoneCall
                      className={`h-4 w-4 ${
                        isPhoneVerified ? "text-accent" : "text-warm"
                      }`}
                    />
                    <span>
                      Phone number verified{" "}
                      {isPhoneVerified ? "(ready)" : "(required to go live)"}
                    </span>
                  </span>
                  {!isPhoneVerified && (
                    <Link
                      href="/dashboard/settings?verifyPhone=1"
                      className="text-xs font-semibold text-accent hover:underline"
                    >
                      Verify now →
                    </Link>
                  )}
                </li>
              </ul>
            </div>
          </div>
        )}

        {error && (
          <p className="mt-5 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </p>
        )}
        {notice && (
          <p className="mt-5 rounded-xl bg-accent-soft px-3.5 py-2.5 text-sm text-accent">
            {notice}
          </p>
        )}

        {/* Footer Actions */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-surface-muted disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void saveDraft()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-surface-muted disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>Save draft</span>
            </button>

            {step < 3 && (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover"
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {step === 3 && (
              <button
                type="button"
                onClick={() => void saveDraft(4)}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:opacity-60"
              >
                <span>Save &amp; add photos</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {step === 4 && (
              <button
                type="button"
                onClick={() => void handlePublish()}
                disabled={publishing || !readyToPublish}
                className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:opacity-50"
              >
                {publishing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Rocket className="h-4 w-4" />
                )}
                <span>Publish listing</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

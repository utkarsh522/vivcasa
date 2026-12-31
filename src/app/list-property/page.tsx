import { asc } from "drizzle-orm";
import { db } from "@/db";
import { amenities as amenitiesTable } from "@/db/schema";
import { getCurrentProfile, requireAuth } from "@/lib/auth/session";
import type { CurrencyCode } from "@/lib/currency";
import { isDatabaseConfigured } from "@/lib/utils";
import {
  ListingWizard,
  type AmenityOption,
  type WizardInitialData,
} from "@/components/listing-wizard";

export default async function ListPropertyPage() {
  await requireAuth("/list-property");
  const dbReady = isDatabaseConfigured();
  const profile = dbReady ? await getCurrentProfile() : null;

  let amenities: AmenityOption[] = [];
  if (dbReady) {
    try {
      amenities = await db
        .select({
          id: amenitiesTable.id,
          label: amenitiesTable.label,
          category: amenitiesTable.category,
        })
        .from(amenitiesTable)
        .orderBy(asc(amenitiesTable.label));
    } catch {
      amenities = [];
    }
  }

  const initialData: WizardInitialData = {
    purpose: "rent",
    propertyType: "apartment",
    title: "",
    description: "",
    priceAmount: 0,
    currencyCode: (profile?.preferredCurrency?.trim() as CurrencyCode) || "USD",
    pricePeriod: "monthly",
    depositAmount: "",
    maintenanceAmount: "",
    bedrooms: 2,
    bathrooms: 2,
    areaValue: 1000,
    areaUnit: profile?.preferredAreaUnit ?? "sqft",
    furnishing: "semi_furnished",
    floorNumber: "",
    totalFloors: "",
    parkingSpaces: 1,
    yearBuilt: "",
    availableFrom: "",
    amenityIds: [],
    countryCode: profile?.countryCode?.trim() || "IN",
    adminArea1: "",
    city: "",
    locality: "",
    postalCode: "",
    addressLine1: "",
    hideExactAddress: false,
    // Default centered on Bengaluru; updated instantly via address search or pin drag
    lat: 12.9716,
    lng: 77.5946,
    media: [],
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          List your property
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Save a draft anytime, pin the location on the map, upload at least 3
          photos, and publish directly.
        </p>
      </div>

      <ListingWizard
        initialData={initialData}
        amenities={amenities}
        isPhoneVerified={Boolean(profile?.phoneVerifiedAt)}
        databaseConfigured={dbReady}
      />
    </div>
  );
}

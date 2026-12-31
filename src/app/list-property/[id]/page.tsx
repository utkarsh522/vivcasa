import { notFound } from "next/navigation";
import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  amenities as amenitiesTable,
  properties,
  propertyAmenities,
  propertyMedia,
} from "@/db/schema";
import { getCurrentProfile, requireAuth } from "@/lib/auth/session";
import { fromMinorUnits, type CurrencyCode } from "@/lib/currency";
import { fromSqm } from "@/lib/units";
import { isDatabaseConfigured } from "@/lib/utils";
import {
  ListingWizard,
  type WizardInitialData,
} from "@/components/listing-wizard";

interface EditListingPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditListingPage({ params }: EditListingPageProps) {
  const { id } = await params;
  const user = await requireAuth(`/list-property/${id}`);

  if (!isDatabaseConfigured()) {
    notFound();
  }

  const [property] = await db
    .select({
      id: properties.id,
      status: properties.status,
      purpose: properties.purpose,
      propertyType: properties.propertyType,
      title: properties.title,
      description: properties.description,
      priceMinor: properties.priceMinor,
      currencyCode: properties.currencyCode,
      pricePeriod: properties.pricePeriod,
      depositMinor: properties.depositMinor,
      maintenanceMinor: properties.maintenanceMinor,
      bedrooms: properties.bedrooms,
      bathrooms: properties.bathrooms,
      areaSqm: properties.areaSqm,
      furnishing: properties.furnishing,
      floorNumber: properties.floorNumber,
      totalFloors: properties.totalFloors,
      parkingSpaces: properties.parkingSpaces,
      yearBuilt: properties.yearBuilt,
      availableFrom: properties.availableFrom,
      countryCode: properties.countryCode,
      adminArea1: properties.adminArea1,
      city: properties.city,
      locality: properties.locality,
      postalCode: properties.postalCode,
      addressLine1: properties.addressLine1,
      hideExactAddress: properties.hideExactAddress,
      lat: sql<number>`coalesce(extensions.ST_Y(${properties.location}::extensions.geometry), 12.9716)`,
      lng: sql<number>`coalesce(extensions.ST_X(${properties.location}::extensions.geometry), 77.5946)`,
    })
    .from(properties)
    .where(and(eq(properties.id, id), eq(properties.ownerId, user.id)))
    .limit(1);

  if (!property) {
    notFound();
  }

  const [profile, allAmenities, linkedAmenities, mediaRows] = await Promise.all([
    getCurrentProfile(),
    db
      .select({
        id: amenitiesTable.id,
        label: amenitiesTable.label,
        category: amenitiesTable.category,
      })
      .from(amenitiesTable)
      .orderBy(asc(amenitiesTable.label)),
    db
      .select({ amenityId: propertyAmenities.amenityId })
      .from(propertyAmenities)
      .where(eq(propertyAmenities.propertyId, property.id)),
    db
      .select({
        id: propertyMedia.id,
        storagePath: propertyMedia.storagePath,
        publicUrl: propertyMedia.publicUrl,
        sortOrder: propertyMedia.sortOrder,
        isCover: propertyMedia.isCover,
      })
      .from(propertyMedia)
      .where(eq(propertyMedia.propertyId, property.id))
      .orderBy(asc(propertyMedia.sortOrder)),
  ]);

  const currency = property.currencyCode.trim() as CurrencyCode;
  const preferredUnit = profile?.preferredAreaUnit ?? "sqft";

  const initialData: WizardInitialData = {
    id: property.id,
    status: property.status,
    purpose: property.purpose,
    propertyType: property.propertyType,
    title: property.title,
    description: property.description,
    priceAmount: fromMinorUnits(property.priceMinor, currency),
    currencyCode: currency,
    pricePeriod: property.pricePeriod,
    depositAmount:
      property.depositMinor != null
        ? String(fromMinorUnits(property.depositMinor, currency))
        : "",
    maintenanceAmount:
      property.maintenanceMinor != null
        ? String(fromMinorUnits(property.maintenanceMinor, currency))
        : "",
    bedrooms: property.bedrooms,
    bathrooms: Number(property.bathrooms),
    areaValue: Math.round(fromSqm(Number(property.areaSqm), preferredUnit)),
    areaUnit: preferredUnit,
    furnishing: property.furnishing,
    floorNumber: property.floorNumber != null ? String(property.floorNumber) : "",
    totalFloors: property.totalFloors != null ? String(property.totalFloors) : "",
    parkingSpaces: property.parkingSpaces,
    yearBuilt: property.yearBuilt != null ? String(property.yearBuilt) : "",
    availableFrom: property.availableFrom ?? "",
    amenityIds: linkedAmenities.map((a) => a.amenityId),
    countryCode: property.countryCode.trim(),
    adminArea1: property.adminArea1 ?? "",
    city: property.city,
    locality: property.locality,
    postalCode: property.postalCode ?? "",
    addressLine1: property.addressLine1 ?? "",
    hideExactAddress: property.hideExactAddress,
    lat: Number(property.lat),
    lng: Number(property.lng),
    media: mediaRows,
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Edit listing
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Status: <span className="font-semibold capitalize">{property.status}</span>
        </p>
      </div>

      <ListingWizard
        initialData={initialData}
        amenities={allAmenities}
        isPhoneVerified={Boolean(profile?.phoneVerifiedAt)}
        databaseConfigured
      />
    </div>
  );
}

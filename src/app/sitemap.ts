import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { properties } from "@/db/schema";
import { isDatabaseConfigured } from "@/lib/utils";

const LAUNCH_CITIES = [
  { country: "in", city: "bengaluru" },
  { country: "gb", city: "london" },
  { country: "ae", city: "dubai" },
  { country: "us", city: "new-york" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/explore`, lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    ...LAUNCH_CITIES.map((c) => ({
      url: `${baseUrl}/explore/${c.country}/${c.city}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
  ];

  if (!isDatabaseConfigured()) return staticRoutes;

  try {
    const active = await db
      .select({ slug: properties.slug, updatedAt: properties.updatedAt })
      .from(properties)
      .where(eq(properties.status, "active"))
      .limit(1000);

    return [
      ...staticRoutes,
      ...active.map((item) => ({
        url: `${baseUrl}/listings/${item.slug}`,
        lastModified: item.updatedAt,
        changeFrequency: "daily" as const,
        priority: 0.7,
      })),
    ];
  } catch {
    return staticRoutes;
  }
}

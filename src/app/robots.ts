import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/explore", "/listings", "/privacy", "/terms"],
      disallow: ["/admin", "/dashboard", "/api", "/auth", "/list-property"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

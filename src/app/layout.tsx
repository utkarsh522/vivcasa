import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
});

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://vivcasa.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "ViVCASA — Find Homes for Rent & Sale Worldwide",
    template: "%s | ViVCASA",
  },
  description:
    "Discover verified residential properties for rent and sale across regions with multi-currency pricing, unit conversion, and direct owner inquiries.",
  openGraph: {
    type: "website",
    siteName: "ViVCASA",
    title: "ViVCASA — Find Homes for Rent & Sale Worldwide",
    description:
      "Search residential homes across cities with multi-currency pricing, live interactive maps, and direct owner inquiries.",
    url: APP_URL,
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "ViVCASA — Homes for rent & sale worldwide",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ViVCASA — Find Homes for Rent & Sale Worldwide",
    description:
      "Search residential homes across cities with multi-currency pricing, live interactive maps, and direct owner inquiries.",
    images: ["/og-image.jpg"],
  },
  verification: {
    google: "YHKnnZLVgV0C7yn811hGFdDBIT3oqMis0UbuILhGzE4",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body className="font-sans bg-background text-foreground">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}

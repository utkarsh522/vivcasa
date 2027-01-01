import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
// @ts-expect-error Next.js provides the CSS side-effect import type in its generated environment.
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "ViVCASA — Find Homes for Rent & Sale Worldwide",
    template: "%s | ViVCASA",
  },
  description:
    "Discover verified residential properties for rent and sale across regions with multi-currency pricing, unit conversion, and direct owner inquiries.",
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

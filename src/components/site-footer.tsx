import Link from "next/link";
import messages from "@/messages/en.json";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div>
          <p className="text-base font-semibold text-foreground">
            {messages.brand.name}
          </p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            {messages.brand.tagline}
          </p>
        </div>

        <div className="flex flex-wrap gap-6 text-sm text-muted-foreground">
          <Link href="/explore?purpose=rent" className="hover:text-foreground">
            Homes for Rent
          </Link>
          <Link href="/explore?purpose=sale" className="hover:text-foreground">
            Homes for Sale
          </Link>
          <Link href="/list-property" className="hover:text-foreground">
            List a Property
          </Link>
          <Link href="/dashboard/settings" className="hover:text-foreground">
            Currency &amp; Units
          </Link>
          <Link href="/privacy" className="hover:text-foreground">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-foreground">
            Terms
          </Link>
        </div>
      </div>
      <div className="border-t border-border/70 py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {messages.brand.name}. Multi-region
        residential marketplace.
      </div>
    </footer>
  );
}

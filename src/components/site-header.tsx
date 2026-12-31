import Link from "next/link";
import { Building2, LogOut, Settings, UserRound } from "lucide-react";
import { getCurrentProfile, getCurrentUser } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/utils";
import messages from "@/messages/en.json";

export async function SiteHeader() {
  const user = await getCurrentUser();
  const profile =
    user && isDatabaseConfigured()
      ? await getCurrentProfile().catch(() => null)
      : null;

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-bold tracking-tight text-foreground"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white">
            <Building2 className="h-4 w-4" />
          </span>
          <span>{messages.brand.name}</span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
          <Link href="/" className="transition hover:text-foreground">
            {messages.nav.home}
          </Link>
          <Link href="/explore" className="transition hover:text-foreground">
            {messages.nav.explore}
          </Link>
          {user && (
            <>
              <Link
                href="/dashboard/saved"
                className="transition hover:text-foreground"
              >
                Saved
              </Link>
              <Link
                href="/dashboard/inquiries"
                className="transition hover:text-foreground"
              >
                Inquiries
              </Link>
              <Link
                href="/dashboard/listings"
                className="transition hover:text-foreground"
              >
                My Listings
              </Link>
              {profile?.isAdmin && (
                <Link
                  href="/admin"
                  className="font-semibold text-accent transition hover:text-accent-hover"
                >
                  Admin
                </Link>
              )}
            </>
          )}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/list-property"
            className="hidden rounded-full border border-border px-3.5 py-1.5 text-sm font-medium text-foreground transition hover:bg-surface-muted sm:inline-flex"
          >
            {messages.nav.listProperty}
          </Link>

          {user ? (
            <>
              <Link
                href="/dashboard/settings"
                className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1.5 text-sm font-medium text-foreground transition hover:bg-border/60"
              >
                <Settings className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {messages.nav.settings}
                </span>
              </Link>
              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm font-medium text-muted-foreground transition hover:bg-surface-muted hover:text-foreground"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {messages.nav.signOut}
                  </span>
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-sm font-medium text-white transition hover:bg-accent-hover"
            >
              <UserRound className="h-3.5 w-3.5" />
              <span>{messages.nav.login}</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

import { AuthForm } from "@/components/auth-form";
import { isSupabaseConfigured } from "@/lib/utils";
import messages from "@/messages/en.json";

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath =
    params.next && params.next.startsWith("/") ? params.next : "/dashboard/settings";

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-border bg-surface p-7 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {messages.auth.signInTitle}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {messages.auth.signInSubtitle}
        </p>

        <div className="mt-6">
          <AuthForm
            nextPath={nextPath}
            supabaseConfigured={isSupabaseConfigured()}
          />
        </div>
      </div>
    </div>
  );
}

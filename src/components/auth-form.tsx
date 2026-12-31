"use client";

import { useState, type FormEvent } from "react";
import { Mail, UserPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface AuthFormProps {
  nextPath: string;
  supabaseConfigured: boolean;
}

type AuthMode = "magic" | "signin" | "signup";

export function AuthForm({ nextPath, supabaseConfigured }: AuthFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<AuthMode>("magic");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const callbackUrl = () => {
    const origin = window.location.origin;
    return `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
  };

  function switchMode(next: AuthMode) {
    setMode(next);
    setError(null);
    setStatus(null);
  }

  async function handleGoogleSignIn() {
    if (!supabaseConfigured) {
      setError("Add your Supabase keys in .env.local to enable authentication.");
      return;
    }

    setLoading(true);
    setError(null);
    setStatus(null);

    try {
      // Check whether Google OAuth is enabled before redirecting to avoid raw JSON error screen
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (url && key) {
        const res = await fetch(`${url}/auth/v1/settings`, {
          headers: { apikey: key },
        });
        if (res.ok) {
          const settings = (await res.json()) as {
            external?: { google?: boolean };
          };
          if (settings.external?.google === false) {
            setError(
              "Google sign-in is not enabled yet in Supabase. Use Email below (Magic link or Sign up), or turn on Google under Supabase Dashboard → Authentication → Sign In / Providers → Google.",
            );
            setLoading(false);
            return;
          }
        }
      }
    } catch {
      // Fall through to normal OAuth call if settings check fails
    }

    const supabase = createClient();
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl() },
    });
    if (oauthError) {
      setError(oauthError.message);
      setLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabaseConfigured) {
      setError("Add your Supabase keys in .env.local to enable authentication.");
      return;
    }
    setLoading(true);
    setError(null);
    setStatus(null);

    const supabase = createClient();

    if (mode === "magic") {
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: callbackUrl() },
      });
      if (otpError) {
        setError(otpError.message);
      } else {
        setStatus("Check your email inbox for a secure sign-in link.");
      }
      setLoading(false);
      return;
    }

    if (mode === "signup") {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: callbackUrl() },
      });
      if (signUpError) {
        setError(signUpError.message);
        setLoading(false);
        return;
      }
      if (data.session) {
        window.location.href = nextPath;
        return;
      }
      setStatus(
        "Account created! Check your email inbox to confirm your address, then sign in.",
      );
      setLoading(false);
      return;
    }

    const { error: pwError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (pwError) {
      setError(pwError.message);
      setLoading(false);
      return;
    }
    window.location.href = nextPath;
  }

  return (
    <div className="space-y-5">
      {!supabaseConfigured && (
        <div className="rounded-xl border border-warm/30 bg-warm/10 p-3 text-sm text-foreground">
          <strong>Setup needed:</strong> Copy <code>.env.example</code> to{" "}
          <code>.env.local</code> and add your Supabase project URL and anon
          key to activate sign-in.
        </div>
      )}

      <button
        type="button"
        onClick={() => void handleGoogleSignIn()}
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-surface-muted disabled:opacity-60"
      >
        <span>Continue with Google</span>
      </button>

      <div className="relative flex items-center justify-center">
        <div className="w-full border-t border-border" />
        <span className="absolute bg-surface px-3 text-xs text-muted-foreground">
          or use email
        </span>
      </div>

      <div className="grid grid-cols-3 rounded-lg bg-surface-muted p-1 text-xs font-medium">
        <button
          type="button"
          onClick={() => switchMode("magic")}
          className={`rounded-md py-1.5 transition ${
            mode === "magic"
              ? "bg-surface text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Magic link
        </button>
        <button
          type="button"
          onClick={() => switchMode("signup")}
          className={`rounded-md py-1.5 transition ${
            mode === "signup"
              ? "bg-surface text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Sign up
        </button>
        <button
          type="button"
          onClick={() => switchMode("signin")}
          className={`rounded-md py-1.5 transition ${
            mode === "signin"
              ? "bg-surface text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Sign in
        </button>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            Email address
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
          />
        </div>

        {(mode === "signin" || mode === "signup") && (
          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "signup" ? "At least 6 characters" : "••••••••"}
              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
            />
          </div>
        )}

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        {status && (
          <p className="rounded-lg bg-accent-soft px-3 py-2 text-sm text-accent">
            {status}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:opacity-60"
        >
          {mode === "signup" ? (
            <UserPlus className="h-4 w-4" />
          ) : (
            <Mail className="h-4 w-4" />
          )}
          <span>
            {loading
              ? "Please wait..."
              : mode === "magic"
                ? "Send magic link"
                : mode === "signup"
                  ? "Create account"
                  : "Sign in"}
          </span>
        </button>
      </form>
    </div>
  );
}

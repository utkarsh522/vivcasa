"use client";

import { useActionState } from "react";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import {
  updatePreferencesAction,
  type PreferencesActionState,
} from "@/app/dashboard/settings/actions";

interface PreferencesFormProps {
  initialValues: {
    fullName: string;
    preferredCurrency: string;
    preferredAreaUnit: "sqft" | "sqm";
    countryCode: string;
    whatsappEnabled: boolean;
  };
}

const initialState: PreferencesActionState = { ok: false, message: "" };

export function PreferencesForm({ initialValues }: PreferencesFormProps) {
  const [state, formAction, isPending] = useActionState(
    updatePreferencesAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label
          htmlFor="fullName"
          className="mb-1.5 block text-sm font-medium text-foreground"
        >
          Full name
        </label>
        <input
          id="fullName"
          name="fullName"
          type="text"
          required
          defaultValue={initialValues.fullName}
          className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="preferredCurrency"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            Display currency
          </label>
          <select
            id="preferredCurrency"
            name="preferredCurrency"
            defaultValue={initialValues.preferredCurrency}
            className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
          >
            {SUPPORTED_CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="preferredAreaUnit"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            Area unit
          </label>
          <select
            id="preferredAreaUnit"
            name="preferredAreaUnit"
            defaultValue={initialValues.preferredAreaUnit}
            className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
          >
            <option value="sqft">Square feet (sq ft)</option>
            <option value="sqm">Square meters (m²)</option>
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="countryCode"
          className="mb-1.5 block text-sm font-medium text-foreground"
        >
          Default country (2-letter ISO code)
        </label>
        <input
          id="countryCode"
          name="countryCode"
          type="text"
          maxLength={2}
          placeholder="IN, US, GB, AE..."
          defaultValue={initialValues.countryCode}
          className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm uppercase outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
        />
      </div>

      <label className="flex items-center gap-3 rounded-xl border border-border bg-surface-muted/50 px-4 py-3 text-sm">
        <input
          type="checkbox"
          name="whatsappEnabled"
          defaultChecked={initialValues.whatsappEnabled}
          className="h-4 w-4 rounded border-border accent-accent"
        />
        <span>
          Allow buyers/renters to contact me on WhatsApp after phone reveal
        </span>
      </label>

      {state.message && (
        <p
          className={`rounded-lg px-3 py-2 text-sm ${
            state.ok
              ? "bg-accent-soft text-accent"
              : "bg-red-50 text-red-700"
          }`}
        >
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:opacity-60"
      >
        {isPending ? "Saving..." : "Save preferences"}
      </button>
    </form>
  );
}

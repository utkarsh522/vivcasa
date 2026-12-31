"use client";

import { useState } from "react";
import { Loader2, PhoneCall, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { syncVerifiedPhoneAction } from "@/app/dashboard/settings/actions";

interface PhoneVerifyCardProps {
  initialPhone: string;
  isVerified: boolean;
}

export function PhoneVerifyCard({
  initialPhone,
  isVerified,
}: PhoneVerifyCardProps) {
  const [phone, setPhone] = useState(initialPhone);
  const [code, setCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [verified, setVerified] = useState(isVerified);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSendOtp() {
    const trimmed = phone.trim();
    if (!/^\+[1-9]\d{7,14}$/.test(trimmed)) {
      setError("Enter a valid phone number in international format, e.g. +919876543210");
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({
      phone: trimmed,
    });

    setLoading(false);

    if (updateError) {
      setError(
        updateError.message.toLowerCase().includes("provider") ||
          updateError.message.toLowerCase().includes("sms")
          ? "SMS provider isn't enabled yet in Supabase Auth (add Twilio, MessageBird, or Vonage under Authentication → Sign In / Providers → Phone)."
          : updateError.message,
      );
      return;
    }

    setOtpSent(true);
    setMessage(`Verification code sent to ${trimmed}.`);
  }

  async function handleVerifyOtp() {
    const trimmedPhone = phone.trim();
    const trimmedCode = code.trim();
    if (trimmedCode.length < 4) {
      setError("Enter the verification code sent to your phone.");
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    const supabase = createClient();
    const { error: verifyError } = await supabase.auth.verifyOtp({
      phone: trimmedPhone,
      token: trimmedCode,
      type: "phone_change",
    });

    if (verifyError) {
      setLoading(false);
      setError(verifyError.message);
      return;
    }

    const syncRes = await syncVerifiedPhoneAction();
    setLoading(false);

    if (!syncRes.ok) {
      setError(syncRes.message);
      return;
    }

    setVerified(true);
    setOtpSent(false);
    setCode("");
    setMessage("Phone number verified! You can now publish listings.");
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <PhoneCall className="h-4 w-4 text-accent" />
            <span>Phone verification</span>
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Required to publish listings or reveal owner contact details.
          </p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${
            verified
              ? "bg-accent-soft text-accent"
              : "bg-surface-muted text-muted-foreground"
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          {verified ? "Verified" : "Not verified"}
        </span>
      </div>

      <div className="mt-5 space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+919876543210"
            className="flex-1 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
          />
          <button
            type="button"
            onClick={() => void handleSendOtp()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:opacity-60"
          >
            {loading && !otpSent && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{otpSent ? "Resend code" : "Send OTP"}</span>
          </button>
        </div>

        {otpSent && (
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              inputMode="numeric"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter 6-digit code"
              className="flex-1 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
            />
            <button
              type="button"
              onClick={() => void handleVerifyOtp()}
              disabled={loading}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-accent bg-accent-soft px-4 py-2.5 text-sm font-semibold text-accent transition hover:bg-accent hover:text-white disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Verify code</span>
            </button>
          </div>
        )}

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        {message && (
          <p className="rounded-lg bg-accent-soft px-3 py-2 text-sm text-accent">
            {message}
          </p>
        )}
      </div>
    </section>
  );
}

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}

export interface EmailProvider {
  send(payload: EmailPayload): Promise<{ id?: string; skipped?: boolean }>;
}

class ResendEmailProvider implements EmailProvider {
  async send(payload: EmailPayload): Promise<{ id?: string; skipped?: boolean }> {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM ?? "ViVCASA <noreply@example.com>";

    if (!apiKey) {
      console.info("[email] RESEND_API_KEY not configured; skipping email:", {
        to: payload.to,
        subject: payload.subject,
      });
      return { skipped: true };
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
        reply_to: payload.replyTo,
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Resend API error (${res.status}): ${errorText}`);
    }

    const data = (await res.json()) as { id?: string };
    return { id: data.id };
  }
}

export function getEmailProvider(): EmailProvider {
  return new ResendEmailProvider();
}

type EmailPayload = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY || process.env.EMAIL_WEBHOOK_URL);
}

export async function sendEmail(payload: EmailPayload): Promise<{ delivered: boolean; mode: string }> {
  const from = process.env.EMAIL_FROM || "ApplyPilot <no-reply@applypilot.app>";

  if (process.env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [payload.to], subject: payload.subject, text: payload.text, html: payload.html }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error("Email delivery failed");
    return { delivered: true, mode: "resend" };
  }

  if (process.env.EMAIL_WEBHOOK_URL) {
    const res = await fetch(process.env.EMAIL_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ from, ...payload }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error("Webhook email delivery failed");
    return { delivered: true, mode: "webhook" };
  }

  if (process.env.NODE_ENV !== "production") {
    console.info(`[email:dev] to=${payload.to} subject="${payload.subject}"`);
  }
  return { delivered: false, mode: "dev" };
}

export async function sendVerificationEmail(to: string, verifyUrl: string) {
  return sendEmail({
    to,
    subject: "Verify your ApplyPilot email",
    text: `Confirm your ApplyPilot account by opening this link (valid for 24 hours):\n\n${verifyUrl}\n\nIf you did not request this, you can ignore this email.`,
  });
}

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  return sendEmail({
    to,
    subject: "Reset your ApplyPilot password",
    text: `Reset your ApplyPilot password using this link (valid for 1 hour):\n\n${resetUrl}\n\nIf you did not ask to reset your password, ignore this email.`,
  });
}

export async function sendFollowUpReminderEmail(
  to: string,
  company: string,
  title: string,
  date: string,
  applicationId?: string,
) {
  const origin = (process.env.NEXTAUTH_URL || "https://applypilot.app").replace(/\/$/, "");
  const outreachLink = applicationId
    ? `\n\nOpen application & draft a follow-up note: ${origin}/workspace/application/${encodeURIComponent(applicationId)}?tab=outreach&followup=1`
    : `\n\nOpen your ApplyPilot workspace: ${origin}/workspace`;
  return sendEmail({
    to,
    subject: `Follow-up reminder: ${title} at ${company}`,
    text: `Your scheduled follow-up date (${date}) has arrived for ${title} at ${company}.${outreachLink}`,
  });
}

export async function sendSupportReceiptEmail(to: string, ticketId: string, subject: string) {
  return sendEmail({
    to,
    subject: `We received your ApplyPilot message (#${ticketId.slice(-6)})`,
    text: `Thanks for reaching out about "${subject}". Our team reviews every support message and replies within 12 hours.`,
  });
}

export async function sendJobDigestEmail(
  to: string,
  searchLabel: string,
  jobs: { title: string; company: string; location: string; url: string }[],
  unsubscribeUrl: string,
) {
  const lines = jobs
    .slice(0, 10)
    .map((j, idx) => `${idx + 1}. ${j.title} — ${j.company} (${j.location || "Open location"})\n   Apply: ${j.url}`)
    .join("\n\n");

  return sendEmail({
    to,
    subject: `${jobs.length} matching role${jobs.length === 1 ? "" : "s"} for "${searchLabel}"`,
    text: `New jobs matching your saved ApplyPilot search (${searchLabel}):\n\n${lines}\n\nManage alerts: ${(process.env.NEXTAUTH_URL || "https://applypilot.app").replace(/\/$/, "")}/jobs\nUnsubscribe: ${unsubscribeUrl}`,
  });
}

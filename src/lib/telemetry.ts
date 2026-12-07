import { db } from "./db";

export const FUNNEL_EVENTS = {
  SIGNUP: "signup_created",
  RESUME_UPLOADED: "resume_uploaded",
  JOB_SAVED: "job_saved",
  TAILORING_STARTED: "tailoring_started",
  EDITS_ACCEPTED: "edits_accepted",
  EXPORT_DOWNLOADED: "export_downloaded",
  EXTENSION_CONNECTED: "extension_connected",
  EXTENSION_FILL: "extension_fill",
  MARKED_APPLIED: "marked_applied",
  UPGRADE_CLICKED: "upgrade_clicked",
  ACTIVATION_COMPLETED: "activation_completed",
} as const;

export async function trackEvent(
  distinctId: string,
  event: string,
  properties: Record<string, string | number | boolean> = {},
) {
  const posthogKey = process.env.POSTHOG_API_KEY;
  if (!posthogKey) return;
  const host = (process.env.POSTHOG_HOST || "https://app.posthog.com").replace(/\/$/, "");
  try {
    await fetch(`${host}/capture/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ api_key: posthogKey, event, distinct_id: distinctId, properties }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Telemetry must never block user requests.
  }
}

export async function trackActivationIfEligible(
  userId: string,
  milestone: "tailored_export" | "saved_application",
) {
  if (!process.env.POSTHOG_API_KEY) return;
  try {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { createdAt: true },
    });
    if (!user) return;
    const withinSevenDays = Date.now() - user.createdAt.getTime() <= 7 * 24 * 60 * 60 * 1000;
    if (withinSevenDays) {
      await trackEvent(userId, FUNNEL_EVENTS.ACTIVATION_COMPLETED, { milestone });
    }
  } catch {
    // Ignore analytics lookup failures.
  }
}

export async function reportWarning(message: string, context: Record<string, unknown> = {}) {
  console.warn(`[applypilot] ${message}`, context);
  const webhook = process.env.ALERT_WEBHOOK_URL;
  if (!webhook) return;
  try {
    await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, context, at: new Date().toISOString() }),
      signal: AbortSignal.timeout(4000),
    });
  } catch {
    // Ignore alert webhook failures.
  }
}

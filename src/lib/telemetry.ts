export async function trackEvent(
  distinctId: string,
  event: string,
  properties: Record<string, string | number | boolean> = {}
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

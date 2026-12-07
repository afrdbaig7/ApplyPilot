import { z } from "zod";
import { authenticateExtensionRequest } from "@/lib/auth";
import { FUNNEL_EVENTS, trackEvent } from "@/lib/telemetry";
import { checkAndRecordUsage } from "@/lib/usage";

const telemetrySchema = z.object({
  hostname: z.string().trim().min(1).max(160),
  filledCount: z.number().int().min(0).max(200),
  unansweredCount: z.number().int().min(0).max(200).default(0),
});

export async function POST(request: Request) {
  const userId = await authenticateExtensionRequest(request);
  if (!userId) return Response.json({ ok: false }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  const parsed = telemetrySchema.safeParse(body);
  if (!parsed.success) return Response.json({ ok: false }, { status: 400 });

  await checkAndRecordUsage(userId, "extension_fill", {
    units: parsed.data.filledCount,
    meta: {
      hostname: parsed.data.hostname,
      filledCount: parsed.data.filledCount,
      unansweredCount: parsed.data.unansweredCount,
    },
  });

  await trackEvent(userId, FUNNEL_EVENTS.EXTENSION_FILL, {
    filledCount: parsed.data.filledCount,
    unansweredCount: parsed.data.unansweredCount,
  });

  return Response.json({ ok: true });
}

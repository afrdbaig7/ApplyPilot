import { z } from "zod";
import { authenticateExtensionRequest } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDayInZone } from "@/lib/job-tools";
import { FUNNEL_EVENTS, trackActivationIfEligible, trackEvent } from "@/lib/telemetry";

const captureSchema = z.object({
  title: z.string().trim().min(1).max(160),
  company: z.string().trim().min(1).max(160),
  url: z
    .string()
    .url()
    .max(2048)
    .refine((value) => {
      const protocol = new URL(value).protocol;
      return protocol === "https:" || protocol === "http:";
    }, "Use a valid HTTP or HTTPS posting URL."),
  description: z.string().trim().max(30000).default(""),
  status: z.enum(["Saved", "Applied"]).optional(),
});

export async function POST(request: Request) {
  const userId = await authenticateExtensionRequest(request);
  if (!userId) {
    return Response.json({ error: "Sign in to save jobs to your tracker." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = captureSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Enter a job title, company, and valid posting URL." }, { status: 400 });
  }

  const normalized = new URL(parsed.data.url);
  normalized.hash = "";
  const url = normalized.href;
  const user = await db.user.findUnique({ where: { id: userId }, select: { timezone: true } });
  const day = formatDayInZone(new Date(), user?.timezone || "UTC");

  const targetStatus = parsed.data.status ?? "Saved";
  const saved = await db.$transaction(async (tx) => {
    const application = await tx.application.upsert({
      where: { userId_url: { userId, url } },
      create: {
        userId,
        title: parsed.data.title,
        company: parsed.data.company,
        url,
        description: parsed.data.description,
        status: targetStatus,
      },
      update: {
        ...(parsed.data.description ? { description: parsed.data.description } : {}),
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
      },
      select: { id: true, title: true, company: true, status: true },
    });
    if (parsed.data.status === "Applied") {
      await tx.stageEvent.create({
        data: { applicationId: application.id, stage: "Applied" },
      });
    }
    await tx.activity.upsert({
      where: { userId_day: { userId, day } },
      create: { userId, day },
      update: {},
    });
    return application;
  });

  await trackEvent(
    userId,
    parsed.data.status === "Applied" ? FUNNEL_EVENTS.MARKED_APPLIED : FUNNEL_EVENTS.JOB_SAVED,
    { source: "extension" },
  );
  await trackActivationIfEligible(userId, "saved_application");

  return Response.json({
    ok: true,
    application: saved,
    workspaceUrl: `/workspace/application/${saved.id}`,
  });
}

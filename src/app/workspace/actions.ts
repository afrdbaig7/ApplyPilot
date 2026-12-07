"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { templates } from "@/lib/document-style";
import { formatDayInZone, statuses } from "@/lib/job-tools";
import { parseStructuredResume } from "@/lib/resume-model";
import { checkAndRecordUsage } from "@/lib/usage";
import { maybeRewardReferral } from "@/lib/referrals";
import { FUNNEL_EVENTS, trackActivationIfEligible, trackEvent } from "@/lib/telemetry";

const titleSchema = z.string().trim().min(1).max(160);
const bodySchema = z.string().trim().min(1).max(50000);
const jobSchema = z.object({
  title: titleSchema,
  company: titleSchema,
  description: z.string().trim().max(30000).default(""),
  url: z
    .string()
    .url()
    .max(2048)
    .refine((s) => new URL(s).protocol === "https:", "Use an HTTPS job link."),
});

async function recordUserActivity(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { timezone: true } });
  const day = formatDayInZone(new Date(), user?.timezone || "UTC");
  return db.activity.upsert({ where: { userId_day: { userId, day } }, create: { userId, day }, update: {} });
}

export async function saveResume(form: FormData) {
  const userId = await requireOwner();
  const values = z
    .object({ title: titleSchema, body: bodySchema, template: z.enum(templates).default("Classic") })
    .safeParse(Object.fromEntries(form));
  if (!values.success) return "Enter a title and resume text (up to 50,000 characters).";

  const tailoredForId = String(form.get("id") ?? "") || null;
  if (tailoredForId) {
    const quota = await checkAndRecordUsage(userId, "tailor");
    if (!quota.allowed) return quota.reason || "Tailoring limit reached.";
  }

  const sourceVersionId = String(form.get("sourceVersionId") ?? "") || null;
  if (sourceVersionId) {
    const exists = await db.resume.findFirst({ where: { id: sourceVersionId, userId }, select: { id: true } });
    if (!exists) return "Selected source resume version is unavailable.";
  }

  const user = await db.user.findUnique({ where: { id: userId }, select: { timezone: true } });
  const day = formatDayInZone(new Date(), user?.timezone || "UTC");
  const structured = parseStructuredResume(values.data.body);

  await db.$transaction(async (tx) => {
    const version = await tx.resume.create({
      data: {
        userId,
        sourceVersionId,
        tailoredForId,
        structured,
        ...values.data,
      },
    });
    if (tailoredForId) {
      await tx.application.updateMany({
        where: { id: tailoredForId, userId },
        data: { resumeId: version.id },
      });
    }
    await tx.activity.upsert({ where: { userId_day: { userId, day } }, create: { userId, day }, update: {} });
  });

  await maybeRewardReferral(userId).catch(() => {});
  await trackEvent(userId, tailoredForId ? FUNNEL_EVENTS.EDITS_ACCEPTED : FUNNEL_EVENTS.RESUME_UPLOADED, {
    tailored: Boolean(tailoredForId),
  });
  revalidatePath("/workspace", "layout");
  revalidatePath("/workspace");
  return "Resume version saved.";
}

export async function renameResume(form: FormData) {
  const userId = await requireOwner();
  const parsed = z
    .object({ id: z.string().min(1).max(64), title: titleSchema })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return "Enter a valid resume title.";
  const updated = await db.resume.updateMany({
    where: { id: parsed.data.id, userId },
    data: { title: parsed.data.title },
  });
  revalidatePath("/workspace", "layout");
  return updated.count ? "Resume renamed." : "Resume version unavailable.";
}

export async function deleteResume(form: FormData) {
  const userId = await requireOwner();
  const id = String(form.get("id") ?? "");
  if (!id) return "Resume version unavailable.";
  const deleted = await db.resume.deleteMany({ where: { id, userId } });
  revalidatePath("/workspace", "layout");
  return deleted.count ? "Resume version deleted." : "Resume version unavailable.";
}

export async function saveJob(form: FormData) {
  const userId = await requireOwner();
  const values = jobSchema.safeParse(Object.fromEntries(form));
  if (!values.success) return "Enter the employer, role and a valid HTTPS posting link.";
  const url = new URL(values.data.url);
  url.hash = "";
  const data = { ...values.data, url: url.href };

  const duplicate = await db.application.findFirst({
    where: {
      userId,
      company: { equals: data.company, mode: "insensitive" },
      title: { equals: data.title, mode: "insensitive" },
      url: { not: data.url },
    },
    select: { id: true },
  });

  await db.application.upsert({
    where: { userId_url: { userId, url: data.url } },
    create: { ...data, userId },
    update: {},
  });
  await recordUserActivity(userId);
  await trackEvent(userId, FUNNEL_EVENTS.JOB_SAVED, { source: "tracker" });
  await trackActivationIfEligible(userId, "saved_application");
  revalidatePath("/workspace");
  return duplicate
    ? "Posting saved (note: you already track another role with this company and title)."
    : "Posting saved to your tracker.";
}

export async function updateJob(form: FormData) {
  const userId = await requireOwner();
  const parsed = z
    .object({
      id: z.string().max(64),
      status: z.enum(statuses),
      resumeId: z.string().max(64).default(""),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return "Choose a valid application and stage.";
  const { id, status, resumeId } = parsed.data;

  const result = await db.$transaction(async (tx) => {
    if (resumeId && !(await tx.resume.findFirst({ where: { id: resumeId, userId } }))) return false;
    const updated = await tx.application.updateMany({
      where: { id, userId },
      data: { status, resumeId: resumeId || null },
    });
    return updated.count > 0;
  });

  if (result) await recordUserActivity(userId);
  revalidatePath("/workspace");
  return result ? "Tracker updated." : "This entry is unavailable.";
}

export async function editJobDetails(form: FormData) {
  const userId = await requireOwner();
  const parsed = z
    .object({
      id: z.string().min(1).max(64),
      title: titleSchema,
      company: titleSchema,
      notes: z.string().max(5000).default(""),
      contactName: z.string().max(120).default(""),
      contactEmail: z.string().max(254).default(""),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return "Check the role title, employer, and notes.";

  const updated = await db.application.updateMany({
    where: { id: parsed.data.id, userId },
    data: {
      title: parsed.data.title,
      company: parsed.data.company,
      notes: parsed.data.notes,
      contactName: parsed.data.contactName || null,
      contactEmail: parsed.data.contactEmail || null,
    },
  });
  revalidatePath("/workspace", "layout");
  return updated.count ? "Application details updated." : "Application unavailable.";
}

export async function archiveJob(form: FormData) {
  const userId = await requireOwner();
  const id = String(form.get("id") ?? "");
  const archived = form.get("archived") === "true";
  const updated = await db.application.updateMany({ where: { id, userId }, data: { archived } });
  revalidatePath("/workspace");
  return updated.count ? (archived ? "Application archived." : "Application restored.") : "Unavailable.";
}

export async function deleteJob(form: FormData) {
  const userId = await requireOwner();
  const id = String(form.get("id") ?? "");
  const deleted = await db.application.deleteMany({ where: { id, userId } });
  revalidatePath("/workspace");
  return deleted.count ? "Application deleted." : "Application unavailable.";
}

export async function importJobsCsv(form: FormData) {
  const userId = await requireOwner();
  const raw = String(form.get("csv") ?? "").trim();
  if (!raw) return "Paste CSV rows (title,company,url,status).";
  const rows = raw.split(/\r?\n/).slice(0, 100);
  let imported = 0;

  for (const row of rows) {
    const cols = row.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    if (cols.length < 3 || cols[0].toLowerCase() === "title") continue;
    const [title, company, urlRaw, statusRaw] = cols;
    const valid = jobSchema.safeParse({ title, company, url: urlRaw, description: "" });
    if (!valid.success) continue;
    const status = (statuses as readonly string[]).includes(statusRaw)
      ? (statusRaw as (typeof statuses)[number])
      : "Saved";
    await db.application.upsert({
      where: { userId_url: { userId, url: valid.data.url } },
      create: { ...valid.data, userId, status },
      update: {},
    });
    imported++;
  }

  if (imported) await recordUserActivity(userId);
  revalidatePath("/workspace");
  return imported ? `Imported ${imported} application(s).` : "No valid rows found (expected: title,company,https-url).";
}

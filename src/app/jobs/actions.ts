"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { maybeRewardReferral } from "@/lib/referrals";
import { FUNNEL_EVENTS, trackActivationIfEligible, trackEvent } from "@/lib/telemetry";

const saveJobSchema = z.object({
  title: z.string().trim().min(1).max(200),
  company: z.string().trim().min(1).max(160),
  url: z.string().trim().url().max(1000),
  description: z.string().max(12000).optional(),
  salaryMin: z.number().int().nullable().optional(),
  salaryMax: z.number().int().nullable().optional(),
  currency: z.string().max(16).nullable().optional(),
});

export async function saveJobToTracker(raw: {
  title: string;
  company: string;
  url: string;
  description?: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  currency?: string | null;
}) {
  const userId = await requireOwner();
  const parsed = saveJobSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid job posting details." };
  }

  const existing = await db.application.findUnique({
    where: { userId_url: { userId, url: parsed.data.url } },
    select: { id: true, archived: true },
  });

  if (existing) {
    if (existing.archived) {
      await db.application.update({
        where: { id: existing.id },
        data: { archived: false },
      });
    }
    revalidatePath("/workspace");
    revalidatePath("/jobs");
    return { ok: true as const, alreadySaved: true, applicationId: existing.id };
  }

  const created = await db.application.create({
    data: {
      userId,
      title: parsed.data.title,
      company: parsed.data.company,
      url: parsed.data.url,
      description: parsed.data.description ?? "",
      salaryMin: parsed.data.salaryMin ?? null,
      salaryMax: parsed.data.salaryMax ?? null,
      currency: parsed.data.currency ?? null,
      status: "Saved",
      listingState: "Active",
    },
    select: { id: true },
  });

  await db.stageEvent.create({
    data: { applicationId: created.id, stage: "Saved" },
  });

  await maybeRewardReferral(userId).catch(() => {});
  await trackEvent(userId, FUNNEL_EVENTS.JOB_SAVED, { source: "job_feed" });
  await trackActivationIfEligible(userId, "saved_application");
  revalidatePath("/workspace");
  revalidatePath("/jobs");
  return { ok: true as const, alreadySaved: false, applicationId: created.id };
}

const savedSearchSchema = z.object({
  query: z.string().trim().max(120).default(""),
  country: z.string().trim().max(80).default(""),
  remote: z.boolean().default(false),
  fresher: z.boolean().default(false),
});

export async function createSavedSearch(raw: {
  query?: string;
  country?: string;
  remote?: boolean;
  fresher?: boolean;
}) {
  const userId = await requireOwner();
  const parsed = savedSearchSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid search parameters." };
  }

  const count = await db.savedSearch.count({ where: { userId } });
  if (count >= 10) {
    return { ok: false as const, error: "Maximum of 10 saved job alerts reached." };
  }

  const unsubToken = randomBytes(24).toString("hex");
  const created = await db.savedSearch.create({
    data: {
      userId,
      query: parsed.data.query,
      country: parsed.data.country === "all" ? "" : parsed.data.country,
      remote: parsed.data.remote,
      fresher: parsed.data.fresher,
      frequency: "weekly",
      unsubToken,
    },
    select: {
      id: true,
      query: true,
      country: true,
      remote: true,
      fresher: true,
      frequency: true,
    },
  });

  revalidatePath("/jobs");
  return { ok: true as const, savedSearch: created };
}

export async function deleteSavedSearch(id: string) {
  const userId = await requireOwner();
  await db.savedSearch.deleteMany({ where: { id, userId } });
  revalidatePath("/jobs");
  return { ok: true as const };
}

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writingSuggestions } from "@/lib/application-kit";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { callConfiguredModel, isModelConfigured } from "@/lib/model-client";
import { TAILOR_EDITS_SYSTEM_PROMPT, tailorEditsResponseSchema } from "@/lib/prompts/tailor.v1";
import { mapRequirementsToEvidence, type EvidenceCoverageReport } from "@/lib/tailor-evidence";
import { verifyTailoredEdit, type GuardedTailorEdit } from "@/lib/tailor-guard";
import { extractRequirementsStructured } from "@/lib/tailor-requirements";
import { FUNNEL_EVENTS, trackEvent } from "@/lib/telemetry";
import { checkAndRecordUsage, reconcileModelUsage } from "@/lib/usage";

const suggestSchema = z.object({
  applicationId: z.string().min(1),
  resumeBody: z.string().trim().min(10).max(50000),
  grantConsent: z.boolean().optional(),
});

function extractJsonPayload(raw: string): unknown {
  const fenced = raw.trim().match(/```(?:json)?\s*([\s\S]*?)```/i);
  return JSON.parse(fenced ? fenced[1].trim() : raw.trim());
}

export async function grantModelConsent() {
  const userId = await requireOwner();
  const now = new Date();
  await db.user.update({
    where: { id: userId },
    data: { modelConsentAt: now },
  });
  revalidatePath("/workspace");
  return now.toISOString();
}

export async function suggestTailoring(raw: {
  applicationId: string;
  resumeBody: string;
  grantConsent?: boolean;
}): Promise<{
  ok: true;
  mode: "model" | "basic_match";
  consentAt: string | null;
  coverage: EvidenceCoverageReport;
  edits: GuardedTailorEdit[];
} | {
  ok: false;
  error: string;
}> {
  const userId = await requireOwner();
  const parsed = suggestSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Provide a saved application and resume text (minimum 10 characters)." };
  }

  const [user, job, achievements] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { modelConsentAt: true } }),
    db.application.findFirst({ where: { id: parsed.data.applicationId, userId } }),
    db.achievement.findMany({ where: { userId }, select: { statement: true } }),
  ]);

  if (!job) return { ok: false, error: "Application not found." };

  let consentAt = user?.modelConsentAt ?? null;
  if (!consentAt && parsed.data.grantConsent) {
    consentAt = new Date();
    await db.user.update({ where: { id: userId }, data: { modelConsentAt: consentAt } });
  }

  const tailorQuota = await checkAndRecordUsage(userId, "tailor", {
    units: 1,
    meta: { applicationId: job.id },
  });
  if (!tailorQuota.allowed) {
    return { ok: false, error: tailorQuota.reason };
  }

  await trackEvent(userId, FUNNEL_EVENTS.TAILORING_STARTED, { applicationId: job.id });

  const achievementList = achievements.map((a) => a.statement);
  const useModel = Boolean(consentAt) && isModelConfigured();
  const reqOut = await extractRequirementsStructured(job.description, {
    userId,
    allowModel: useModel,
  });
  const coverage = mapRequirementsToEvidence(reqOut.requirements, parsed.data.resumeBody, achievementList);

  const lines = parsed.data.resumeBody.split("\n");
  let proposedRaw: z.infer<typeof tailorEditsResponseSchema>["edits"] = [];
  let mode: "model" | "basic_match" = "basic_match";

  if (useModel) {
    const modelQuota = await checkAndRecordUsage(userId, "model_draft", {
      units: 1,
      meta: { task: "tailor_edits", applicationId: job.id },
    });
    if (modelQuota.allowed) {
      try {
        const res = await callConfiguredModel({
          system: TAILOR_EDITS_SYSTEM_PROMPT,
          user: JSON.stringify({
            jobTitle: job.title,
            company: job.company,
            requirements: reqOut.requirements,
            resume: parsed.data.resumeBody,
            verifiedAchievements: achievementList,
          }),
          maxTokens: 1200,
          jsonMode: true,
        });
        const validated = tailorEditsResponseSchema.safeParse(extractJsonPayload(res.content));
        if (validated.success) {
          await reconcileModelUsage(modelQuota.eventId, res.usage, {
            model: res.model,
            source: "tailor_edits",
          });
          proposedRaw = validated.data.edits;
          mode = "model";
        } else {
          await reconcileModelUsage(modelQuota.eventId, res.usage, {
            failed: true,
            model: res.model,
            source: "tailor_edits",
          });
        }
      } catch {
        await reconcileModelUsage(modelQuota.eventId, null, {
          failed: true,
          source: "tailor_edits",
        });
      }
    }
  }

  if (proposedRaw.length === 0) {
    // Fallback deterministic phrasing improvements from writingSuggestions (never modifies facts).
    const deterministic = writingSuggestions(parsed.data.resumeBody).map((s) => ({
      section: "experience" as const,
      before: s.before,
      after: s.after,
      requirementIds: [] as string[],
      reason: "Replace passive opener with stronger action verb (basic local check).",
    }));
    proposedRaw = deterministic;
  } else {
    // Also surface bullet suggestions if any exact line was passive and not already proposed.
    const seenBefore = new Set(proposedRaw.map((e) => e.before.trim()));
    for (const s of writingSuggestions(parsed.data.resumeBody)) {
      if (!seenBefore.has(lines[s.index]?.trim() ?? s.before.trim())) {
        proposedRaw.push({
          section: "experience",
          before: s.before,
          after: s.after,
          requirementIds: [],
          reason: "Clarify active phrasing without changing facts.",
        });
      }
    }
  }

  const guarded = proposedRaw.map((item, idx) =>
    verifyTailoredEdit(item, parsed.data.resumeBody, achievementList, idx),
  );

  return {
    ok: true,
    mode,
    consentAt: consentAt ? consentAt.toISOString() : null,
    coverage,
    edits: guarded,
  };
}

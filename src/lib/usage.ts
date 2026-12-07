import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

const FREE_WEEKLY_TAILOR_LIMIT = Number(process.env.FREE_WEEKLY_TAILOR_LIMIT || 3);
const FREE_DAILY_MODEL_LIMIT = Number(process.env.FREE_DAILY_MODEL_LIMIT || 10);
const PRO_DAILY_MODEL_LIMIT = Number(process.env.PRO_DAILY_MODEL_LIMIT || 200);
const MODEL_DAILY_BUDGET_MICROS = Number(process.env.MODEL_DAILY_BUDGET_MICROS || 2_000_000);
const DEFAULT_INPUT_MICROS_PER_1K = Number(process.env.MODEL_INPUT_MICROS_PER_1K || 150);
const DEFAULT_OUTPUT_MICROS_PER_1K = Number(process.env.MODEL_OUTPUT_MICROS_PER_1K || 600);
const DEFAULT_MODEL_RESERVE_MICROS = Number(process.env.MODEL_RESERVE_MICROS || 1500);

export type UsageKind = "tailor" | "model_draft" | "pdf_parse" | "extension_fill";

export type ProviderTokenUsage = {
  prompt_tokens?: number | null;
  completion_tokens?: number | null;
  total_tokens?: number | null;
};

export function calculateModelCostMicros(
  promptTokens: number,
  completionTokens: number,
  rates?: { inputMicrosPer1k?: number; outputMicrosPer1k?: number },
): number {
  const safePrompt = Number.isFinite(promptTokens) && promptTokens > 0 ? promptTokens : 0;
  const safeCompletion = Number.isFinite(completionTokens) && completionTokens > 0 ? completionTokens : 0;
  if (safePrompt === 0 && safeCompletion === 0) return 0;

  const inputRate = rates?.inputMicrosPer1k ?? DEFAULT_INPUT_MICROS_PER_1K;
  const outputRate = rates?.outputMicrosPer1k ?? DEFAULT_OUTPUT_MICROS_PER_1K;
  const micros = Math.round((safePrompt * inputRate + safeCompletion * outputRate) / 1000);
  return Math.max(1, micros);
}

/**
 * Atomically checks per-user quotas and the global daily model budget inside a transaction,
 * acquiring a Postgres advisory transaction lock so concurrent requests cannot race past limits,
 * then reserves a UsageEvent row and returns its id for post-call token reconciliation.
 */
export async function checkAndRecordUsage(
  userId: string,
  kind: UsageKind,
  opts?: { units?: number; costMicros?: number; meta?: Prisma.InputJsonValue },
): Promise<{ allowed: true; eventId: string } | { allowed: false; reason: string }> {
  if (kind === "model_draft" && process.env.MODEL_DISABLED === "true") {
    return { allowed: false, reason: "Model drafting is temporarily paused by the administrator." };
  }

  const now = new Date();
  const startOfDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const reserveCost =
    opts?.costMicros ?? (kind === "model_draft" ? DEFAULT_MODEL_RESERVE_MICROS : 0);

  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${userId}:${kind}`}))`;
    if (kind === "model_draft") {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('global:model_draft_budget'))`;
    }

    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { plan: true },
    });
    const isPro = user?.plan === "PRO";

    if (kind === "tailor" && !isPro) {
      const count = await tx.usageEvent.count({
        where: { userId, kind: "tailor", createdAt: { gte: sevenDaysAgo } },
      });
      if (count >= FREE_WEEKLY_TAILOR_LIMIT) {
        return {
          allowed: false,
          reason: `Free plan allows ${FREE_WEEKLY_TAILOR_LIMIT} tailored versions per 7 days. Upgrade to Pro for unlimited tailoring.`,
        };
      }
    }

    if (kind === "model_draft") {
      const dailyLimit = isPro ? PRO_DAILY_MODEL_LIMIT : FREE_DAILY_MODEL_LIMIT;
      const userToday = await tx.usageEvent.count({
        where: { userId, kind: "model_draft", createdAt: { gte: startOfDay } },
      });
      if (userToday >= dailyLimit) {
        return {
          allowed: false,
          reason: `Daily AI drafting limit (${dailyLimit}) reached for today.`,
        };
      }

      if (MODEL_DAILY_BUDGET_MICROS > 0) {
        const globalSpend = await tx.usageEvent.aggregate({
          where: { kind: "model_draft", createdAt: { gte: startOfDay } },
          _sum: { costMicros: true },
        });
        const spent = globalSpend._sum.costMicros ?? 0;
        if (spent + reserveCost > MODEL_DAILY_BUDGET_MICROS) {
          return {
            allowed: false,
            reason: "Daily AI budget cap reached. Try again tomorrow.",
          };
        }
      }
    }

    const event = await tx.usageEvent.create({
      data: {
        userId,
        kind,
        units: opts?.units ?? 1,
        costMicros: reserveCost,
        meta: opts?.meta,
      },
      select: { id: true },
    });

    return { allowed: true, eventId: event.id };
  });
}

export async function reconcileModelUsage(
  eventId: string,
  usage?: ProviderTokenUsage | null,
  options?: { failed?: boolean; model?: string; source?: string },
): Promise<void> {
  try {
    if (options?.failed) {
      await db.usageEvent.update({
        where: { id: eventId },
        data: {
          units: 0,
          costMicros: 0,
          meta: {
            source: options.source ?? "model",
            model: options.model ?? null,
            failed: true,
            reconciled: true,
          },
        },
      });
      return;
    }

    const hasPrompt = typeof usage?.prompt_tokens === "number" && Number.isFinite(usage.prompt_tokens);
    const hasCompletion =
      typeof usage?.completion_tokens === "number" && Number.isFinite(usage.completion_tokens);

    if (!hasPrompt && !hasCompletion) {
      await db.usageEvent.update({
        where: { id: eventId },
        data: {
          meta: {
            source: options?.source ?? "model",
            model: options?.model ?? null,
            reconciled: false,
            fallbackEstimate: true,
          },
        },
      });
      return;
    }

    const promptTokens = hasPrompt ? Math.max(0, Math.round(usage!.prompt_tokens!)) : 0;
    const completionTokens = hasCompletion ? Math.max(0, Math.round(usage!.completion_tokens!)) : 0;
    const totalTokens =
      typeof usage?.total_tokens === "number" && Number.isFinite(usage.total_tokens)
        ? Math.max(0, Math.round(usage.total_tokens))
        : promptTokens + completionTokens;
    const costMicros = calculateModelCostMicros(promptTokens, completionTokens);

    await db.usageEvent.update({
      where: { id: eventId },
      data: {
        units: Math.max(1, totalTokens),
        costMicros,
        meta: {
          source: options?.source ?? "model",
          model: options?.model ?? null,
          promptTokens,
          completionTokens,
          totalTokens,
          reconciled: true,
        },
      },
    });
  } catch (err) {
    console.warn("reconcileModelUsage failed:", err instanceof Error ? err.message : String(err));
  }
}

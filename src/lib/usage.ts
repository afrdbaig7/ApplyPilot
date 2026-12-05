import { db } from "./db";
import { reportWarning } from "./telemetry";

export type UsageKind = "model_draft" | "tailor" | "pdf_parse" | "export" | "extension_fill";

const FREE_WEEKLY_TAILOR_LIMIT = 3;
const FREE_DAILY_MODEL_LIMIT = 10;
const PRO_DAILY_MODEL_LIMIT = 200;

export async function checkAndRecordUsage(
  userId: string,
  kind: UsageKind,
  opts: { units?: number; costMicros?: number; meta?: Record<string, string | number | boolean> } = {}
): Promise<{ allowed: boolean; reason?: string }> {
  if (kind === "model_draft" && process.env.MODEL_DISABLED === "true") {
    return { allowed: false, reason: "Model-assisted generation is temporarily disabled." };
  }

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { plan: true, subscription: { select: { plan: true, status: true, currentPeriodEnd: true } } },
  });
  const isPro =
    user?.plan === "PRO" ||
    (user?.subscription?.plan === "PRO" &&
      user.subscription.status === "active" &&
      (!user.subscription.currentPeriodEnd || user.subscription.currentPeriodEnd > new Date()));

  const now = new Date();
  if (kind === "tailor" && !isPro) {
    const weekAgo = new Date(now.getTime() - 7 * 86_400_000);
    const weeklyCount = await db.usageEvent.count({
      where: { userId, kind: "tailor", createdAt: { gte: weekAgo } },
    });
    if (weeklyCount >= FREE_WEEKLY_TAILOR_LIMIT) {
      return {
        allowed: false,
        reason: `Free plan limit reached (${FREE_WEEKLY_TAILOR_LIMIT} resume tailors per week). Upgrade to Pro for unlimited tailoring.`,
      };
    }
  }

  if (kind === "model_draft") {
    const dayStart = new Date(now);
    dayStart.setUTCHours(0, 0, 0, 0);

    const dailyLimit = isPro ? PRO_DAILY_MODEL_LIMIT : FREE_DAILY_MODEL_LIMIT;
    const userToday = await db.usageEvent.count({
      where: { userId, kind: "model_draft", createdAt: { gte: dayStart } },
    });
    if (userToday >= dailyLimit) {
      return {
        allowed: false,
        reason: `Daily generation quota reached (${dailyLimit}/day). Try again tomorrow or edit manually.`,
      };
    }

    const dailyBudgetMicros = Number(process.env.MODEL_DAILY_BUDGET_MICROS || "50000000"); // $50 default cap
    if (Number.isFinite(dailyBudgetMicros) && dailyBudgetMicros > 0) {
      const agg = await db.usageEvent.aggregate({
        where: { kind: "model_draft", createdAt: { gte: dayStart } },
        _sum: { costMicros: true },
      });
      const spent = agg._sum.costMicros ?? 0;
      if (spent >= dailyBudgetMicros) {
        await reportWarning("Global model daily budget cap reached", { spent, dailyBudgetMicros });
        return { allowed: false, reason: "Model budget cap reached for today. Continue editing manually." };
      }
      if (spent >= dailyBudgetMicros * 0.8) {
        await reportWarning("Global model daily budget >=80%", { spent, dailyBudgetMicros });
      }
    }
  }

  await db.usageEvent.create({
    data: {
      userId,
      kind,
      units: opts.units ?? 1,
      costMicros: opts.costMicros ?? 0,
      meta: opts.meta ?? undefined,
    },
  });

  return { allowed: true };
}

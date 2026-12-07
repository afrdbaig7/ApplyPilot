import crypto from "crypto";
import { db } from "@/lib/db";

export const PRO_PRICE_INR = 499;
export const GST_RATE = 0.18;

export function billingProvider(): "razorpay" | "stripe" | "none" {
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_PLAN_ID) {
    return "razorpay";
  }
  if (process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRO_PRICE_ID) {
    return "stripe";
  }
  return "none";
}

export function calculateGstBreakdown() {
  const baseInr = Number((PRO_PRICE_INR / (1 + GST_RATE)).toFixed(2));
  const gstInr = Number((PRO_PRICE_INR - baseInr).toFixed(2));
  return {
    totalInr: PRO_PRICE_INR,
    baseInr,
    gstInr,
    gstRate: GST_RATE,
    currency: "INR" as const,
  };
}

export function verifyRazorpaySignature(
  rawBody: string,
  signature: string | null,
  secret = process.env.RAZORPAY_WEBHOOK_SECRET,
): boolean {
  if (!secret || !signature) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature.trim(), "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyStripeSignature(
  rawBody: string,
  header: string | null,
  secret = process.env.STRIPE_WEBHOOK_SECRET,
  toleranceSec = 300,
  nowSec = Math.floor(Date.now() / 1000),
): boolean {
  if (!secret || !header) return false;

  const parts = header.split(",").map((part) => part.trim());
  let timestamp: number | null = null;
  const signatures: string[] = [];

  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    const key = part.slice(0, eq);
    const value = part.slice(eq + 1);
    if (key === "t") {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) timestamp = parsed;
    } else if (key === "v1" && value) {
      signatures.push(value);
    }
  }

  if (timestamp === null || signatures.length === 0) return false;
  if (toleranceSec > 0 && Math.abs(nowSec - timestamp) > toleranceSec) return false;

  const expected = crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");

  return signatures.some((sig) => {
    const sigBuf = Buffer.from(sig, "utf8");
    return sigBuf.length === expectedBuf.length && crypto.timingSafeEqual(sigBuf, expectedBuf);
  });
}

export async function recordWebhookEventOnce(
  eventId: string,
  provider: "razorpay" | "stripe",
  eventType: string,
): Promise<boolean> {
  try {
    await db.billingEvent.create({
      data: { id: `${provider}:${eventId}`, provider, eventType },
    });
    return true;
  } catch (err) {
    if (typeof err === "object" && err !== null && "code" in err && (err as { code?: string }).code === "P2002") {
      return false;
    }
    throw err;
  }
}

async function resolveUserId(params: { userId?: string; externalId?: string }): Promise<string | null> {
  if (params.userId) return params.userId;
  if (!params.externalId) return null;
  const sub = await db.subscription.findFirst({
    where: { externalId: params.externalId },
    select: { userId: true },
  });
  return sub?.userId ?? null;
}

export async function activateProSubscription(params: {
  userId?: string;
  provider: string;
  externalId?: string;
  periodEnd?: Date;
}) {
  const userId = await resolveUserId(params);
  if (!userId) return false;

  const periodEnd = params.periodEnd ?? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await db.$transaction([
    db.user.update({ where: { id: userId }, data: { plan: "PRO" } }),
    db.subscription.upsert({
      where: { userId },
      create: {
        userId,
        provider: params.provider,
        externalId: params.externalId,
        plan: "PRO",
        status: "active",
        currentPeriodEnd: periodEnd,
      },
      update: {
        provider: params.provider,
        ...(params.externalId ? { externalId: params.externalId } : {}),
        plan: "PRO",
        status: "active",
        currentPeriodEnd: periodEnd,
      },
    }),
  ]);
  return true;
}

export async function downgradeToFree(params: {
  userId?: string;
  externalId?: string;
  status: string;
}) {
  const userId = await resolveUserId(params);
  if (!userId) return false;

  await db.$transaction([
    db.user.update({ where: { id: userId }, data: { plan: "FREE" } }),
    db.subscription.updateMany({
      where: { userId },
      data: {
        plan: "FREE",
        status: params.status,
      },
    }),
  ]);
  return true;
}

export async function expireStaleSubscriptions(now = new Date()): Promise<number> {
  const expired = await db.subscription.findMany({
    where: {
      plan: "PRO",
      currentPeriodEnd: { lte: now },
    },
    select: { userId: true },
  });

  if (expired.length === 0) return 0;
  const userIds = expired.map((row) => row.userId);

  await db.$transaction([
    db.subscription.updateMany({
      where: { userId: { in: userIds } },
      data: { plan: "FREE", status: "expired" },
    }),
    db.user.updateMany({
      where: { id: { in: userIds } },
      data: { plan: "FREE" },
    }),
  ]);

  return userIds.length;
}

export async function cleanupOldBillingEvents(olderThanDays = 90): Promise<number> {
  const cutoff = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000);
  const res = await db.billingEvent.deleteMany({
    where: { createdAt: { lt: cutoff } },
  });
  return res.count;
}

export async function getUserSubscription(userId: string) {
  const [user, sub] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { plan: true } }),
    db.subscription.findUnique({ where: { userId } }),
  ]);

  if (sub && sub.plan === "PRO" && sub.currentPeriodEnd && sub.currentPeriodEnd <= new Date()) {
    await downgradeToFree({ userId, status: "expired" });
    return {
      plan: "FREE" as const,
      status: "expired",
      currentPeriodEnd: sub.currentPeriodEnd,
    };
  }

  return {
    plan: user?.plan ?? "FREE",
    status: sub?.status ?? "free",
    currentPeriodEnd: sub?.currentPeriodEnd ?? null,
  };
}

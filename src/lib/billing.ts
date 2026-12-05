import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "./db";

export const PRO_PRICE_INR = 499;
export const GST_RATE = 0.18;

export function billingProvider() {
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) return "razorpay" as const;
  if (process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID) return "stripe" as const;
  return "none" as const;
}

export function calculateGstBreakdown(totalInr = PRO_PRICE_INR) {
  const baseInr = Math.round((totalInr / (1 + GST_RATE)) * 100) / 100;
  const gstInr = Math.round((totalInr - baseInr) * 100) / 100;
  return { totalInr, baseInr, gstInr, currency: "INR" };
}

export async function getUserSubscription(userId: string) {
  const [user, sub] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { plan: true } }),
    db.subscription.findUnique({ where: { userId } }),
  ]);
  const activePro =
    user?.plan === "PRO" ||
    (sub?.plan === "PRO" && sub.status === "active" && (!sub.currentPeriodEnd || sub.currentPeriodEnd > new Date()));
  return {
    plan: activePro ? ("PRO" as const) : ("FREE" as const),
    status: sub?.status ?? "active",
    provider: sub?.provider ?? null,
    currentPeriodEnd: sub?.currentPeriodEnd ?? null,
  };
}

export function verifyRazorpaySignature(rawBody: string, signature: string, secret: string) {
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function activateProSubscription(userId: string, provider: string, externalId?: string) {
  const periodEnd = new Date(Date.now() + 30 * 86_400_000);
  await db.$transaction([
    db.user.update({ where: { id: userId }, data: { plan: "PRO" } }),
    db.subscription.upsert({
      where: { userId },
      create: { userId, provider, externalId, plan: "PRO", status: "active", currentPeriodEnd: periodEnd },
      update: { provider, externalId, plan: "PRO", status: "active", currentPeriodEnd: periodEnd },
    }),
  ]);
}

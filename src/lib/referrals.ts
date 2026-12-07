import { randomBytes } from "node:crypto";
import { activateProSubscription } from "./billing";
import { db } from "./db";

export const REFERRAL_REWARD_DAYS = 14;
export const MONTHLY_REFERRAL_CAP = 5;

const THROWAWAY_DOMAINS = new Set([
  "mailinator.com",
  "tempmail.com",
  "guerrillamail.com",
  "guerrillamailblock.com",
  "10minutemail.com",
  "yopmail.com",
  "trashmail.com",
  "dispostable.com",
  "sharklasers.com",
  "getnada.com",
  "maildrop.cc",
  "mintemail.com",
  "throwawaymail.com",
]);

export function isThrowawayEmail(email: string): boolean {
  const domain = email.trim().toLowerCase().split("@").pop() || "";
  return THROWAWAY_DOMAINS.has(domain);
}

export async function ensureReferralCode(userId: string): Promise<string> {
  const existing = await db.user.findUnique({
    where: { id: userId },
    select: { referralCode: true },
  });
  if (existing?.referralCode) return existing.referralCode;

  const code = `ap-${randomBytes(4).toString("hex")}`;
  try {
    await db.user.update({ where: { id: userId }, data: { referralCode: code } });
    return code;
  } catch {
    const fallback = `ap-${randomBytes(5).toString("hex")}`;
    await db.user.update({ where: { id: userId }, data: { referralCode: fallback } });
    return fallback;
  }
}

export async function recordPendingReferral(params: {
  referredUserId: string;
  referredEmail: string;
  code?: string | null;
}): Promise<boolean> {
  const code = params.code?.trim().toLowerCase();
  if (!code) return false;
  if (isThrowawayEmail(params.referredEmail)) return false;

  const referrer = await db.user.findUnique({
    where: { referralCode: code },
    select: { id: true, email: true },
  });
  if (!referrer) return false;
  // Block self-referral
  if (referrer.id === params.referredUserId) return false;
  if (referrer.email.toLowerCase() === params.referredEmail.trim().toLowerCase()) return false;

  const already = await db.referral.findUnique({
    where: { referredUserId: params.referredUserId },
    select: { id: true },
  });
  if (already) return false;

  await db.referral.create({
    data: {
      referrerId: referrer.id,
      referredUserId: params.referredUserId,
      code,
      status: "pending",
    },
  });
  return true;
}

/**
 * Rewards a referrer once the referred user verifies email and completes a real workspace action.
 * Enforces a monthly cap per referrer and grants Pro with an explicit expiration date.
 */
export async function maybeRewardReferral(referredUserId: string): Promise<boolean> {
  const pending = await db.referral.findUnique({
    where: { referredUserId },
    include: {
      referredUser: { select: { email: true, emailVerified: true } },
    },
  });

  if (!pending || pending.status !== "pending") return false;
  if (!pending.referredUser?.emailVerified) return false;
  if (isThrowawayEmail(pending.referredUser.email)) return false;

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const recentRewards = await db.referral.count({
    where: {
      referrerId: pending.referrerId,
      status: "rewarded",
      rewardedAt: { gte: thirtyDaysAgo },
    },
  });
  if (recentRewards >= MONTHLY_REFERRAL_CAP) {
    return false;
  }

  const now = new Date();
  const updated = await db.referral.updateMany({
    where: { id: pending.id, status: "pending" },
    data: { status: "rewarded", rewardedAt: now },
  });
  if (updated.count === 0) return false;

  const existingSub = await db.subscription.findUnique({
    where: { userId: pending.referrerId },
    select: { currentPeriodEnd: true, plan: true },
  });
  const baseTime =
    existingSub?.plan === "PRO" && existingSub.currentPeriodEnd && existingSub.currentPeriodEnd > now
      ? existingSub.currentPeriodEnd.getTime()
      : now.getTime();
  const nextPeriodEnd = new Date(baseTime + REFERRAL_REWARD_DAYS * 24 * 60 * 60 * 1000);

  await activateProSubscription({
    userId: pending.referrerId,
    provider: "referral",
    externalId: pending.id,
    periodEnd: nextPeriodEnd,
  });

  return true;
}

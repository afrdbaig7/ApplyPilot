"use server";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import {
  allowAttempt,
  emailInput,
  extractClientIp,
  hashPassword,
  issueVerificationToken,
  passwordInput,
  verifyTurnstile,
} from "@/lib/accounts";
import { sendVerificationEmail } from "@/lib/email";
import { recordPendingReferral } from "@/lib/referrals";
import { trackEvent } from "@/lib/telemetry";

export async function register(form: FormData) {
  const email = emailInput.safeParse(form.get("email"));
  const password = passwordInput.safeParse(form.get("password"));
  if (!email.success || !password.success) {
    return "Enter a valid email and a password of 12 to 128 characters.";
  }

  const hdrs = await headers();
  const ip = extractClientIp((name) => hdrs.get(name));
  const turnstileOk = await verifyTurnstile(
    typeof form.get("cf-turnstile-response") === "string" ? String(form.get("cf-turnstile-response")) : null,
    ip
  );
  if (!turnstileOk) return "Security check failed. Please retry.";

  const isLoopback = ip === "local" || ip === "127.0.0.1" || ip === "::1";
  const ipLimit = isLoopback ? 500 : 50;
  if (!(await allowAttempt(`signup:${ip}:${email.data}`, 5)) || !(await allowAttempt(`signup:ip:${ip}`, ipLimit))) {
    return "Too many signup attempts. Try again in 15 minutes.";
  }

  const passwordHash = await hashPassword(password.data);
  const existing = await db.user.findUnique({ where: { email: email.data }, select: { id: true, emailVerified: true } });

  if (!existing) {
    const created = await db.user.create({
      data: { email: email.data, passwordHash },
      select: { id: true },
    });
    const refCode = typeof form.get("ref") === "string" ? String(form.get("ref")) : null;
    if (refCode) {
      await recordPendingReferral({
        referredUserId: created.id,
        referredEmail: email.data,
        code: refCode,
      }).catch(() => {});
    }
    const rawToken = await issueVerificationToken(email.data, "EMAIL_VERIFY", 24 * 60);
    const origin = (process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/$/, "");
    await sendVerificationEmail(email.data, `${origin}/verify-email?token=${encodeURIComponent(rawToken)}`).catch(() => {});
    await trackEvent(created.id, "signup_created");
  }

  return null;
}

"use server";
import { headers } from "next/headers";
import { allowAttempt, emailInput, extractClientIp, issueVerificationToken, verifyTurnstile } from "@/lib/accounts";
import { db } from "@/lib/db";
import { sendPasswordResetEmail } from "@/lib/email";

export async function requestPasswordReset(form: FormData) {
  const parsed = emailInput.safeParse(form.get("email"));
  if (!parsed.success) return "Enter a valid email address.";

  const hdrs = await headers();
  const ip = extractClientIp((name) => hdrs.get(name));
  if (!(await verifyTurnstile(String(form.get("cf-turnstile-response") ?? ""), ip))) {
    return "Security check failed. Please retry.";
  }

  if (!(await allowAttempt(`reset:${ip}:${parsed.data}`, 5))) {
    return "Too many reset requests. Try again in 15 minutes.";
  }

  const user = await db.user.findUnique({ where: { email: parsed.data }, select: { id: true } });
  if (user) {
    const token = await issueVerificationToken(parsed.data, "PASSWORD_RESET", 60);
    const origin = (process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/$/, "");
    await sendPasswordResetEmail(parsed.data, `${origin}/reset-password?token=${encodeURIComponent(token)}`).catch(() => {});
  }

  return "If an account exists for that email, a reset link has been sent.";
}

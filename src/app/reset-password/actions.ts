"use server";
import { z } from "zod";
import { consumeVerificationToken, hashPassword, passwordInput } from "@/lib/accounts";
import { db } from "@/lib/db";

export async function completePasswordReset(form: FormData) {
  const token = z.string().min(16).max(200).safeParse(form.get("token"));
  const password = passwordInput.safeParse(form.get("password"));
  if (!token.success || !password.success) {
    return "Enter a valid reset token and a password of 12 to 128 characters.";
  }

  const email = await consumeVerificationToken(token.data, "PASSWORD_RESET");
  if (!email) return "This reset link is invalid or expired. Request a new one.";

  const passwordHash = await hashPassword(password.data);
  await db.user.updateMany({
    where: { email },
    data: { passwordHash, emailVerified: new Date(), tokenVersion: { increment: 1 } },
  });

  return "Password updated. You can now log in with your new password.";
}

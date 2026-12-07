"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hashPassword, hashToken, issueVerificationToken, matchesPassword, passwordInput } from "@/lib/accounts";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/email";

function isValidTimeZone(tz: string) {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export async function updateProfileSettings(form: FormData) {
  const userId = await requireOwner();
  const name = z.string().trim().max(100).safeParse(form.get("name") ?? "");
  const timezone = z.string().trim().min(1).max(64).safeParse(form.get("timezone") ?? "UTC");
  if (!name.success || !timezone.success || !isValidTimeZone(timezone.data)) {
    return "Enter a valid name and IANA timezone (e.g. Asia/Kolkata or UTC).";
  }

  await db.user.update({
    where: { id: userId },
    data: { name: name.data || null, timezone: timezone.data },
  });
  revalidatePath("/workspace", "layout");
  return "Profile settings updated.";
}

export async function resendVerification() {
  const userId = await requireOwner();
  const user = await db.user.findUnique({ where: { id: userId }, select: { email: true, emailVerified: true } });
  if (!user) return "Account unavailable.";
  if (user.emailVerified) return "Your email is already verified.";

  const raw = await issueVerificationToken(user.email, "EMAIL_VERIFY", 24 * 60);
  const origin = (process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/$/, "");
  await sendVerificationEmail(user.email, `${origin}/verify-email?token=${encodeURIComponent(raw)}`).catch(() => {});
  return "Verification link sent to your email.";
}

export async function changeAccountPassword(form: FormData) {
  const userId = await requireOwner();
  const current = String(form.get("currentPassword") ?? "");
  const next = passwordInput.safeParse(form.get("newPassword"));
  if (!next.success) return "New password must be 12 to 128 characters.";

  const user = await db.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  if (!user) return "Account unavailable.";
  if (user.passwordHash && !(await matchesPassword(current, user.passwordHash))) {
    return "Current password is incorrect.";
  }

  const passwordHash = await hashPassword(next.data);
  await db.user.update({
    where: { id: userId },
    data: { passwordHash, tokenVersion: { increment: 1 } },
  });
  revalidatePath("/workspace/account");
  return "Password updated. Other sessions have been signed out.";
}

export async function revokeAllSessions() {
  const userId = await requireOwner();
  await db.user.update({ where: { id: userId }, data: { tokenVersion: { increment: 1 } } });
  revalidatePath("/workspace", "layout");
  return "All sessions revoked. Sign in again to refresh this browser.";
}

export async function createExtensionToken(name: string): Promise<{ token?: string; error?: string }> {
  const userId = await requireOwner();
  const label = z.string().trim().min(1).max(60).safeParse(name);
  if (!label.success) return { error: "Enter a short token name (e.g. Work laptop)." };

  const raw = `ap_${randomBytes(24).toString("hex")}`;
  const expiresAt = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000);
  await db.extensionToken.create({
    data: { userId, name: label.data, tokenHash: hashToken(raw), expiresAt },
  });
  revalidatePath("/workspace/account");
  return { token: raw };
}

export async function revokeExtensionToken(form: FormData) {
  const userId = await requireOwner();
  const id = String(form.get("id") ?? "");
  await db.extensionToken.updateMany({
    where: { id, userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  revalidatePath("/workspace/account");
  return "Extension token revoked.";
}

export async function deleteAccountPermanently(form: FormData) {
  const userId = await requireOwner();
  const confirmation = String(form.get("confirm") ?? "").trim();
  if (confirmation !== "DELETE") return 'Type "DELETE" exactly to confirm account deletion.';

  await db.user.deleteMany({ where: { id: userId } });
  return "DELETED";
}

"use server";
import { db } from "@/lib/db";
import { allowAttempt, emailInput, passwordInput, hashPassword } from "@/lib/accounts";

export async function register(form: FormData) {
  const email = emailInput.safeParse(form.get("email"));
  const password = passwordInput.safeParse(form.get("password"));
  if (!email.success || !password.success) return "Enter a valid email and a password of 12 to 128 characters.";
  if (!await allowAttempt("signup:" + email.data, 5) || !await allowAttempt("signup:global", 200))
    return "Too many signup attempts. Try again in 15 minutes.";
  const passwordHash = await hashPassword(password.data);
  await db.user.createMany({ data: [{ email: email.data, passwordHash }], skipDuplicates: true });
  return null;
}

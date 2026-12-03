import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";
import { db } from "./db";

const derive = promisify(scrypt);
export const emailInput = z.string().trim().email().max(254).toLowerCase();
export const passwordInput = z.string().min(12).max(128);
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = await derive(password, salt, 64) as Buffer;
  return salt + ":" + hash.toString("hex");
}
export async function matchesPassword(password: string, stored?: string | null) {
  const [salt, expected] = stored?.split(":") ?? ["unused-account", "00".repeat(64)];
  const actual = await derive(password, salt, 64) as Buffer;
  return timingSafeEqual(actual, Buffer.from(expected, "hex")) && Boolean(stored);
}
// One atomic counter per key across every application instance.
export async function allowAttempt(identity: string, limit: number) {
  const key = createHash("sha256").update(identity).digest("hex");
  await db.authLimit.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  const row = await db.authLimit.upsert({
    where: { key }, create: { key, attempts: 1, expiresAt: new Date(Date.now() + 900_000) },
    update: { attempts: { increment: 1 } }, select: { attempts: true },
  });
  return row.attempts <= limit;
}

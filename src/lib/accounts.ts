import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { TokenType } from "@prisma/client";
import { z } from "zod";
import { db } from "./db";

const derive = promisify(scrypt);
export const emailInput = z.string().trim().email().max(254).toLowerCase();
export const passwordInput = z.string().min(12).max(128);

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = (await derive(password, salt, 64)) as Buffer;
  return salt + ":" + hash.toString("hex");
}

export async function matchesPassword(password: string, stored?: string | null) {
  const [salt, expected] = stored?.split(":") ?? ["unused-account", "00".repeat(64)];
  const actual = (await derive(password, salt, 64)) as Buffer;
  return timingSafeEqual(actual, Buffer.from(expected, "hex")) && Boolean(stored);
}

export function hashToken(raw: string) {
  return createHash("sha256").update(raw).digest("hex");
}

export function extractClientIp(
  headerLookup: (name: string) => string | null | undefined,
  trustedHeader = process.env.TRUSTED_PROXY_HEADER,
) {
  const pickLast = (raw: string | null | undefined) => {
    if (!raw) return null;
    const candidate = raw
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .pop();
    return candidate ? candidate.slice(0, 64) : null;
  };

  const getHeader = (name: string) => headerLookup(name) ?? headerLookup(name.toLowerCase());

  const customHeader = trustedHeader?.trim();
  if (customHeader) {
    const trusted = pickLast(getHeader(customHeader));
    if (trusted) return trusted;
  }

  for (const platformHeader of ["x-vercel-forwarded-for", "cf-connecting-ip", "fly-client-ip"]) {
    const val = pickLast(getHeader(platformHeader));
    if (val) return val;
  }

  const realIp = getHeader("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);

  const forwarded = pickLast(getHeader("x-forwarded-for"));
  if (forwarded) return forwarded;

  return "local";
}

// One atomic counter per key across every application instance; expired rows are swept by /api/cron/maintenance.
export async function allowAttempt(identity: string, limit: number, windowMs = 900_000) {
  const key = hashToken(identity);
  const now = new Date();
  const existing = await db.authLimit.findUnique({ where: { key }, select: { expiresAt: true } });
  if (existing && existing.expiresAt < now) {
    const updated = await db.authLimit.update({
      where: { key },
      data: { attempts: 1, expiresAt: new Date(Date.now() + windowMs) },
      select: { attempts: true },
    });
    return updated.attempts <= limit;
  }
  const row = await db.authLimit.upsert({
    where: { key },
    create: { key, attempts: 1, expiresAt: new Date(Date.now() + windowMs) },
    update: { attempts: { increment: 1 } },
    select: { attempts: true },
  });
  return row.attempts <= limit;
}

export async function resetAttempts(identity: string) {
  const key = hashToken(identity);
  await db.authLimit.deleteMany({ where: { key } });
}

export async function verifyTurnstile(token: string | null | undefined, ip: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return process.env.NODE_ENV !== "production";
  }
  if (!token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token, remoteip: ip });
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { success?: boolean };
    return Boolean(json.success);
  } catch {
    return false;
  }
}

export async function issueVerificationToken(identifier: string, type: TokenType, ttlMinutes: number) {
  const raw = randomBytes(32).toString("hex");
  const tokenHash = hashToken(raw);
  await db.verificationToken.deleteMany({ where: { identifier, type } });
  await db.verificationToken.create({
    data: {
      identifier,
      tokenHash,
      type,
      expiresAt: new Date(Date.now() + ttlMinutes * 60_000),
    },
  });
  return raw;
}

export async function consumeVerificationToken(raw: string, type: TokenType) {
  const tokenHash = hashToken(raw);
  const row = await db.verificationToken.findUnique({ where: { tokenHash } });
  if (!row || row.type !== type || row.expiresAt < new Date()) {
    if (row) await db.verificationToken.deleteMany({ where: { id: row.id } });
    return null;
  }
  await db.verificationToken.deleteMany({ where: { id: row.id } });
  return row.identifier;
}

export async function cleanupExpiredAuthRecords() {
  const now = new Date();
  const [limits, tokens] = await Promise.all([
    db.authLimit.deleteMany({ where: { expiresAt: { lt: now } } }),
    db.verificationToken.deleteMany({ where: { expiresAt: { lt: now } } }),
  ]);
  return { limitsRemoved: limits.count, tokensRemoved: tokens.count };
}

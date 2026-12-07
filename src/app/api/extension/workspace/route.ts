import { z } from "zod";
import { authenticateExtensionRequest } from "@/lib/auth";
import { db } from "@/lib/db";
import { FUNNEL_EVENTS, trackEvent } from "@/lib/telemetry";

function normalizeQuestion(q: string): string {
  return q
    .trim()
    .toLowerCase()
    .replace(/[_*:? -]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function GET(request: Request) {
  const userId = await authenticateExtensionRequest(request);
  if (!userId) {
    return Response.json({ error: "Sign in to ApplyPilot or set an extension token to sync." }, { status: 401 });
  }

  const now = new Date();
  const startOfDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const [user, resumes, achievements, applications, answerBank, usedToday] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true, plan: true, extensionProfile: true },
    }),
    db.resume.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 25,
      select: { id: true, title: true, template: true, tailoredForId: true, body: true, createdAt: true },
    }),
    db.achievement.findMany({ where: { userId }, select: { statement: true } }),
    db.application.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { id: true, title: true, company: true, url: true, status: true, letter: true, resumeId: true },
    }),
    db.answerBank.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take: 100,
      select: { id: true, question: true, normalizedQ: true, answer: true, tags: true },
    }),
    db.usageEvent.count({
      where: { userId, kind: "model_draft", createdAt: { gte: startOfDay } },
    }),
  ]);

  const dailyLimit =
    user?.plan === "PRO"
      ? Number(process.env.PRO_DAILY_MODEL_LIMIT || 200)
      : Number(process.env.FREE_DAILY_MODEL_LIMIT || 10);

  await trackEvent(userId, FUNNEL_EVENTS.EXTENSION_CONNECTED, { resumes: resumes.length });

  return Response.json(
    {
      user: user ? { name: user.name, email: user.email, plan: user.plan } : null,
      profile: (user?.extensionProfile as Record<string, string> | null) ?? {},
      resumes,
      achievements: achievements.map((a) => a.statement),
      applications,
      answerBank,
      quota: {
        dailyLimit,
        usedToday,
        remaining: Math.max(0, dailyLimit - usedToday),
      },
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

const syncUpdateSchema = z.object({
  profile: z.record(z.string(), z.string().max(500)).optional(),
  answerBankItem: z
    .object({
      question: z.string().trim().min(1).max(600),
      answer: z.string().trim().min(1).max(4000),
      tags: z.array(z.string().trim().max(40)).max(10).optional(),
    })
    .optional(),
});

export async function POST(request: Request) {
  const userId = await authenticateExtensionRequest(request);
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = syncUpdateSchema.safeParse(raw);
  if (!parsed.success) {
    return Response.json({ error: "Invalid profile or answer bank entry." }, { status: 400 });
  }

  if (parsed.data.profile) {
    const existing = await db.user.findUnique({
      where: { id: userId },
      select: { extensionProfile: true },
    });
    const merged = {
      ...((existing?.extensionProfile as Record<string, string> | null) ?? {}),
      ...parsed.data.profile,
    };
    await db.user.update({
      where: { id: userId },
      data: { extensionProfile: merged },
    });
  }

  if (parsed.data.answerBankItem) {
    const normalizedQ = normalizeQuestion(parsed.data.answerBankItem.question);
    if (normalizedQ) {
      await db.answerBank.upsert({
        where: { userId_normalizedQ: { userId, normalizedQ } },
        create: {
          userId,
          question: parsed.data.answerBankItem.question,
          normalizedQ,
          answer: parsed.data.answerBankItem.answer,
          tags: parsed.data.answerBankItem.tags ?? [],
        },
        update: {
          question: parsed.data.answerBankItem.question,
          answer: parsed.data.answerBankItem.answer,
          tags: parsed.data.answerBankItem.tags ?? [],
        },
      });
    }
  }

  return Response.json({ ok: true });
}

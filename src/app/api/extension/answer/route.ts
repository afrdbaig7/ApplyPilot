import { z } from "zod";
import { authenticateExtensionRequest } from "@/lib/auth";
import { db } from "@/lib/db";
import { callConfiguredModel, isModelConfigured } from "@/lib/model-client";
import { verifyGeneratedDraftText } from "@/lib/tailor-guard";
import { checkAndRecordUsage, reconcileModelUsage } from "@/lib/usage";

const requestSchema = z.object({
  question: z.string().trim().min(1).max(1000).optional(),
  questions: z.array(z.string().trim().min(1).max(1000)).max(6).optional(),
  jobTitle: z.string().trim().max(160).default(""),
  company: z.string().trim().max(160).default(""),
  jobDescription: z.string().trim().max(30000).default(""),
  resumeBody: z.string().trim().max(50000).default(""),
});

function normalizeQuestion(q: string): string {
  return q
    .trim()
    .toLowerCase()
    .replace(/[_*:? -]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function POST(request: Request) {
  const userId = await authenticateExtensionRequest(request);
  if (!userId) {
    return Response.json({ error: "Sign in to ApplyPilot to draft answers." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Enter valid question text." }, { status: 400 });
  }

  const questionList = (
    parsed.data.questions?.length
      ? parsed.data.questions
      : parsed.data.question
        ? [parsed.data.question]
        : []
  ).slice(0, 6);

  if (questionList.length === 0) {
    return Response.json({ error: "No questions provided." }, { status: 400 });
  }

  const [achievementsRows, bankRows] = await Promise.all([
    db.achievement.findMany({ where: { userId }, select: { statement: true } }),
    db.answerBank.findMany({ where: { userId }, select: { normalizedQ: true, answer: true } }),
  ]);
  const achievements = achievementsRows.map((a) => a.statement);
  const bankMap = new Map(bankRows.map((b) => [b.normalizedQ, b.answer]));

  const results: {
    question: string;
    answer: string;
    source: "answer_bank" | "model_draft";
    warnings?: string[];
  }[] = [];
  const remainingQuestions: string[] = [];

  for (const q of questionList) {
    const norm = normalizeQuestion(q);
    const saved = bankMap.get(norm);
    if (saved) {
      results.push({ question: q, answer: saved, source: "answer_bank" });
    } else {
      remainingQuestions.push(q);
    }
  }

  if (remainingQuestions.length > 0) {
    if (!isModelConfigured()) {
      // Never inject canned/template fallback text (Group B9).
      if (results.length > 0 && parsed.data.questions) {
        return Response.json({
          answers: results,
          unanswered: remainingQuestions,
          warning: "model_unavailable",
        });
      }
      return Response.json(
        {
          error: "model_unavailable",
          message:
            "No AI model is configured on the server. Add your own model key in extension options or enter an answer manually.",
        },
        { status: 422 },
      );
    }

    const quota = await checkAndRecordUsage(userId, "model_draft", {
      units: remainingQuestions.length,
      meta: { task: "extension_batch_answer", count: remainingQuestions.length },
    });
    if (!quota.allowed) {
      return Response.json({ error: "quota_exceeded", message: quota.reason }, { status: 429 });
    }

    try {
      const modelRes = await callConfiguredModel({
        system:
          'Answer each job application question concisely in first person using only facts from the provided resume and achievements. Never invent dates, metrics, degrees, or employers. Return strict JSON: {"answers":[{"question":"...","answer":"..."}]}.',
        user: JSON.stringify({
          questions: remainingQuestions,
          jobTitle: parsed.data.jobTitle,
          company: parsed.data.company,
          jobDescription: parsed.data.jobDescription.slice(0, 6000),
          resumeBody: parsed.data.resumeBody,
          achievements,
        }),
        maxTokens: 900,
        jsonMode: true,
        timeoutMs: 25000,
      });

      let parsedAnswers: { question?: string; answer?: string }[] = [];
      try {
        const cleaned = modelRes.content.replace(/```(?:json)?\s*([\s\S]*?)```/i, "$1").trim();
        const obj = JSON.parse(cleaned) as { answers?: { question?: string; answer?: string }[] };
        parsedAnswers = Array.isArray(obj.answers) ? obj.answers : [];
      } catch {
        parsedAnswers = remainingQuestions.map((q) => ({ question: q, answer: modelRes.content }));
      }

      await reconcileModelUsage(quota.eventId, modelRes.usage, {
        model: modelRes.model,
        source: "extension_answer_batch",
      });

      for (let i = 0; i < remainingQuestions.length; i++) {
        const q = remainingQuestions[i];
        const candidate = parsedAnswers[i]?.answer?.trim() || "";
        if (!candidate) continue;
        const guard = verifyGeneratedDraftText(candidate, parsed.data.resumeBody, achievements);
        results.push({
          question: q,
          answer: guard.blocked ? "" : candidate,
          source: "model_draft",
          ...(guard.warnings.length > 0 ? { warnings: guard.warnings } : {}),
        });
      }
    } catch {
      await reconcileModelUsage(quota.eventId, null, {
        failed: true,
        source: "extension_answer_batch",
      });
      return Response.json(
        {
          error: "model_unavailable",
          message: "Model request failed. Enter an answer manually or check your BYOK settings.",
        },
        { status: 502 },
      );
    }
  }

  if (!parsed.data.questions && results.length === 1) {
    return Response.json({
      answer: results[0].answer,
      source: results[0].source,
      answers: results,
    });
  }

  return Response.json({ answers: results });
}

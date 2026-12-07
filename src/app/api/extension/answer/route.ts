import { z } from "zod";
import { authenticateExtensionRequest } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirements } from "@/lib/application-kit";
import { detectedSkills } from "@/lib/skill-fit";
import { checkAndRecordUsage, reconcileModelUsage } from "@/lib/usage";

const answerSchema = z.object({
  question: z.string().trim().min(1).max(1000),
  jobTitle: z.string().trim().max(160).default(""),
  company: z.string().trim().max(160).default(""),
  jobDescription: z.string().trim().max(30000).default(""),
  resumeBody: z.string().trim().max(50000).default(""),
});

function buildEvidenceDraft(input: z.infer<typeof answerSchema>, achievements: string[]) {
  const evidence = requirements(input.jobDescription, input.resumeBody)
    .map((item) => item.evidence)
    .filter(Boolean);
  const uniqueEvidence = [...new Set([...evidence, ...achievements])].slice(0, 2);
  const matchedSkills = detectedSkills(input.jobDescription).filter((skill) =>
    new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(input.resumeBody)
  );

  const rolePart = input.jobTitle ? `the ${input.jobTitle} role` : "this role";
  const teamPart = input.company ? ` at ${input.company}` : "";
  const skillSentence = matchedSkills.length
    ? `My background aligns directly with your needs in ${matchedSkills.slice(0, 4).join(", ")}.`
    : "";
  const proofSentence = uniqueEvidence.length
    ? uniqueEvidence.join(" ")
    : "I bring hands-on execution grounded in the work outlined on my resume.";

  return [
    `I am interested in ${rolePart}${teamPart} because the scope matches the work I do best.`,
    skillSentence,
    proofSentence,
  ]
    .filter(Boolean)
    .join(" ");
}

export async function POST(request: Request) {
  const userId = await authenticateExtensionRequest(request);
  if (!userId) {
    return Response.json({ error: "Sign in to generate resume-grounded answers." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = answerSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Provide a question to draft." }, { status: 400 });
  }

  const achievements = (await db.achievement.findMany({ where: { userId }, select: { statement: true } })).map(
    (a) => a.statement
  );

  const modelUrl = process.env.MODEL_BASE_URL;
  const modelName = process.env.MODEL_NAME;
  if (modelUrl && modelName) {
    const quota = await checkAndRecordUsage(userId, "model_draft", { units: 1, costMicros: 1500 });
    if (quota.allowed) {
      try {
        const response = await fetch(`${modelUrl.replace(/\/$/, "")}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(process.env.MODEL_API_KEY ? { Authorization: `Bearer ${process.env.MODEL_API_KEY}` } : {}),
          },
          body: JSON.stringify({
            model: modelName,
            messages: [
              {
                role: "system",
                content:
                  "Answer the job application question concisely in first person using only facts from the provided resume and achievements. Never invent dates, employers, or credentials.",
              },
              {
                role: "user",
                content: JSON.stringify({ ...parsed.data, achievements }),
              },
            ],
            max_tokens: 450,
          }),
          signal: AbortSignal.timeout(20000),
        });
        if (response.ok) {
          const payload = await response.json();
          const text = payload?.choices?.[0]?.message?.content;
          if (typeof text === "string" && text.trim()) {
            await reconcileModelUsage(quota.eventId, payload?.usage, {
              model: modelName,
              source: "extension_answer",
            });
            return Response.json({ answer: text.trim(), source: "model" });
          }
        }
        await reconcileModelUsage(quota.eventId, null, {
          failed: true,
          model: modelName,
          source: "extension_answer",
        });
      } catch {
        await reconcileModelUsage(quota.eventId, null, {
          failed: true,
          model: modelName,
          source: "extension_answer",
        });
        // Fall back to deterministic evidence draft.
      }
    }
  }

  return Response.json({
    answer: buildEvidenceDraft(parsed.data, achievements),
    source: "evidence",
  });
}

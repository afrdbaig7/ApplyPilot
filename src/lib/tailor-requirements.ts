import { createHash } from "node:crypto";
import { db } from "./db";
import { callConfiguredModel, isModelConfigured } from "./model-client";
import {
  extractedRequirementsSchema,
  REQUIREMENTS_SYSTEM_PROMPT,
  TAILOR_PROMPT_VERSION,
  type ExtractedRequirements,
} from "./prompts/tailor.v1";
import { extractBasicRequirements } from "./tailor-basic";
import { checkAndRecordUsage, reconcileModelUsage } from "./usage";

export { extractBasicRequirements };

export type RequirementsExtractionOutput = {
  requirements: ExtractedRequirements;
  mode: "model" | "cached" | "basic_match";
  promptVersion: string;
};

export function hashRequirementsKey(description: string, promptVersion = TAILOR_PROMPT_VERSION): string {
  return createHash("sha256").update(`${promptVersion}\n${description.trim()}`).digest("hex");
}

function parseJsonObject(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate);
}

export async function extractRequirementsStructured(
  description: string,
  options?: { userId?: string; allowModel?: boolean; promptVersion?: string },
): Promise<RequirementsExtractionOutput> {
  const trimmed = description.trim().slice(0, 30000);
  const promptVersion = options?.promptVersion ?? TAILOR_PROMPT_VERSION;
  if (!trimmed) {
    return {
      requirements: { mustHave: [], niceToHave: [], tools: [], seniority: "unspecified", responsibilities: [] },
      mode: "basic_match",
      promptVersion,
    };
  }

  const hash = hashRequirementsKey(trimmed, promptVersion);
  const cached = await db.tailorCache.findUnique({ where: { hash } });
  if (cached && cached.promptVersion === promptVersion) {
    const validated = extractedRequirementsSchema.safeParse(cached.requirements);
    if (validated.success) {
      return {
        requirements: validated.data,
        mode: "cached",
        promptVersion,
      };
    }
  }

  if (options?.allowModel && options.userId && isModelConfigured()) {
    const quota = await checkAndRecordUsage(options.userId, "model_draft", {
      units: 1,
      meta: { task: "requirements_extract", promptVersion },
    });
    if (quota.allowed) {
      try {
        const result = await callConfiguredModel({
          system: REQUIREMENTS_SYSTEM_PROMPT,
          user: trimmed,
          maxTokens: 700,
          jsonMode: true,
        });
        const parsed = extractedRequirementsSchema.safeParse(parseJsonObject(result.content));
        if (parsed.success) {
          await reconcileModelUsage(quota.eventId, result.usage, {
            model: result.model,
            source: "requirements_extract",
          });
          await db.tailorCache.upsert({
            where: { hash },
            create: { hash, promptVersion, requirements: parsed.data },
            update: { promptVersion, requirements: parsed.data },
          });
          return {
            requirements: parsed.data,
            mode: "model",
            promptVersion,
          };
        }
        await reconcileModelUsage(quota.eventId, result.usage, {
          failed: true,
          model: result.model,
          source: "requirements_extract",
        });
      } catch {
        await reconcileModelUsage(quota.eventId, null, {
          failed: true,
          source: "requirements_extract",
        });
      }
    }
  }

  return {
    requirements: extractBasicRequirements(trimmed),
    mode: "basic_match",
    promptVersion,
  };
}

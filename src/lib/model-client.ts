import type { ProviderTokenUsage } from "./usage";

export type ModelChatResult = {
  content: string;
  usage: ProviderTokenUsage | null;
  model: string;
  provider: "primary" | "fallback";
};

type ProviderConfig = {
  baseUrl: string;
  model: string;
  apiKey?: string;
  provider: "primary" | "fallback";
};

function getProviders(): ProviderConfig[] {
  const list: ProviderConfig[] = [];
  if (process.env.MODEL_BASE_URL && process.env.MODEL_NAME) {
    list.push({
      baseUrl: process.env.MODEL_BASE_URL.replace(/\/$/, ""),
      model: process.env.MODEL_NAME,
      apiKey: process.env.MODEL_API_KEY,
      provider: "primary",
    });
  }
  if (process.env.MODEL_FALLBACK_BASE_URL && process.env.MODEL_FALLBACK_NAME) {
    list.push({
      baseUrl: process.env.MODEL_FALLBACK_BASE_URL.replace(/\/$/, ""),
      model: process.env.MODEL_FALLBACK_NAME,
      apiKey: process.env.MODEL_FALLBACK_API_KEY,
      provider: "fallback",
    });
  }
  return list;
}

export function isModelConfigured(): boolean {
  return getProviders().length > 0;
}

export function activeModelLabel(): string {
  const primary = getProviders()[0];
  if (!primary) return "Disabled (deterministic local mode)";
  try {
    return `${primary.model} (${new URL(primary.baseUrl).host})`;
  } catch {
    return primary.model;
  }
}

export async function callConfiguredModel(params: {
  system: string;
  user: string;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
}): Promise<ModelChatResult> {
  const providers = getProviders();
  if (providers.length === 0) {
    throw new Error("Model unavailable");
  }

  let lastError: unknown = null;
  for (let i = 0; i < providers.length; i++) {
    const cfg = providers[i];
    try {
      const response = await fetch(`${cfg.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {}),
        },
        body: JSON.stringify({
          model: cfg.model,
          ...(params.jsonMode ? { response_format: { type: "json_object" } } : {}),
          messages: [
            { role: "system", content: params.system },
            { role: "user", content: params.user },
          ],
          max_tokens: params.maxTokens ?? 1200,
        }),
        signal: AbortSignal.timeout(params.timeoutMs ?? 25000),
      });

      // Fallback on 5xx or 429 if fallback provider exists.
      if (!response.ok) {
        if ((response.status >= 500 || response.status === 429) && i + 1 < providers.length) {
          lastError = new Error(`Primary model HTTP ${response.status}`);
          continue;
        }
        throw new Error(`Model request failed (${response.status})`);
      }

      const payload = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
        usage?: ProviderTokenUsage;
      };
      const content = payload.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim()) {
        throw new Error("Empty model response");
      }
      return {
        content: content.trim(),
        usage: payload.usage ?? null,
        model: cfg.model,
        provider: cfg.provider,
      };
    } catch (err) {
      lastError = err;
      const isRetryableNetwork =
        err instanceof Error &&
        (err.name === "TimeoutError" || err.name === "AbortError" || /fetch|network|HTTP 5|HTTP 429/i.test(err.message));
      if (isRetryableNetwork && i + 1 < providers.length) {
        continue;
      }
      break;
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Generation failed");
}

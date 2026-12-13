import "server-only";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGateway } from "@ai-sdk/gateway";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText, Output, type LanguageModel } from "ai";
import type { z } from "zod";

/**
 * Provider chain. InkWell uses whichever LLM credential is configured, in this order:
 *   1. ANTHROPIC_API_KEY            → Anthropic (claude-haiku-5-5, then claude-haiku-4-5)
 *   2. GOOGLE_GENERATIVE_AI_API_KEY → Gemini (gemini-2.5-flash)
 *   3. OPENAI_API_KEY               → OpenAI (gpt-5-mini)
 *   4. Vercel AI Gateway            → OIDC on Vercel / AI_GATEWAY_API_KEY (anthropic/claude-haiku-5.5 + fallbacks)
 *   5. Neon AI Gateway              → NEON_AI_GATEWAY_BASE_URL + NEON_AI_GATEWAY_TOKEN
 * Each attempt has a timeout; providers that reject credentials/billing are cooled down for
 * five minutes so a misconfigured provider never slows every request. If all fail, callers
 * use their deterministic local fallback and label the result honestly.
 */
type Candidate = {
  id: string;
  label: string;
  model: () => LanguageModel;
  providerOptions?: Record<string, Record<string, unknown>>;
};

const cooldownUntil = new Map<string, number>();

function env(name: string) {
  const v = process.env[name];
  return v && v.trim() ? v.trim() : undefined;
}

function candidates(): Candidate[] {
  const list: Candidate[] = [];
  const anthropicKey = env("ANTHROPIC_API_KEY");
  if (anthropicKey) {
    const anthropic = createAnthropic({ apiKey: anthropicKey });
    for (const m of [env("ANTHROPIC_MODEL") ?? "claude-haiku-5-5", "claude-haiku-4-5"]) {
      list.push({ id: `anthropic:${m}`, label: `anthropic/${m}`, model: () => anthropic(m) });
    }
  }
  const googleKey = env("GOOGLE_GENERATIVE_AI_API_KEY") ?? env("GEMINI_API_KEY");
  if (googleKey) {
    const google = createGoogleGenerativeAI({ apiKey: googleKey });
    const m = env("GEMINI_MODEL") ?? "gemini-2.5-flash";
    list.push({ id: `google:${m}`, label: `google/${m}`, model: () => google(m) });
  }
  const openaiKey = env("OPENAI_API_KEY");
  if (openaiKey) {
    const openai = createOpenAI({ apiKey: openaiKey });
    const m = env("OPENAI_MODEL") ?? "gpt-5-mini";
    list.push({ id: `openai:${m}`, label: `openai/${m}`, model: () => openai(m) });
  }
  if (env("AI_GATEWAY_API_KEY") || env("VERCEL_OIDC_TOKEN") || env("VERCEL")) {
    const gateway = createGateway();
    const m = env("AI_GATEWAY_MODEL") ?? "anthropic/claude-haiku-5.5";
    list.push({
      id: "vercel-gateway",
      label: m,
      model: () => gateway(m),
      providerOptions: { gateway: { models: ["google/gemini-3.5-flash", "openai/gpt-5.4-mini"] } },
    });
  }
  const neonBase = env("NEON_AI_GATEWAY_BASE_URL");
  const neonToken = env("NEON_AI_GATEWAY_TOKEN");
  if (neonBase && neonToken) {
    const neon = createOpenAI({ apiKey: neonToken, baseURL: `${neonBase.replace(/\/$/, "")}/v1` });
    list.push({ id: "neon-gateway", label: "neon/claude-haiku-4-5", model: () => neon.chat("claude-haiku-4-5") });
  }
  return list;
}

export function aiProvidersConfigured(): string[] {
  return candidates().map((c) => c.label);
}

function statusOf(err: unknown): number | undefined {
  const e = err as { statusCode?: number; status?: number; cause?: { statusCode?: number } };
  return e?.statusCode ?? e?.status ?? e?.cause?.statusCode;
}

export type StructuredResult<T> = { data: T; model: string };

export async function generateStructured<S extends z.ZodType>(opts: {
  schema: S;
  system: string;
  prompt: string;
  timeoutMs?: number;
  temperature?: number;
}): Promise<StructuredResult<z.infer<S>> | null> {
  for (const c of candidates()) {
    if ((cooldownUntil.get(c.id) ?? 0) > Date.now()) continue;
    try {
      const { output } = await generateText({
        model: c.model(),
        system: opts.system,
        prompt: opts.prompt,
        temperature: opts.temperature,
        output: Output.object({ schema: opts.schema }),
        abortSignal: AbortSignal.timeout(opts.timeoutMs ?? 25_000),
        maxRetries: 1,
        providerOptions: c.providerOptions as never,
      });
      const parsed = opts.schema.safeParse(output);
      if (!parsed.success) throw new Error(`Schema validation failed: ${parsed.error.message}`);
      return { data: parsed.data, model: c.label };
    } catch (err) {
      const status = statusOf(err);
      console.warn(`[ai] ${c.label} failed${status ? ` (${status})` : ""}: ${(err as Error).message?.slice(0, 240)}`);
      // Credential/billing problems won't fix themselves quickly; network blips might.
      const auth = status === 401 || status === 402 || status === 403 || status === 404;
      cooldownUntil.set(c.id, Date.now() + (auth ? 5 * 60_000 : 60_000));
    }
  }
  return null;
}

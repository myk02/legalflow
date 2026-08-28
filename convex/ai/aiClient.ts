"use node";

/**
 * Shared AI client for all Convex actions.
 *
 * - With OPENAI_API_KEY: talk directly to OpenAI.
 * - With OPENROUTER_API_KEY: use fully-qualified OpenRouter slugs.
 *   Bare names like "gpt-4o" are NOT valid on OpenRouter and fail every call,
 *   so we default to the free model used elsewhere in this codebase
 *   (see convex/email/clientEmailAi.ts) with fallbacks behind it.
 *
 * Every action tries models in order and degrades gracefully — a missing or
 * failing provider must never crash a user-facing flow.
 */

import OpenAI from "openai";

const OPENROUTER_DEFAULT_MODEL = "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free";

const OPENROUTER_FALLBACK_MODELS = [
  "openai/gpt-4o-mini",
  "meta-llama/llama-3.3-70b-instruct:free",
  "google/gemini-2.0-flash-exp:free",
];

/** Vision-capable chain for OCR / image understanding. */
const OPENROUTER_VISION_MODELS = ["google/gemini-2.0-flash-exp:free", "openai/gpt-4o-mini"];

export function getModelChain(): { client: OpenAI; models: string[] } {
  const openaiKey = process.env.OPENAI_API_KEY;
  const openrouterKey = process.env.OPENROUTER_API_KEY;
  if (!openaiKey && !openrouterKey) {
    throw new Error("OPENAI_API_KEY or OPENROUTER_API_KEY environment variable is not set");
  }

  if (openaiKey) {
    return {
      client: new OpenAI({ apiKey: openaiKey }),
      models: [process.env.OPENAI_MODEL || "gpt-4o"],
    };
  }

  const primary = process.env.OPENROUTER_MODEL || OPENROUTER_DEFAULT_MODEL;
  const models = [primary, ...OPENROUTER_FALLBACK_MODELS.filter((m) => m !== primary)];
  return {
    client: new OpenAI({
      apiKey: openrouterKey,
      baseURL: "https://openrouter.ai/api/v1",
    }),
    models,
  };
}

export function getVisionModelChain(): { client: OpenAI; models: string[] } {
  const chain = getModelChain();
  if (process.env.OPENAI_API_KEY) return chain;
  return {
    client: chain.client,
    models: [...new Set([...OPENROUTER_VISION_MODELS, ...chain.models])],
  };
}

/** Reasoning models often emit <think>...</think> blocks — strip them. */
export function stripReasoning(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

export type ChatParams = {
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[];
  temperature?: number;
  maxTokens?: number;
};

/**
 * Try each model in order until one succeeds.
 * Returns null only if every model fails (caller decides the fallback).
 */
export async function tryModels(
  client: OpenAI,
  models: string[],
  params: ChatParams
): Promise<{ content: string; model: string } | null> {
  for (const model of models) {
    try {
      const completion = await client.chat.completions.create({
        model,
        messages: params.messages,
        temperature: params.temperature ?? 0.2,
        max_tokens: params.maxTokens ?? 4096,
      });
      const raw = completion.choices[0]?.message?.content || "";
      const content = stripReasoning(raw);
      if (content.trim()) return { content, model };
    } catch (error) {
      console.error(`AI model "${model}" failed:`, error instanceof Error ? error.message : error);
    }
  }
  return null;
}

/**
 * Extract the first JSON object from a model response — reasoning models may
 * wrap output in prose or <think> blocks, so never rely on json_object mode.
 */
export function extractJsonObject(raw: string): Record<string, unknown> | null {
  const cleaned = stripReasoning(raw);
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

/** tryModels + lenient JSON parsing in one step. */
export async function tryModelsJson(
  client: OpenAI,
  models: string[],
  params: ChatParams
): Promise<{ json: Record<string, unknown>; model: string } | null> {
  for (const model of models) {
    try {
      const completion = await client.chat.completions.create({
        model,
        messages: params.messages,
        temperature: params.temperature ?? 0.1,
        max_tokens: params.maxTokens ?? 4096,
      });
      const raw = completion.choices[0]?.message?.content || "";
      const json = extractJsonObject(raw);
      if (json && Object.keys(json).length > 0) return { json, model };
    } catch (error) {
      console.error(`AI model "${model}" failed:`, error instanceof Error ? error.message : error);
    }
  }
  return null;
}

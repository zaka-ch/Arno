export const TEXT_MODEL = process.env.GROQ_TEXT_MODEL || "openai/gpt-oss-120b";
export const VISION_MODEL = process.env.GROQ_VISION_MODEL || "qwen/qwen3.8-27b";
export const EXTRACTION_MODEL = process.env.GROQ_EXTRACTION_MODEL || "openai/gpt-oss-120b";

// Reasoning tokens may count toward this limit, so it is higher than an answer needs.
export const MAX_COMPLETION_TOKENS = 2048;

/** Each model family hides its reasoning with a different option; the wrong one is an API error. */
export function reasoningOptions(model: string) {
  if (model.startsWith("openai/gpt-oss")) {
    return { include_reasoning: false, reasoning_effort: "low" as const };
  }
  if (model.startsWith("qwen/")) {
    return { reasoning_format: "hidden" as const, reasoning_effort: "none" as const };
  }
  return {};
}

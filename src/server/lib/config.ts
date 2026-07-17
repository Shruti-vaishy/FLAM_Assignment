import "dotenv/config";

const parsePositiveInt = (value: string | undefined, fallback: number): number => {
  if (!value) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export type AiProvider = "gemini" | "openai";

export const parseAiProvider = (value: string | undefined): AiProvider => {
  const normalized = value?.trim().toLowerCase();

  if (!normalized || normalized === "gemini") {
    return "gemini";
  }

  if (normalized === "openai") {
    return "openai";
  }

  throw new Error(`Unsupported AI_PROVIDER: ${value}. Use "gemini" or "openai".`);
};

export const resolveAiProvider = (environment: NodeJS.ProcessEnv): AiProvider => {
  if (environment.AI_PROVIDER) {
    return parseAiProvider(environment.AI_PROVIDER);
  }

  if (environment.GEMINI_API_KEY) {
    return "gemini";
  }

  if (environment.OPENAI_API_KEY) {
    return "openai";
  }

  return "gemini";
};

export const serverConfig = {
  port: parsePositiveInt(process.env.PORT, 3001),
  isProduction: process.env.NODE_ENV === "production",
  aiProvider: resolveAiProvider(process.env),
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() ?? "",
  geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite",
  openAiApiKey: process.env.OPENAI_API_KEY?.trim() ?? "",
  openAiModel: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
  modelTimeoutMs: parsePositiveInt(process.env.MODEL_TIMEOUT_MS, 65_000)
};

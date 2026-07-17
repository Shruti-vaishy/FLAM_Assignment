import { describe, expect, it } from "vitest";

import { parseAiProvider, resolveAiProvider } from "./config";

describe("parseAiProvider", () => {
  it("defaults to Gemini", () => {
    expect(parseAiProvider(undefined)).toBe("gemini");
  });

  it("accepts supported providers case-insensitively", () => {
    expect(parseAiProvider(" GEMINI ")).toBe("gemini");
    expect(parseAiProvider("OpenAI")).toBe("openai");
  });

  it("rejects unknown providers", () => {
    expect(() => parseAiProvider("unknown")).toThrow("Unsupported AI_PROVIDER");
  });
});

describe("resolveAiProvider", () => {
  it("honors an explicit provider and otherwise recognizes an existing provider key", () => {
    expect(resolveAiProvider({ AI_PROVIDER: "gemini", OPENAI_API_KEY: "openai-key" })).toBe("gemini");
    expect(resolveAiProvider({ OPENAI_API_KEY: "openai-key" })).toBe("openai");
    expect(resolveAiProvider({ GEMINI_API_KEY: "gemini-key" })).toBe("gemini");
  });
});

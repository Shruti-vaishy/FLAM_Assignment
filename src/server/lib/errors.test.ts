import { describe, expect, it } from "vitest";

import { toAppError } from "./errors";

describe("toAppError", () => {
  it("maps a missing provider model to actionable configuration guidance", () => {
    expect(toAppError({ status: 404 })).toMatchObject({
      code: "CONFIGURATION_ERROR",
      message: "The configured AI model is unavailable. Check GEMINI_MODEL or OPENAI_MODEL.",
      retryable: false
    });
  });

  it("preserves retry semantics for provider rate limits", () => {
    expect(toAppError({ status: 429 })).toMatchObject({
      code: "AI_RATE_LIMITED",
      retryable: true
    });
  });
});

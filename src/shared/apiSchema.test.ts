import { describe, expect, it } from "vitest";

import {
  ContinueStudySetRequestSchema,
  GenerateStudySetRequestSchema,
  GenerateStudySetSuccessResponseSchema,
  RefineStudySetRequestSchema
} from "./apiSchema";

const studySet = {
  id: "study-set",
  title: "React",
  sourceSummary: "React fundamentals.",
  flashcards: Array.from({ length: 5 }, (_, index) => ({
    id: `card-${index}`,
    front: `Front ${index}`,
    back: `Back ${index}`
  })),
  quizQuestions: Array.from({ length: 5 }, (_, questionIndex) => ({
    id: `question-${questionIndex}`,
    prompt: `Question ${questionIndex}`,
    options: Array.from({ length: 4 }, (_, optionIndex) => ({
      id: `question-${questionIndex}-option-${optionIndex}`,
      label: `Option ${optionIndex}`
    })),
    correctOptionId: `question-${questionIndex}-option-0`,
    explanation: "Explanation"
  }))
};

describe("RefineStudySetRequestSchema", () => {
  it("accepts a complete refinement request", () => {
    expect(
      RefineStudySetRequestSchema.safeParse({
        sourceText: "React source notes",
        existingStudySet: studySet,
        refinementInstruction: "Make it harder",
        clientRequestId: "00000000-0000-4000-8000-000000000001"
      }).success
    ).toBe(true);
  });

  it("rejects a missing or empty refinement instruction", () => {
    expect(
      RefineStudySetRequestSchema.safeParse({
        sourceText: "React source notes",
        existingStudySet: studySet,
        refinementInstruction: "",
        clientRequestId: "00000000-0000-4000-8000-000000000001"
      }).success
    ).toBe(false);
  });
});

describe("ContinueStudySetRequestSchema", () => {
  it("accepts a complete provider-neutral continuation request", () => {
    expect(
      ContinueStudySetRequestSchema.safeParse({
        sourceText: "Give me 100 React questions",
        existingStudySet: {
          ...studySet,
          generation: {
            targetFlashcardCount: 100,
            targetQuizQuestionCount: 22,
            flashcardCountMode: "explicit",
            quizQuestionCountMode: "automatic"
          }
        },
        clientRequestId: "00000000-0000-4000-8000-000000000001"
      }).success
    ).toBe(true);
  });
});

describe("GenerateStudySetRequestSchema", () => {
  const request = (sourceText: string) => ({
    sourceText,
    clientRequestId: "00000000-0000-4000-8000-000000000001"
  });

  it("accepts greetings, punctuation, and one-character input for intent handling", () => {
    expect(GenerateStudySetRequestSchema.safeParse(request("hello")).success).toBe(true);
    expect(GenerateStudySetRequestSchema.safeParse(request("hi")).success).toBe(true);
    expect(GenerateStudySetRequestSchema.safeParse(request("!!!")).success).toBe(true);
    expect(GenerateStudySetRequestSchema.safeParse(request("I")).success).toBe(true);
  });

  it("accepts short legitimate topics", () => {
    expect(GenerateStudySetRequestSchema.safeParse(request("AI")).success).toBe(true);
    expect(GenerateStudySetRequestSchema.safeParse(request("C")).success).toBe(true);
  });

  it("still rejects empty or whitespace-only input", () => {
    expect(GenerateStudySetRequestSchema.safeParse(request("")).success).toBe(false);
    expect(GenerateStudySetRequestSchema.safeParse(request("   ")).success).toBe(false);
  });
});

describe("GenerateStudySetSuccessResponseSchema", () => {
  const meta = {
    clientRequestId: "00000000-0000-4000-8000-000000000001",
    attempts: 1
  };

  it("accepts both study data and app-owned guidance", () => {
    expect(
      GenerateStudySetSuccessResponseSchema.safeParse({
        data: { kind: "study_set", studySet },
        meta
      }).success
    ).toBe(true);
    expect(
      GenerateStudySetSuccessResponseSchema.safeParse({
        data: {
          kind: "message",
          intent: "unsupported",
          title: "Study topics only",
          message: "I am a study assistant.",
          suggestions: ["React", "Biology", "History"]
        },
        meta
      }).success
    ).toBe(true);
  });
});

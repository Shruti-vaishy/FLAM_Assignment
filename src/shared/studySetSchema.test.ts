import { describe, expect, it } from "vitest";

import {
  ModelGenerationEnvelopeSchema,
  ModelStudySetSchema,
  StudySetSchema
} from "./studySetSchema";

const validModelStudySet = {
  title: "React Hooks",
  sourceSummary: "A focused review of common React hooks.",
  generationPlan: {
    targetFlashcardCount: 5,
    targetQuizQuestionCount: 5,
    flashcardCountMode: "explicit",
    quizQuestionCountMode: "explicit"
  },
  flashcards: Array.from({ length: 5 }, (_, index) => ({
    front: `What does hook ${index + 1} do?`,
    back: `It manages React behavior ${index + 1}.`
  })),
  quizQuestions: Array.from({ length: 5 }, (_, index) => ({
    prompt: `Which statement is true for hook ${index + 1}?`,
    options: ["First option", "Second option", "Third option", "Fourth option"],
    correctOptionIndex: index % 4,
    explanation: "The selected answer matches the hook behavior."
  }))
};

describe("study set schemas", () => {
  it("accepts both structured study-set and message results", () => {
    expect(
      ModelGenerationEnvelopeSchema.safeParse({
        result: { kind: "study_set", studySet: validModelStudySet }
      }).success
    ).toBe(true);
    expect(
      ModelGenerationEnvelopeSchema.safeParse({
        result: { kind: "message", intent: "greeting" }
      }).success
    ).toBe(true);
    expect(
      ModelGenerationEnvelopeSchema.safeParse({
        result: { kind: "message", intent: "chat" }
      }).success
    ).toBe(false);
  });

  it("accepts a valid model study set", () => {
    expect(ModelStudySetSchema.safeParse(validModelStudySet).success).toBe(true);
  });

  it("rejects model output with the wrong number of quiz options", () => {
    const invalid = structuredClone(validModelStudySet);
    invalid.quizQuestions[0].options = ["Only", "Three", "Options"];

    expect(ModelStudySetSchema.safeParse(invalid).success).toBe(false);
  });

  it("rejects normalized questions with a dangling correct option reference", () => {
    const invalidStudySet = {
      id: "study-set",
      title: "React Hooks",
      sourceSummary: "A focused review.",
      flashcards: validModelStudySet.flashcards.map((card, index) => ({
        id: `card-${index + 1}`,
        ...card
      })),
      quizQuestions: validModelStudySet.quizQuestions.map((question, index) => ({
        id: `question-${index + 1}`,
        prompt: question.prompt,
        options: question.options.map((label, optionIndex) => ({
          id: `question-${index + 1}-option-${optionIndex + 1}`,
          label
        })),
        correctOptionId: "missing-option",
        explanation: question.explanation
      }))
    };

    expect(StudySetSchema.safeParse(invalidStudySet).success).toBe(false);
  });
});

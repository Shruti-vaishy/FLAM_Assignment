import { describe, expect, it } from "vitest";

import { generateStudySet, normalizeModelStudySet } from "./generateStudySet";

import type { ModelGateway } from "./modelGateway";
import type { ModelStudySet } from "../../shared/studySetSchema";

const createModelStudySet = (
  flashcardCount: number,
  quizQuestionCount: number,
  generationPlan: ModelStudySet["generationPlan"],
  prefix = "initial"
): ModelStudySet => ({
  title: "React Hooks",
  sourceSummary: "A focused review of common React hooks.",
  generationPlan,
  flashcards: Array.from({ length: flashcardCount }, (_, index) => ({
    front: `${prefix} flashcard ${index + 1}`,
    back: `Answer for ${prefix} flashcard ${index + 1}.`
  })),
  quizQuestions: Array.from({ length: quizQuestionCount }, (_, index) => ({
    prompt: `${prefix} quiz question ${index + 1}`,
    options: ["First option", "Second option", "Third option", `Fourth option ${index + 1}`],
    correctOptionIndex: index % 4,
    explanation: `Explanation for ${prefix} question ${index + 1}.`
  }))
});

const validModelStudySet = createModelStudySet(5, 5, {
  targetFlashcardCount: 5,
  targetQuizQuestionCount: 5,
  flashcardCountMode: "explicit",
  quizQuestionCountMode: "explicit"
});

describe("generateStudySet service", () => {
  it("normalizes model content and creates app-owned ids", () => {
    const normalized = normalizeModelStudySet(validModelStudySet);

    expect(normalized.id).toHaveLength(36);
    expect(normalized.flashcards[0].id).toBe("card-1");
    expect(normalized.quizQuestions[0].correctOptionId).toBe("question-1-option-1");
  });

  it("retries once when the first model output is invalid", async () => {
    let calls = 0;
    const gateway: ModelGateway = {
      async generateStudySet() {
        calls += 1;

        if (calls === 1) {
          return { title: "bad" };
        }

        return { result: { kind: "study_set", studySet: validModelStudySet } };
      }
    };

    const result = await generateStudySet("React hooks notes", { gateway });

    expect(result.attempts).toBe(2);
    expect(result.data.kind).toBe("study_set");
    if (result.data.kind === "study_set") {
      expect(result.data.studySet.flashcards).toHaveLength(5);
    }
  });

  it("handles common greetings without calling the model provider", async () => {
    const gateway: ModelGateway = {
      generateStudySet: async () => {
        throw new Error("The provider should not be called for an exact greeting.");
      }
    };

    const result = await generateStudySet("Hi!", { gateway });

    expect(result.data).toMatchObject({
      kind: "message",
      intent: "greeting",
      title: "Hello"
    });
  });

  it("uses app-owned scope guidance for unsupported model intent", async () => {
    const gateway: ModelGateway = {
      generateStudySet: async () => ({
        result: { kind: "message", intent: "unsupported" }
      })
    };

    const result = await generateStudySet("Write a sales email", { gateway });

    expect(result.data).toMatchObject({
      kind: "message",
      intent: "unsupported",
      title: "Study topics only"
    });
  });

  it("accepts model-selected default targets within the configured ranges", async () => {
    const modelStudySet = createModelStudySet(10, 20, {
      targetFlashcardCount: 10,
      targetQuizQuestionCount: 20,
      flashcardCountMode: "automatic",
      quizQuestionCountMode: "automatic"
    });
    const gateway: ModelGateway = {
      generateStudySet: async () => ({ result: { kind: "study_set", studySet: modelStudySet } })
    };

    const result = await generateStudySet("React interview preparation", { gateway });

    expect(result.data.kind).toBe("study_set");
    if (result.data.kind === "study_set") {
      expect(result.data.studySet.flashcards).toHaveLength(10);
      expect(result.data.studySet.quizQuestions).toHaveLength(20);
    }
  });

  it("fulfills an explicit 25-flashcard target in the initial batch", async () => {
    const modelStudySet = createModelStudySet(25, 20, {
      targetFlashcardCount: 25,
      targetQuizQuestionCount: 20,
      flashcardCountMode: "explicit",
      quizQuestionCountMode: "automatic"
    });
    const gateway: ModelGateway = {
      generateStudySet: async () => ({ result: { kind: "study_set", studySet: modelStudySet } })
    };

    const result = await generateStudySet("Give me 25 hard React interview questions", { gateway });

    expect(result.data.kind).toBe("study_set");
    if (result.data.kind === "study_set") {
      expect(result.data.studySet.flashcards).toHaveLength(25);
      expect(result.data.studySet.generation.targetFlashcardCount).toBe(25);
    }
  });

  it("appends a continuation batch with stable targets and offset ids", async () => {
    const plan = {
      targetFlashcardCount: 100,
      targetQuizQuestionCount: 23,
      flashcardCountMode: "explicit" as const,
      quizQuestionCountMode: "automatic" as const
    };
    const existingStudySet = normalizeModelStudySet(createModelStudySet(25, 23, plan));
    const nextBatch = createModelStudySet(25, 0, plan, "continued");
    const gateway: ModelGateway = {
      generateStudySet: async () => ({ result: { kind: "study_set", studySet: nextBatch } })
    };

    const result = await generateStudySet("Give me 100 React questions", {
      gateway,
      operation: "continue",
      existingStudySet
    });

    expect(result.data.kind).toBe("study_set");
    if (result.data.kind === "study_set") {
      expect(result.data.studySet.flashcards).toHaveLength(50);
      expect(result.data.studySet.quizQuestions).toHaveLength(23);
      expect(result.data.studySet.flashcards[25].id).toBe("card-26");
      expect(result.data.studySet.generation.targetFlashcardCount).toBe(100);
    }
  });

  it("rejects exact prompt duplicates across continuation batches", async () => {
    const plan = {
      targetFlashcardCount: 50,
      targetQuizQuestionCount: 20,
      flashcardCountMode: "explicit" as const,
      quizQuestionCountMode: "automatic" as const
    };
    const existingStudySet = normalizeModelStudySet(createModelStudySet(25, 20, plan));
    const duplicateBatch = createModelStudySet(25, 0, plan, "continued");
    duplicateBatch.flashcards[0].front = existingStudySet.flashcards[0].front;
    let calls = 0;
    const gateway: ModelGateway = {
      generateStudySet: async () => {
        calls += 1;
        return { result: { kind: "study_set", studySet: duplicateBatch } };
      }
    };

    await expect(
      generateStudySet("Give me 50 React questions", {
        gateway,
        operation: "continue",
        existingStudySet
      })
    ).rejects.toMatchObject({ code: "AI_BAD_OUTPUT" });
    expect(calls).toBe(2);
  });

  it("rejects a message result when refining an existing study set", async () => {
    let calls = 0;
    const gateway: ModelGateway = {
      generateStudySet: async () => {
        calls += 1;
        return { result: { kind: "message", intent: "unsupported" } };
      }
    };
    const existingStudySet = normalizeModelStudySet(validModelStudySet);

    await expect(
      generateStudySet("React hooks", {
        gateway,
        existingStudySet,
        refinementInstruction: "Make it harder"
      })
    ).rejects.toMatchObject({ code: "AI_BAD_OUTPUT" });
    expect(calls).toBe(2);
  });
});

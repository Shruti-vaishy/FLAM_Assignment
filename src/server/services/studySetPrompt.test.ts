import { describe, expect, it } from "vitest";

import { normalizeModelStudySet } from "./generateStudySet";
import { buildStudySetPrompt } from "./studySetPrompt";

import type { ModelStudySet } from "../../shared/studySetSchema";

const modelStudySet: ModelStudySet = {
  title: "React",
  sourceSummary: "React fundamentals.",
  generationPlan: {
    targetFlashcardCount: 5,
    targetQuizQuestionCount: 5,
    flashcardCountMode: "explicit",
    quizQuestionCountMode: "explicit"
  },
  flashcards: Array.from({ length: 5 }, (_, index) => ({ front: `F${index}`, back: `B${index}` })),
  quizQuestions: Array.from({ length: 5 }, (_, index) => ({
    prompt: `Q${index}`,
    options: ["A", "B", "C", "D"],
    correctOptionIndex: 0,
    explanation: `E${index}`
  }))
};

describe("buildStudySetPrompt", () => {
  it("defines natural-language count semantics and automatic quiz bounds", () => {
    const prompt = buildStudySetPrompt({
      operation: "generate",
      sourceText: "Give me 100 JavaScript questions"
    });

    expect(prompt).toContain("bare request for N questions means N flashcards");
    expect(prompt).toContain("Only an explicit request for N quiz questions");
    expect(prompt).toContain("choose 20 to 25");
  });

  it("includes the existing validated result and refinement instruction", () => {
    const prompt = buildStudySetPrompt({
      sourceText: "React notes",
      existingStudySet: normalizeModelStudySet(modelStudySet),
      refinementInstruction: "Make the questions more difficult"
    });

    expect(prompt).toContain("complete replacement study set");
    expect(prompt).toContain("Make the questions more difficult");
    expect(prompt).toContain("React notes");
  });

  it("includes compact prior prompts and exact continuation batch counts", () => {
    const normalized = normalizeModelStudySet(modelStudySet);
    const existingStudySet = {
      ...normalized,
      generation: {
        targetFlashcardCount: 30,
        targetQuizQuestionCount: 5,
        flashcardCountMode: "explicit" as const,
        quizQuestionCountMode: "explicit" as const
      }
    };
    const prompt = buildStudySetPrompt({
      operation: "continue",
      sourceText: "Give me 30 React questions",
      existingStudySet
    });

    expect(prompt).toContain("exactly 25 new flashcards and exactly 0 new quiz questions");
    expect(prompt).toContain("previous_prompts");
    expect(prompt).not.toContain(modelStudySet.flashcards[0].back);
  });
});

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { GenerationProgress } from "./GenerationProgress";

import type { StudySet } from "../../../shared/studySetSchema";

const createStudySet = (targetFlashcardCount: number): StudySet => ({
  id: "study-set",
  title: "JavaScript",
  sourceSummary: "Interview preparation.",
  flashcards: Array.from({ length: 25 }, (_, index) => ({
    id: `card-${index + 1}`,
    front: `Front ${index + 1}`,
    back: `Back ${index + 1}`
  })),
  quizQuestions: Array.from({ length: 22 }, (_, questionIndex) => ({
    id: `question-${questionIndex + 1}`,
    prompt: `Question ${questionIndex + 1}`,
    options: Array.from({ length: 4 }, (_, optionIndex) => ({
      id: `question-${questionIndex + 1}-option-${optionIndex + 1}`,
      label: `Option ${optionIndex + 1}`
    })),
    correctOptionId: `question-${questionIndex + 1}-option-1`,
    explanation: "Explanation"
  })),
  generation: {
    targetFlashcardCount,
    targetQuizQuestionCount: 22,
    flashcardCountMode: "explicit",
    quizQuestionCountMode: "automatic"
  }
});

describe("GenerationProgress", () => {
  it("shows generated totals and requests the next bounded batch", () => {
    const onContinue = vi.fn();

    render(
      <GenerationProgress
        studySet={createStudySet(100)}
        isLoading={false}
        onContinue={onContinue}
        onCancel={vi.fn()}
        onRetry={vi.fn()}
      />
    );

    expect(screen.getByText("25 / 100")).toBeInTheDocument();
    expect(screen.getByText("22 / 22")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Generate next 25 flashcards" }));
    expect(onContinue).toHaveBeenCalledOnce();
  });

  it("does not offer continuation when both targets are complete", () => {
    render(
      <GenerationProgress
        studySet={createStudySet(25)}
        isLoading={false}
        onContinue={vi.fn()}
        onCancel={vi.fn()}
        onRetry={vi.fn()}
      />
    );

    expect(screen.queryByRole("button", { name: /Generate next/ })).not.toBeInTheDocument();
  });
});

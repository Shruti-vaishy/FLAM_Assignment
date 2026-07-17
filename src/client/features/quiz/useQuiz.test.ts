import { describe, expect, it } from "vitest";

import { getVisibleQuestions, getWrongQuestionIds, quizReducer } from "./useQuiz";

import type { QuizQuestion } from "../../../shared/studySetSchema";

const questions: QuizQuestion[] = Array.from({ length: 2 }, (_, index) => ({
  id: `question-${index + 1}`,
  prompt: `Prompt ${index + 1}`,
  options: Array.from({ length: 4 }, (_option, optionIndex) => ({
    id: `question-${index + 1}-option-${optionIndex + 1}`,
    label: `Option ${optionIndex + 1}`
  })),
  correctOptionId: `question-${index + 1}-option-1`,
  explanation: "Because it is correct."
}));

describe("quiz reducer", () => {
  it("records answers and ignores answer changes during review", () => {
    const answered = quizReducer(
      { status: "answering", mode: "full", answers: {}, wrongQuestionIds: [] },
      { type: "answer", questionId: "question-1", optionId: "question-1-option-1" }
    );
    const reviewed = quizReducer(answered, { type: "submit", wrongQuestionIds: [] });
    const ignored = quizReducer(reviewed, {
      type: "answer",
      questionId: "question-1",
      optionId: "question-1-option-2"
    });

    expect(ignored.answers["question-1"]).toBe("question-1-option-1");
  });

  it("filters to wrong questions for retest", () => {
    const wrongIds = getWrongQuestionIds(
      {
        "question-1": "question-1-option-1",
        "question-2": "question-2-option-2"
      },
      questions
    );
    const visible = getVisibleQuestions(
      { status: "answering", mode: "wrong-only", answers: {}, wrongQuestionIds: wrongIds },
      questions
    );

    expect(visible.map((question) => question.id)).toEqual(["question-2"]);
  });
});

import { useEffect, useReducer } from "react";

import type { QuizQuestion } from "../../../shared/studySetSchema";

export type QuizMode = "full" | "wrong-only";
export type QuizStatus = "answering" | "reviewing";

export type QuizState = {
  status: QuizStatus;
  mode: QuizMode;
  answers: Record<string, string>;
  wrongQuestionIds: string[];
};

type QuizAction =
  | { type: "answer"; questionId: string; optionId: string }
  | { type: "submit"; wrongQuestionIds: string[] }
  | { type: "restart-full" }
  | { type: "restart-wrong" }
  | { type: "reset" };

const initialQuizState: QuizState = {
  status: "answering",
  mode: "full",
  answers: {},
  wrongQuestionIds: []
};

export const quizReducer = (state: QuizState, action: QuizAction): QuizState => {
  switch (action.type) {
    case "answer":
      if (state.status === "reviewing") {
        return state;
      }

      return {
        ...state,
        answers: {
          ...state.answers,
          [action.questionId]: action.optionId
        }
      };
    case "submit":
      return {
        ...state,
        status: "reviewing",
        wrongQuestionIds: action.wrongQuestionIds
      };
    case "restart-full":
      return {
        status: "answering",
        mode: "full",
        answers: {},
        wrongQuestionIds: []
      };
    case "restart-wrong":
      return {
        status: "answering",
        mode: "wrong-only",
        answers: {},
        wrongQuestionIds: state.wrongQuestionIds
      };
    case "reset":
      return initialQuizState;
  }
};

export const getVisibleQuestions = (state: QuizState, questions: QuizQuestion[]): QuizQuestion[] => {
  if (state.mode === "full") {
    return questions;
  }

  const wrongIds = new Set(state.wrongQuestionIds);
  return questions.filter((question) => wrongIds.has(question.id));
};

export const getWrongQuestionIds = (
  answers: Record<string, string>,
  questions: QuizQuestion[]
): string[] =>
  questions
    .filter((question) => answers[question.id] !== question.correctOptionId)
    .map((question) => question.id);

export const useQuiz = (studySetId: string, questions: QuizQuestion[]) => {
  const [state, dispatch] = useReducer(quizReducer, initialQuizState);
  const visibleQuestions = getVisibleQuestions(state, questions);
  const answeredCount = visibleQuestions.filter((question) => Boolean(state.answers[question.id])).length;
  const wrongQuestionIds =
    state.status === "reviewing" ? state.wrongQuestionIds : getWrongQuestionIds(state.answers, visibleQuestions);
  const correctCount = visibleQuestions.length - wrongQuestionIds.length;
  const canSubmit = visibleQuestions.length > 0 && answeredCount === visibleQuestions.length;

  useEffect(() => {
    dispatch({ type: "reset" });
  }, [studySetId]);

  return {
    state,
    visibleQuestions,
    answeredCount,
    correctCount,
    wrongQuestionIds,
    canSubmit,
    answer: (questionId: string, optionId: string) => dispatch({ type: "answer", questionId, optionId }),
    submit: () => dispatch({ type: "submit", wrongQuestionIds: getWrongQuestionIds(state.answers, visibleQuestions) }),
    restartFull: () => dispatch({ type: "restart-full" }),
    restartWrong: () => dispatch({ type: "restart-wrong" })
  };
};

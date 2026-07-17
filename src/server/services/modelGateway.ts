import { STUDY_SET_LIMITS } from "../../shared/studySetSchema";

import type { ModelArrayLimits, StudySet } from "../../shared/studySetSchema";

export type StudyGenerationOperation = "generate" | "refine" | "continue";

export type StudySetGenerationInput = {
  operation?: StudyGenerationOperation;
  sourceText: string;
  existingStudySet?: StudySet;
  refinementInstruction?: string;
  retryReason?: string;
  signal?: AbortSignal;
};

export const resolveGenerationOperation = (
  input: StudySetGenerationInput
): StudyGenerationOperation =>
  input.operation ??
  (input.existingStudySet && input.refinementInstruction ? "refine" : "generate");

export const getModelArrayLimits = (input: StudySetGenerationInput): ModelArrayLimits => {
  const operation = resolveGenerationOperation(input);

  if (!input.existingStudySet || operation === "generate") {
    return {
      flashcardMin: 1,
      flashcardMax: STUDY_SET_LIMITS.flashcardBatchMax,
      quizQuestionMin: 1,
      quizQuestionMax: STUDY_SET_LIMITS.quizBatchMax
    };
  }

  if (operation === "refine") {
    return {
      flashcardMin: input.existingStudySet.flashcards.length,
      flashcardMax: input.existingStudySet.flashcards.length,
      quizQuestionMin: input.existingStudySet.quizQuestions.length,
      quizQuestionMax: input.existingStudySet.quizQuestions.length
    };
  }

  const remainingFlashcards = Math.max(
    0,
    input.existingStudySet.generation.targetFlashcardCount - input.existingStudySet.flashcards.length
  );
  const remainingQuizQuestions = Math.max(
    0,
    input.existingStudySet.generation.targetQuizQuestionCount -
      input.existingStudySet.quizQuestions.length
  );
  const flashcardCount = Math.min(remainingFlashcards, STUDY_SET_LIMITS.flashcardBatchMax);
  const quizQuestionCount = Math.min(remainingQuizQuestions, STUDY_SET_LIMITS.quizBatchMax);

  return {
    flashcardMin: flashcardCount,
    flashcardMax: flashcardCount,
    quizQuestionMin: quizQuestionCount,
    quizQuestionMax: quizQuestionCount
  };
};

export type ModelGateway = {
  generateStudySet: (input: StudySetGenerationInput) => Promise<unknown>;
};

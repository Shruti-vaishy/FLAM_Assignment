import { z } from "zod";

export const STUDY_SET_LIMITS = {
  minSourceLength: 1,
  maxSourceLength: 12_000,
  automaticFlashcardMin: 10,
  automaticFlashcardMax: 25,
  automaticQuizMin: 20,
  automaticQuizMax: 25,
  flashcardBatchMax: 25,
  quizBatchMax: 25,
  maxTargetCount: 100,
  quizOptionCount: 4,
  titleMaxLength: 80,
  summaryMaxLength: 220,
  flashcardTextMaxLength: 280,
  questionMaxLength: 280,
  optionMaxLength: 140,
  explanationMaxLength: 300
} as const;

export const REFINEMENT_LIMITS = {
  minInstructionLength: 3,
  maxInstructionLength: 500
} as const;

export const ModelFlashcardSchema = z
  .object({
    front: z.string().min(1).max(STUDY_SET_LIMITS.flashcardTextMaxLength),
    back: z.string().min(1).max(STUDY_SET_LIMITS.flashcardTextMaxLength)
  })
  .strict();

export const ModelQuizQuestionSchema = z
  .object({
    prompt: z.string().min(1).max(STUDY_SET_LIMITS.questionMaxLength),
    options: z
      .array(z.string().min(1).max(STUDY_SET_LIMITS.optionMaxLength))
      .length(STUDY_SET_LIMITS.quizOptionCount),
    correctOptionIndex: z.number().int().min(0).max(STUDY_SET_LIMITS.quizOptionCount - 1),
    explanation: z.string().min(1).max(STUDY_SET_LIMITS.explanationMaxLength)
  })
  .strict();

export const CountSelectionModeSchema = z.enum(["automatic", "explicit"]);

export const ModelGenerationPlanSchema = z
  .object({
    targetFlashcardCount: z.number().int().min(1).max(STUDY_SET_LIMITS.maxTargetCount),
    targetQuizQuestionCount: z.number().int().min(1).max(STUDY_SET_LIMITS.maxTargetCount),
    flashcardCountMode: CountSelectionModeSchema,
    quizQuestionCountMode: CountSelectionModeSchema
  })
  .strict();

export type ModelArrayLimits = {
  flashcardMin: number;
  flashcardMax: number;
  quizQuestionMin: number;
  quizQuestionMax: number;
};

export const createModelStudySetSchema = (limits: ModelArrayLimits) =>
  z
    .object({
      title: z.string().min(1).max(STUDY_SET_LIMITS.titleMaxLength),
      sourceSummary: z.string().min(1).max(STUDY_SET_LIMITS.summaryMaxLength),
      generationPlan: ModelGenerationPlanSchema,
      flashcards: z.array(ModelFlashcardSchema).min(limits.flashcardMin).max(limits.flashcardMax),
      quizQuestions: z
        .array(ModelQuizQuestionSchema)
        .min(limits.quizQuestionMin)
        .max(limits.quizQuestionMax)
    })
    .strict();

export const ModelStudySetSchema = createModelStudySetSchema({
  flashcardMin: 0,
  flashcardMax: STUDY_SET_LIMITS.maxTargetCount,
  quizQuestionMin: 0,
  quizQuestionMax: STUDY_SET_LIMITS.maxTargetCount
});

export const AssistantIntentSchema = z.enum(["greeting", "unsupported"]);

export const createModelGenerationEnvelopeSchema = (limits: ModelArrayLimits) => {
  const resultSchema = z.discriminatedUnion("kind", [
    z
      .object({
        kind: z.literal("study_set"),
        studySet: createModelStudySetSchema(limits)
      })
      .strict(),
    z
      .object({
        kind: z.literal("message"),
        intent: AssistantIntentSchema
      })
      .strict()
  ]);

  return z
    .object({
      result: resultSchema
    })
    .strict();
};

export const ModelGenerationResultSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("study_set"), studySet: ModelStudySetSchema }).strict(),
  z.object({ kind: z.literal("message"), intent: AssistantIntentSchema }).strict()
]);

// The object wrapper keeps the root compatible with strict structured-output providers.
export const ModelGenerationEnvelopeSchema = z.object({ result: ModelGenerationResultSchema }).strict();

export const FlashcardSchema = z
  .object({
    id: z.string().min(1),
    front: z.string().min(1).max(STUDY_SET_LIMITS.flashcardTextMaxLength),
    back: z.string().min(1).max(STUDY_SET_LIMITS.flashcardTextMaxLength)
  })
  .strict();

export const QuizOptionSchema = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1).max(STUDY_SET_LIMITS.optionMaxLength)
  })
  .strict();

export const QuizQuestionSchema = z
  .object({
    id: z.string().min(1),
    prompt: z.string().min(1).max(STUDY_SET_LIMITS.questionMaxLength),
    options: z.array(QuizOptionSchema).length(STUDY_SET_LIMITS.quizOptionCount),
    correctOptionId: z.string().min(1),
    explanation: z.string().min(1).max(STUDY_SET_LIMITS.explanationMaxLength)
  })
  .strict()
  .superRefine((question, context) => {
    const optionIds = new Set(question.options.map((option) => option.id));

    if (!optionIds.has(question.correctOptionId)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["correctOptionId"],
        message: "correctOptionId must reference one of the question options"
      });
    }

    if (optionIds.size !== question.options.length) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["options"],
        message: "Option ids must be unique"
      });
    }
  });

export const GenerationProgressSchema = z
  .object({
    targetFlashcardCount: z.number().int().min(1).max(STUDY_SET_LIMITS.maxTargetCount),
    targetQuizQuestionCount: z.number().int().min(1).max(STUDY_SET_LIMITS.maxTargetCount),
    flashcardCountMode: CountSelectionModeSchema,
    quizQuestionCountMode: CountSelectionModeSchema
  })
  .strict();

export const StudySetSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1).max(STUDY_SET_LIMITS.titleMaxLength),
    sourceSummary: z.string().min(1).max(STUDY_SET_LIMITS.summaryMaxLength),
    flashcards: z.array(FlashcardSchema).min(1).max(STUDY_SET_LIMITS.maxTargetCount),
    quizQuestions: z.array(QuizQuestionSchema).min(1).max(STUDY_SET_LIMITS.maxTargetCount),
    generation: GenerationProgressSchema.default({
      targetFlashcardCount: 5,
      targetQuizQuestionCount: 5,
      flashcardCountMode: "automatic",
      quizQuestionCountMode: "automatic"
    })
  })
  .strict()
  .superRefine((studySet, context) => {
    if (studySet.flashcards.length > studySet.generation.targetFlashcardCount) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["generation", "targetFlashcardCount"],
        message: "Flashcard target cannot be lower than the generated count"
      });
    }

    if (studySet.quizQuestions.length > studySet.generation.targetQuizQuestionCount) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["generation", "targetQuizQuestionCount"],
        message: "Quiz target cannot be lower than the generated count"
      });
    }
  });

export const AssistantMessageSchema = z
  .object({
    kind: z.literal("message"),
    intent: AssistantIntentSchema,
    title: z.string().min(1).max(80),
    message: z.string().min(1).max(300),
    suggestions: z.array(z.string().min(1).max(80)).length(3)
  })
  .strict();

export const StudyGenerationResultSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("study_set"),
      studySet: StudySetSchema
    })
    .strict(),
  AssistantMessageSchema
]);

export type ModelStudySet = z.infer<typeof ModelStudySetSchema>;
export type ModelGenerationResult = z.infer<typeof ModelGenerationResultSchema>;
export type StudySet = z.infer<typeof StudySetSchema>;
export type GenerationProgress = z.infer<typeof GenerationProgressSchema>;
export type AssistantMessage = z.infer<typeof AssistantMessageSchema>;
export type StudyGenerationResult = z.infer<typeof StudyGenerationResultSchema>;
export type Flashcard = z.infer<typeof FlashcardSchema>;
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;
export type QuizOption = z.infer<typeof QuizOptionSchema>;

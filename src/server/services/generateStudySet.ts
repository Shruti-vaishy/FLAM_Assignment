import { randomUUID } from "node:crypto";

import {
  AssistantMessageSchema,
  ModelGenerationEnvelopeSchema,
  STUDY_SET_LIMITS,
  StudyGenerationResultSchema,
  StudySetSchema
} from "../../shared/studySetSchema";
import { serverConfig } from "../lib/config";
import { appErrors, ModelOutputError, toAppError } from "../lib/errors";
import { logger } from "../lib/logger";
import { createLinkedTimeoutSignal, sleep } from "../lib/timeout";

import { createModelGateway } from "./modelGatewayFactory";
import { getModelArrayLimits } from "./modelGateway";

import type { ModelGateway, StudyGenerationOperation } from "./modelGateway";
import type {
  AssistantMessage,
  GenerationProgress,
  ModelGenerationResult,
  ModelStudySet,
  StudyGenerationResult,
  StudySet
} from "../../shared/studySetSchema";
import type { AppError } from "../lib/errors";
import type { z } from "zod";

const MAX_MODEL_ATTEMPTS = 2;
const TRANSIENT_RETRY_DELAY_MS = 350;

export type GenerateStudySetResult = {
  data: StudyGenerationResult;
  attempts: number;
};

type GenerateStudySetOptions = {
  gateway?: ModelGateway;
  signal?: AbortSignal;
  clientRequestId?: string;
  existingStudySet?: StudySet;
  refinementInstruction?: string;
  operation?: StudyGenerationOperation;
};

const trimField = (value: string): string => value.trim().replace(/\s+/g, " ");

const ASSISTANT_MESSAGES: Record<AssistantMessage["intent"], Omit<AssistantMessage, "kind" | "intent">> = {
  greeting: {
    title: "Hello",
    message: "What would you like to study? Enter a topic or paste your notes, and I will create practice material.",
    suggestions: ["React hooks", "Photosynthesis", "World War II"]
  },
  unsupported: {
    title: "Study topics only",
    message: "I am a study assistant. I can turn a learning topic or your notes into flashcards and a quiz.",
    suggestions: ["React hooks", "Cell division", "The French Revolution"]
  }
};

const SIMPLE_GREETINGS = new Set([
  "hello",
  "hi",
  "hey",
  "hey there",
  "hi there",
  "good morning",
  "good afternoon",
  "good evening",
  "yo"
]);

const isSimpleGreeting = (value: string): boolean =>
  SIMPLE_GREETINGS.has(value.trim().toLocaleLowerCase().replace(/[.!?,]+$/g, "").replace(/\s+/g, " "));

export const createAssistantMessage = (intent: AssistantMessage["intent"]): AssistantMessage => {
  const parsed = AssistantMessageSchema.safeParse({ kind: "message", intent, ...ASSISTANT_MESSAGES[intent] });

  if (!parsed.success) {
    throw appErrors.internal("The assistant message configuration is invalid.", parsed.error);
  }

  return parsed.data;
};

const zodIssueSummary = (error: z.ZodError): string =>
  error.issues
    .slice(0, 4)
    .map((issue) => {
      const path = issue.path.length ? issue.path.join(".") : "root";
      return `${path}: ${issue.message}`;
    })
    .join("; ");

const parseDomainStudySet = (value: unknown): StudySet => {
  const parsed = StudySetSchema.safeParse(value);

  if (!parsed.success) {
    throw new ModelOutputError(
      "Normalized model output failed domain validation.",
      zodIssueSummary(parsed.error)
    );
  }

  return parsed.data;
};

const ensureUniqueNormalizedStrings = (values: string[], label: string): void => {
  const normalized = values.map((value) => value.trim().toLocaleLowerCase());
  const unique = new Set(normalized);

  if (unique.size !== values.length) {
    throw new ModelOutputError(`${label} must be unique.`);
  }
};

const sameGenerationPlan = (
  left: GenerationProgress,
  right: GenerationProgress
): boolean =>
  left.targetFlashcardCount === right.targetFlashcardCount &&
  left.targetQuizQuestionCount === right.targetQuizQuestionCount &&
  left.flashcardCountMode === right.flashcardCountMode &&
  left.quizQuestionCountMode === right.quizQuestionCountMode;

const validateAutomaticTargets = (generation: GenerationProgress): void => {
  if (
    generation.flashcardCountMode === "automatic" &&
    (generation.targetFlashcardCount < STUDY_SET_LIMITS.automaticFlashcardMin ||
      generation.targetFlashcardCount > STUDY_SET_LIMITS.automaticFlashcardMax)
  ) {
    throw new ModelOutputError(
      `Automatic flashcard targets must be between ${STUDY_SET_LIMITS.automaticFlashcardMin} and ${STUDY_SET_LIMITS.automaticFlashcardMax}.`
    );
  }

  if (
    generation.quizQuestionCountMode === "automatic" &&
    (generation.targetQuizQuestionCount < STUDY_SET_LIMITS.automaticQuizMin ||
      generation.targetQuizQuestionCount > STUDY_SET_LIMITS.automaticQuizMax)
  ) {
    throw new ModelOutputError(
      `Automatic quiz targets must be between ${STUDY_SET_LIMITS.automaticQuizMin} and ${STUDY_SET_LIMITS.automaticQuizMax}.`
    );
  }
};

type NormalizedStudyBatch = Pick<StudySet, "title" | "sourceSummary" | "flashcards" | "quizQuestions">;

const normalizeModelStudyBatch = (
  modelStudySet: ModelStudySet,
  flashcardOffset = 0,
  quizQuestionOffset = 0
): NormalizedStudyBatch => {
  ensureUniqueNormalizedStrings(
    modelStudySet.flashcards.map((card) => card.front),
    "Flashcard fronts"
  );
  ensureUniqueNormalizedStrings(
    modelStudySet.quizQuestions.map((question) => question.prompt),
    "Quiz question prompts"
  );

  return {
    title: trimField(modelStudySet.title),
    sourceSummary: trimField(modelStudySet.sourceSummary),
    flashcards: modelStudySet.flashcards.map((card, index) => ({
      id: `card-${flashcardOffset + index + 1}`,
      front: trimField(card.front),
      back: trimField(card.back)
    })),
    quizQuestions: modelStudySet.quizQuestions.map((question, questionIndex) => {
      ensureUniqueNormalizedStrings(
        question.options,
        `Options for question ${quizQuestionOffset + questionIndex + 1}`
      );

      const questionId = `question-${quizQuestionOffset + questionIndex + 1}`;
      const options = question.options.map((label, optionIndex) => ({
        id: `${questionId}-option-${optionIndex + 1}`,
        label: trimField(label)
      }));

      return {
        id: questionId,
        prompt: trimField(question.prompt),
        options,
        correctOptionId: options[question.correctOptionIndex].id,
        explanation: trimField(question.explanation)
      };
    })
  };
};

export const normalizeModelStudySet = (modelStudySet: ModelStudySet): StudySet => {
  const batch = normalizeModelStudyBatch(modelStudySet);
  const normalized: StudySet = {
    id: randomUUID(),
    ...batch,
    generation: modelStudySet.generationPlan
  };

  return parseDomainStudySet(normalized);
};

const parseModelOutput = (rawOutput: unknown): ModelGenerationResult => {
  const parsed = ModelGenerationEnvelopeSchema.safeParse(rawOutput);

  if (!parsed.success) {
    throw new ModelOutputError("Model output failed schema validation.", zodIssueSummary(parsed.error));
  }

  return parsed.data.result;
};

const normalizeModelResult = (
  modelResult: ModelGenerationResult,
  operation: StudyGenerationOperation,
  existingStudySet?: StudySet
): StudyGenerationResult => {
  if (modelResult.kind === "message") {
    if (operation !== "generate") {
      throw new ModelOutputError("Only a new generation may return an assistant message.");
    }

    return createAssistantMessage(modelResult.intent);
  }

  const modelStudySet = modelResult.studySet;
  let studySet: StudySet;

  if (operation === "generate") {
    validateAutomaticTargets(modelStudySet.generationPlan);

    const expectedFlashcards = Math.min(
      modelStudySet.generationPlan.targetFlashcardCount,
      STUDY_SET_LIMITS.flashcardBatchMax
    );
    const expectedQuizQuestions = Math.min(
      modelStudySet.generationPlan.targetQuizQuestionCount,
      STUDY_SET_LIMITS.quizBatchMax
    );

    if (
      modelStudySet.flashcards.length !== expectedFlashcards ||
      modelStudySet.quizQuestions.length !== expectedQuizQuestions
    ) {
      throw new ModelOutputError(
        `The first batch must contain ${expectedFlashcards} flashcards and ${expectedQuizQuestions} quiz questions.`
      );
    }

    studySet = normalizeModelStudySet(modelStudySet);
  } else {
    if (!existingStudySet) {
      throw appErrors.internal("An existing study set is required for this operation.");
    }

    if (!sameGenerationPlan(modelStudySet.generationPlan, existingStudySet.generation)) {
      throw new ModelOutputError("The model changed the existing generation targets.");
    }

    const limits = getModelArrayLimits({
      operation,
      sourceText: "",
      existingStudySet,
      refinementInstruction: operation === "refine" ? "refine" : undefined
    });

    if (
      modelStudySet.flashcards.length !== limits.flashcardMin ||
      modelStudySet.quizQuestions.length !== limits.quizQuestionMin
    ) {
      throw new ModelOutputError(
        `This ${operation} result must contain ${limits.flashcardMin} flashcards and ${limits.quizQuestionMin} quiz questions.`
      );
    }

    const batch = normalizeModelStudyBatch(
      modelStudySet,
      operation === "continue" ? existingStudySet.flashcards.length : 0,
      operation === "continue" ? existingStudySet.quizQuestions.length : 0
    );

    if (operation === "continue") {
      ensureUniqueNormalizedStrings(
        [...existingStudySet.flashcards.map((card) => card.front), ...batch.flashcards.map((card) => card.front)],
        "Flashcard fronts across continuation batches"
      );
      ensureUniqueNormalizedStrings(
        [
          ...existingStudySet.quizQuestions.map((question) => question.prompt),
          ...batch.quizQuestions.map((question) => question.prompt)
        ],
        "Quiz question prompts across continuation batches"
      );

      studySet = parseDomainStudySet({
        id: randomUUID(),
        title: existingStudySet.title,
        sourceSummary: existingStudySet.sourceSummary,
        flashcards: [...existingStudySet.flashcards, ...batch.flashcards],
        quizQuestions: [...existingStudySet.quizQuestions, ...batch.quizQuestions],
        generation: existingStudySet.generation
      });
    } else {
      studySet = parseDomainStudySet({
        id: randomUUID(),
        ...batch,
        generation: existingStudySet.generation
      });
    }
  }

  const result: StudyGenerationResult = { kind: "study_set", studySet };
  const parsed = StudyGenerationResultSchema.safeParse(result);

  if (!parsed.success) {
    throw new ModelOutputError("Normalized model output failed result validation.", zodIssueSummary(parsed.error));
  }

  return parsed.data;
};

const shouldRetry = (error: AppError, attempt: number): boolean => {
  if (attempt >= MAX_MODEL_ATTEMPTS) {
    return false;
  }

  return error.code === "AI_BAD_OUTPUT" || error.code === "AI_RATE_LIMITED" || error.code === "AI_UNAVAILABLE";
};

export const generateStudySet = async (
  sourceText: string,
  options: GenerateStudySetOptions = {}
): Promise<GenerateStudySetResult> => {
  const operation: StudyGenerationOperation =
    options.operation ??
    (options.existingStudySet && options.refinementInstruction ? "refine" : "generate");

  if (operation === "generate" && !options.existingStudySet && isSimpleGreeting(sourceText)) {
    return { data: createAssistantMessage("greeting"), attempts: 1 };
  }

  if (operation === "continue" && options.existingStudySet) {
    const limits = getModelArrayLimits({ operation, sourceText, existingStudySet: options.existingStudySet });

    if (limits.flashcardMax === 0 && limits.quizQuestionMax === 0) {
      throw appErrors.validation("This study set is already complete.");
    }
  }

  const gateway = options.gateway ?? createModelGateway();
  let retryReason: string | undefined;
  let lastError: AppError | undefined;

  for (let attempt = 1; attempt <= MAX_MODEL_ATTEMPTS; attempt += 1) {
    const timeout = createLinkedTimeoutSignal(serverConfig.modelTimeoutMs, options.signal);
    const startedAt = Date.now();

    try {
      const rawOutput = await gateway.generateStudySet({
        operation,
        sourceText,
        existingStudySet: options.existingStudySet,
        refinementInstruction: options.refinementInstruction,
        retryReason,
        signal: timeout.signal
      });
      const modelResult = parseModelOutput(rawOutput);
      const data = normalizeModelResult(modelResult, operation, options.existingStudySet);

      logger.info("study response generated", {
        requestId: options.clientRequestId,
        attempt,
        kind: data.kind,
        durationMs: Date.now() - startedAt
      });

      return {
        data,
        attempts: attempt
      };
    } catch (error) {
      const mappedError = timeout.timedOut() ? appErrors.timeout(undefined, error) : toAppError(error);
      lastError = mappedError;

      logger.warn("study set generation attempt failed", {
        requestId: options.clientRequestId,
        attempt,
        code: mappedError.code,
        durationMs: Date.now() - startedAt
      });

      if (!shouldRetry(mappedError, attempt) || options.signal?.aborted) {
        throw mappedError;
      }

      retryReason =
        mappedError.cause instanceof ModelOutputError
          ? mappedError.cause.details ?? mappedError.cause.message
          : mappedError.message;

      if (mappedError.code !== "AI_BAD_OUTPUT") {
        await sleep(TRANSIENT_RETRY_DELAY_MS, options.signal);
      }
    } finally {
      timeout.clear();
    }
  }

  throw lastError ?? appErrors.unavailable();
};

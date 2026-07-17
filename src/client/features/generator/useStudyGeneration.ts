import { useCallback, useEffect, useReducer, useRef } from "react";

import { REFINEMENT_LIMITS, STUDY_SET_LIMITS } from "../../../shared/studySetSchema";
import { ClientApiError, isAbortError } from "../../lib/api/apiErrors";
import {
  continueStudySetApi,
  generateStudySetApi,
  refineStudySetApi
} from "../../lib/api/generateStudySet";
import { createClientId } from "../../lib/id/createClientId";

import type {
  AssistantMessage,
  StudyGenerationResult,
  StudySet
} from "../../../shared/studySetSchema";

const CLIENT_TIMEOUT_MS = 75_000;

export type GenerationError = {
  message: string;
  code: string;
  retryable: boolean;
};

export type StudyOperation =
  | { type: "generate"; sourceText: string }
  | { type: "continue"; sourceText: string; existingStudySet: StudySet }
  | {
      type: "refine";
      sourceText: string;
      existingStudySet: StudySet;
      refinementInstruction: string;
    };

type PreviousResult = {
  previousResult?: StudyGenerationResult;
  previousSource?: string;
};

type GenerationState =
  | { status: "idle" }
  | ({ status: "loading"; requestId: string; operation: StudyOperation } & PreviousResult)
  | {
      status: "success";
      requestId: string;
      sourceSnapshot: string;
      result: StudyGenerationResult;
      flashcardStartIndex?: number;
    }
  | ({ status: "error"; requestId: string; operation: StudyOperation; error: GenerationError } & PreviousResult)
  | ({ status: "cancelled" } & PreviousResult);

type GenerationAction =
  | ({ type: "loading"; requestId: string; operation: StudyOperation } & PreviousResult)
  | {
      type: "success";
      requestId: string;
      sourceSnapshot: string;
      result: StudyGenerationResult;
      flashcardStartIndex?: number;
    }
  | ({ type: "error"; requestId: string; operation: StudyOperation; error: GenerationError } & PreviousResult)
  | ({ type: "cancelled" } & PreviousResult)
  | { type: "reset" };

const initialState: GenerationState = { status: "idle" };

const currentResult = (state: GenerationState): StudyGenerationResult | undefined => {
  if (state.status === "success") {
    return state.result;
  }

  if (state.status === "loading" || state.status === "error" || state.status === "cancelled") {
    return state.previousResult;
  }

  return undefined;
};

const currentData = (state: GenerationState): StudySet | undefined => {
  const result = currentResult(state);
  return result?.kind === "study_set" ? result.studySet : undefined;
};

const currentGuidance = (state: GenerationState): AssistantMessage | undefined => {
  const result = currentResult(state);
  return result?.kind === "message" ? result : undefined;
};

const currentSource = (state: GenerationState): string | undefined => {
  if (state.status === "success") {
    return state.sourceSnapshot;
  }

  if (state.status === "loading" || state.status === "error" || state.status === "cancelled") {
    return state.previousSource;
  }

  return undefined;
};

export const generationReducer = (_state: GenerationState, action: GenerationAction): GenerationState => {
  switch (action.type) {
    case "loading":
      return {
        status: "loading",
        requestId: action.requestId,
        operation: action.operation,
        previousResult: action.previousResult,
        previousSource: action.previousSource
      };
    case "success":
      return {
        status: "success",
        requestId: action.requestId,
        sourceSnapshot: action.sourceSnapshot,
        result: action.result,
        flashcardStartIndex: action.flashcardStartIndex
      };
    case "error":
      return {
        status: "error",
        requestId: action.requestId,
        operation: action.operation,
        error: action.error,
        previousResult: action.previousResult,
        previousSource: action.previousSource
      };
    case "cancelled":
      return {
        status: "cancelled",
        previousResult: action.previousResult,
        previousSource: action.previousSource
      };
    case "reset":
      return initialState;
  }
};

const toGenerationError = (error: unknown): GenerationError => {
  if (error instanceof ClientApiError) {
    return {
      message: error.message,
      code: error.code,
      retryable: error.retryable
    };
  }

  return {
    message: "Something went wrong while generating the study set.",
    code: "INTERNAL_ERROR",
    retryable: true
  };
};

export const validateSourceText = (value: string): string | null => {
  const trimmed = value.trim();

  if (trimmed.length < STUDY_SET_LIMITS.minSourceLength) {
    return "Enter a topic or paste a few notes first.";
  }

  if (trimmed.length > STUDY_SET_LIMITS.maxSourceLength) {
    return `Keep the input under ${STUDY_SET_LIMITS.maxSourceLength.toLocaleString()} characters.`;
  }

  return null;
};

export const validateRefinementInstruction = (value: string): string | null => {
  const trimmed = value.trim();

  if (trimmed.length < REFINEMENT_LIMITS.minInstructionLength) {
    return "Describe what you want to change.";
  }

  if (trimmed.length > REFINEMENT_LIMITS.maxInstructionLength) {
    return `Keep the instruction under ${REFINEMENT_LIMITS.maxInstructionLength} characters.`;
  }

  return null;
};

const validateOperation = (operation: StudyOperation): string | null =>
  operation.type === "refine"
    ? validateRefinementInstruction(operation.refinementInstruction)
    : validateSourceText(operation.sourceText);

type InitialStudyResult = {
  sourceText: string;
  data: StudySet;
};

const createInitialState = (initialResult?: InitialStudyResult): GenerationState =>
  initialResult
    ? {
        status: "success",
        requestId: createClientId(),
        sourceSnapshot: initialResult.sourceText,
        result: { kind: "study_set", studySet: initialResult.data }
      }
    : initialState;

export const useStudyGeneration = (initialResult?: InitialStudyResult) => {
  const [state, dispatch] = useReducer(generationReducer, initialResult, createInitialState);
  const stateRef = useRef(state);
  const latestSequenceRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(
    () => () => {
      abortControllerRef.current?.abort();
    },
    []
  );

  const runOperation = useCallback(async (operation: StudyOperation) => {
    const validationError = validateOperation(operation);
    const previousResult = currentResult(stateRef.current);
    const previousSource = currentSource(stateRef.current);
    const requestId = createClientId();

    if (validationError) {
      dispatch({
        type: "error",
        requestId,
        operation,
        previousResult,
        previousSource,
        error: {
          message: validationError,
          code: "VALIDATION_ERROR",
          retryable: false
        }
      });
      return;
    }

    const sequence = latestSequenceRef.current + 1;
    latestSequenceRef.current = sequence;
    abortControllerRef.current?.abort();

    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      abortController.abort();
    }, CLIENT_TIMEOUT_MS);

    dispatch({ type: "loading", requestId, operation, previousResult, previousSource });

    try {
      const baseInput = {
        sourceText: operation.sourceText.trim(),
        clientRequestId: requestId,
        signal: abortController.signal
      };
      const response =
        operation.type === "generate"
          ? await generateStudySetApi(baseInput)
          : operation.type === "continue"
            ? await continueStudySetApi({
                ...baseInput,
                existingStudySet: operation.existingStudySet
              })
            : await refineStudySetApi({
                ...baseInput,
                existingStudySet: operation.existingStudySet,
                refinementInstruction: operation.refinementInstruction.trim()
              });

      if (sequence !== latestSequenceRef.current) {
        return;
      }

      dispatch({
        type: "success",
        requestId,
        sourceSnapshot: operation.sourceText.trim(),
        result: response.data,
        flashcardStartIndex:
          operation.type === "continue" &&
          response.data.kind === "study_set" &&
          response.data.studySet.flashcards.length > operation.existingStudySet.flashcards.length
            ? operation.existingStudySet.flashcards.length
            : undefined
      });
    } catch (error) {
      if (sequence !== latestSequenceRef.current) {
        return;
      }

      if (isAbortError(error) && !timedOut) {
        dispatch({ type: "cancelled", previousResult, previousSource });
        return;
      }

      dispatch({
        type: "error",
        requestId,
        operation,
        previousResult,
        previousSource,
        error: timedOut
          ? {
              message: "The AI request took too long. Please try again.",
              code: "AI_TIMEOUT",
              retryable: true
            }
          : toGenerationError(error)
      });
    } finally {
      window.clearTimeout(timeoutId);

      if (sequence === latestSequenceRef.current) {
        abortControllerRef.current = null;
      }
    }
  }, []);

  const generate = useCallback(
    (sourceText: string) => runOperation({ type: "generate", sourceText }),
    [runOperation]
  );

  const refine = useCallback(
    (refinementInstruction: string) => {
      const existingStudySet = currentData(stateRef.current);
      const sourceText = currentSource(stateRef.current);

      if (!existingStudySet || !sourceText) {
        return Promise.resolve();
      }

      return runOperation({
        type: "refine",
        sourceText,
        existingStudySet,
        refinementInstruction
      });
    },
    [runOperation]
  );

  const continueGeneration = useCallback(() => {
    const existingStudySet = currentData(stateRef.current);
    const sourceText = currentSource(stateRef.current);

    if (!existingStudySet || !sourceText) {
      return Promise.resolve();
    }

    return runOperation({
      type: "continue",
      sourceText,
      existingStudySet
    });
  }, [runOperation]);

  const cancel = useCallback(() => {
    if (stateRef.current.status !== "loading") {
      return;
    }

    const previousResult = currentResult(stateRef.current);
    const previousSource = currentSource(stateRef.current);
    latestSequenceRef.current += 1;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    dispatch({ type: "cancelled", previousResult, previousSource });
  }, []);

  const retry = useCallback(() => {
    if (stateRef.current.status !== "error" || !stateRef.current.error.retryable) {
      return;
    }

    void runOperation(stateRef.current.operation);
  }, [runOperation]);

  const restore = useCallback((sourceText: string, data: StudySet) => {
    latestSequenceRef.current += 1;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    dispatch({
      type: "success",
      requestId: createClientId(),
      sourceSnapshot: sourceText,
      result: { kind: "study_set", studySet: data }
    });
  }, []);

  const reset = useCallback(() => {
    latestSequenceRef.current += 1;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    dispatch({ type: "reset" });
  }, []);

  return {
    state,
    data: currentData(state),
    guidance: currentGuidance(state),
    sourceSnapshot: currentSource(state),
    flashcardStartIndex: state.status === "success" ? state.flashcardStartIndex : undefined,
    isLoading: state.status === "loading",
    isRefining: state.status === "loading" && state.operation.type === "refine",
    isContinuing: state.status === "loading" && state.operation.type === "continue",
    error: state.status === "error" ? state.error : undefined,
    errorOperation: state.status === "error" ? state.operation.type : undefined,
    generate,
    refine,
    continueGeneration,
    retry,
    cancel,
    restore,
    reset
  };
};

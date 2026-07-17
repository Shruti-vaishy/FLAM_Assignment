import {
  GenerateStudySetErrorResponseSchema,
  GenerateStudySetSuccessResponseSchema
} from "../../../shared/apiSchema";

import { ClientApiError } from "./apiErrors";

import type { GenerateStudySetSuccessResponse } from "../../../shared/apiSchema";
import type { StudySet } from "../../../shared/studySetSchema";

type GenerateStudySetInput = {
  sourceText: string;
  clientRequestId: string;
  signal?: AbortSignal;
};

type RefineStudySetInput = GenerateStudySetInput & {
  existingStudySet: StudySet;
  refinementInstruction: string;
};

type ContinueStudySetInput = GenerateStudySetInput & {
  existingStudySet: StudySet;
};

const parseJsonResponse = async (response: Response): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    throw new ClientApiError("The server returned a response this app could not read.", {
      code: "INTERNAL_ERROR",
      retryable: false,
      status: response.status
    });
  }
};

const requestStudySet = async (
  endpoint: "generate" | "refine" | "continue",
  input: GenerateStudySetInput,
  body: Record<string, unknown>
): Promise<GenerateStudySetSuccessResponse> => {
  const response = await fetch(`/api/study-sets/${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body),
    signal: input.signal
  });

  const payload = await parseJsonResponse(response);

  if (!response.ok) {
    const parsedError = GenerateStudySetErrorResponseSchema.safeParse(payload);

    if (!parsedError.success) {
      throw new ClientApiError("The server returned an invalid error response.", {
        code: "INTERNAL_ERROR",
        retryable: false,
        status: response.status
      });
    }

    throw new ClientApiError(parsedError.data.error.message, {
      code: parsedError.data.error.code,
      retryable: parsedError.data.error.retryable,
      status: response.status
    });
  }

  const parsedSuccess = GenerateStudySetSuccessResponseSchema.safeParse(payload);

  if (!parsedSuccess.success) {
    throw new ClientApiError("The server returned study data this app could not use.", {
      code: "AI_BAD_OUTPUT",
      retryable: true,
      status: response.status
    });
  }

  if (parsedSuccess.data.meta.clientRequestId !== input.clientRequestId) {
    throw new ClientApiError("The server response did not match the latest request.", {
      code: "INTERNAL_ERROR",
      retryable: true,
      status: response.status
    });
  }

  return parsedSuccess.data;
};

export const generateStudySetApi = (input: GenerateStudySetInput): Promise<GenerateStudySetSuccessResponse> =>
  requestStudySet("generate", input, {
    sourceText: input.sourceText,
    clientRequestId: input.clientRequestId
  });

export const refineStudySetApi = (input: RefineStudySetInput): Promise<GenerateStudySetSuccessResponse> =>
  requestStudySet("refine", input, {
    sourceText: input.sourceText,
    existingStudySet: input.existingStudySet,
    refinementInstruction: input.refinementInstruction,
    clientRequestId: input.clientRequestId
  });

export const continueStudySetApi = (
  input: ContinueStudySetInput
): Promise<GenerateStudySetSuccessResponse> =>
  requestStudySet("continue", input, {
    sourceText: input.sourceText,
    existingStudySet: input.existingStudySet,
    clientRequestId: input.clientRequestId
  });

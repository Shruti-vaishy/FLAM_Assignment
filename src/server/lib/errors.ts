import type { ApiErrorCode } from "../../shared/apiSchema";

type AppErrorOptions = {
  code: ApiErrorCode;
  message: string;
  status: number;
  retryable: boolean;
  cause?: unknown;
};

export class AppError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly retryable: boolean;
  override readonly cause?: unknown;

  constructor(options: AppErrorOptions) {
    super(options.message);
    this.name = "AppError";
    this.code = options.code;
    this.status = options.status;
    this.retryable = options.retryable;
    this.cause = options.cause;
  }
}

export class ModelOutputError extends Error {
  constructor(message: string, readonly details?: string) {
    super(message);
    this.name = "ModelOutputError";
  }
}

export const appErrors = {
  validation(message = "The request is invalid.", cause?: unknown) {
    return new AppError({
      code: "VALIDATION_ERROR",
      message,
      status: 400,
      retryable: false,
      cause
    });
  },
  configuration(message = "The server is missing required AI configuration.", cause?: unknown) {
    return new AppError({
      code: "CONFIGURATION_ERROR",
      message,
      status: 500,
      retryable: false,
      cause
    });
  },
  timeout(message = "The AI request took too long. Please try again.", cause?: unknown) {
    return new AppError({
      code: "AI_TIMEOUT",
      message,
      status: 504,
      retryable: true,
      cause
    });
  },
  rateLimited(message = "The AI provider is rate limited. Please retry shortly.", cause?: unknown) {
    return new AppError({
      code: "AI_RATE_LIMITED",
      message,
      status: 429,
      retryable: true,
      cause
    });
  },
  unavailable(message = "The AI provider is unavailable. Please retry.", cause?: unknown) {
    return new AppError({
      code: "AI_UNAVAILABLE",
      message,
      status: 502,
      retryable: true,
      cause
    });
  },
  badOutput(message = "The model returned data this app could not use.", cause?: unknown) {
    return new AppError({
      code: "AI_BAD_OUTPUT",
      message,
      status: 422,
      retryable: true,
      cause
    });
  },
  internal(message = "Something went wrong on the server.", cause?: unknown) {
    return new AppError({
      code: "INTERNAL_ERROR",
      message,
      status: 500,
      retryable: false,
      cause
    });
  }
};

export const isProviderStatusError = (error: unknown): error is { status: number } =>
  typeof error === "object" &&
  error !== null &&
  "status" in error &&
  typeof (error as { status?: unknown }).status === "number";

export const toAppError = (error: unknown): AppError => {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof ModelOutputError) {
    return appErrors.badOutput(undefined, error);
  }

  if (isProviderStatusError(error)) {
    if (error.status === 401 || error.status === 403) {
      return appErrors.configuration("The AI provider rejected the configured API key.", error);
    }

    if (error.status === 429) {
      return appErrors.rateLimited(undefined, error);
    }

    if (error.status === 404) {
      return appErrors.configuration("The configured AI model is unavailable. Check GEMINI_MODEL or OPENAI_MODEL.", error);
    }

    if (error.status >= 500) {
      return appErrors.unavailable(undefined, error);
    }
  }

  if (error instanceof Error && error.name === "AbortError") {
    return appErrors.timeout(undefined, error);
  }

  return appErrors.internal(undefined, error);
};

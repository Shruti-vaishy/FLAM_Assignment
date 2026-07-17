import type { ApiErrorCode } from "../../../shared/apiSchema";

export class ClientApiError extends Error {
  readonly code: ApiErrorCode;
  readonly retryable: boolean;
  readonly status?: number;

  constructor(message: string, options: { code: ApiErrorCode; retryable: boolean; status?: number }) {
    super(message);
    this.name = "ClientApiError";
    this.code = options.code;
    this.retryable = options.retryable;
    this.status = options.status;
  }
}

export const isAbortError = (error: unknown): boolean =>
  error instanceof DOMException ? error.name === "AbortError" : error instanceof Error && error.name === "AbortError";

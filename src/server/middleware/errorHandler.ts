import type { NextFunction, Request, Response } from "express";

import { GenerateStudySetErrorResponseSchema } from "../../shared/apiSchema";
import { toAppError } from "../lib/errors";
import { logger } from "../lib/logger";

const readClientRequestId = (request: Request): string | undefined => {
  const body = request.body as { clientRequestId?: unknown } | undefined;
  return typeof body?.clientRequestId === "string" ? body.clientRequestId : undefined;
};

export const errorHandler = (
  error: unknown,
  request: Request,
  response: Response,
  next: NextFunction
): void => {
  if (response.headersSent) {
    next(error);
    return;
  }

  const appError = toAppError(error);
  const clientRequestId = readClientRequestId(request);
  const body = {
    error: {
      code: appError.code,
      message: appError.message,
      retryable: appError.retryable
    },
    meta: {
      clientRequestId
    }
  };

  const parsed = GenerateStudySetErrorResponseSchema.safeParse(body);

  logger.error("request failed", {
    path: request.path,
    code: appError.code,
    status: appError.status,
    requestId: clientRequestId
  });

  if (!parsed.success) {
    response.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong on the server.",
        retryable: false
      },
      meta: {}
    });
    return;
  }

  response.status(appError.status).json(parsed.data);
};

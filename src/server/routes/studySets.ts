import { Router } from "express";

import {
  ContinueStudySetRequestSchema,
  GenerateStudySetRequestSchema,
  GenerateStudySetSuccessResponseSchema,
  RefineStudySetRequestSchema
} from "../../shared/apiSchema";
import { appErrors } from "../lib/errors";
import { generateStudySet } from "../services/generateStudySet";

import type { NextFunction, Response } from "express";
import type { StudySet } from "../../shared/studySetSchema";
import type { StudyGenerationOperation } from "../services/modelGateway";

export const studySetsRouter = Router();

type RunGenerationInput = {
  sourceText: string;
  clientRequestId: string;
  existingStudySet?: StudySet;
  refinementInstruction?: string;
  operation?: StudyGenerationOperation;
};

const runGeneration = async (
  response: Response,
  next: NextFunction,
  input: RunGenerationInput
) => {
  const abortController = new AbortController();
  const abortOnDisconnect = () => {
    if (!response.writableEnded) {
      abortController.abort(new Error("Client disconnected"));
    }
  };

  response.on("close", abortOnDisconnect);

  try {
    const result = await generateStudySet(input.sourceText, {
      clientRequestId: input.clientRequestId,
      signal: abortController.signal,
      existingStudySet: input.existingStudySet,
      refinementInstruction: input.refinementInstruction,
      operation: input.operation
    });

    const body = {
      data: result.data,
      meta: {
        clientRequestId: input.clientRequestId,
        attempts: result.attempts
      }
    };

    const parsedResponse = GenerateStudySetSuccessResponseSchema.safeParse(body);

    if (!parsedResponse.success) {
      next(appErrors.internal("The server generated an invalid response.", parsedResponse.error));
      return;
    }

    response.json(parsedResponse.data);
  } catch (error) {
    next(error);
  } finally {
    response.off("close", abortOnDisconnect);
  }
};

studySetsRouter.post("/generate", (request, response, next) => {
  const parsedRequest = GenerateStudySetRequestSchema.safeParse(request.body);

  if (!parsedRequest.success) {
    next(appErrors.validation("Please enter a topic or notes before generating.", parsedRequest.error));
    return;
  }

  void runGeneration(response, next, parsedRequest.data);
});

studySetsRouter.post("/refine", (request, response, next) => {
  const parsedRequest = RefineStudySetRequestSchema.safeParse(request.body);

  if (!parsedRequest.success) {
    next(appErrors.validation("Please enter a valid refinement instruction.", parsedRequest.error));
    return;
  }

  void runGeneration(response, next, { ...parsedRequest.data, operation: "refine" });
});

studySetsRouter.post("/continue", (request, response, next) => {
  const parsedRequest = ContinueStudySetRequestSchema.safeParse(request.body);

  if (!parsedRequest.success) {
    next(appErrors.validation("Please provide a valid study set to continue.", parsedRequest.error));
    return;
  }

  void runGeneration(response, next, { ...parsedRequest.data, operation: "continue" });
});

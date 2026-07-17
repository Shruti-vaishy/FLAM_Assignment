import { z } from "zod";

import {
  REFINEMENT_LIMITS,
  STUDY_SET_LIMITS,
  StudyGenerationResultSchema,
  StudySetSchema
} from "./studySetSchema";

const SourceTextSchema = z
  .string()
  .trim()
  .min(STUDY_SET_LIMITS.minSourceLength)
  .max(STUDY_SET_LIMITS.maxSourceLength);

export const GenerateStudySetRequestSchema = z
  .object({
    sourceText: SourceTextSchema,
    clientRequestId: z.string().uuid()
  })
  .strict();

export const RefineStudySetRequestSchema = z
  .object({
    sourceText: SourceTextSchema,
    existingStudySet: StudySetSchema,
    refinementInstruction: z
      .string()
      .trim()
      .min(REFINEMENT_LIMITS.minInstructionLength)
      .max(REFINEMENT_LIMITS.maxInstructionLength),
    clientRequestId: z.string().uuid()
  })
  .strict();

export const ContinueStudySetRequestSchema = z
  .object({
    sourceText: SourceTextSchema,
    existingStudySet: StudySetSchema,
    clientRequestId: z.string().uuid()
  })
  .strict();

export const ApiErrorCodeSchema = z.enum([
  "VALIDATION_ERROR",
  "CONFIGURATION_ERROR",
  "AI_TIMEOUT",
  "AI_RATE_LIMITED",
  "AI_UNAVAILABLE",
  "AI_BAD_OUTPUT",
  "INTERNAL_ERROR"
]);

export const ApiErrorBodySchema = z
  .object({
    code: ApiErrorCodeSchema,
    message: z.string().min(1),
    retryable: z.boolean()
  })
  .strict();

export const ApiMetaSchema = z
  .object({
    clientRequestId: z.string().uuid().optional(),
    attempts: z.number().int().positive().optional()
  })
  .strict();

export const GenerateStudySetSuccessResponseSchema = z
  .object({
    data: StudyGenerationResultSchema,
    meta: ApiMetaSchema
  })
  .strict();

export const GenerateStudySetErrorResponseSchema = z
  .object({
    error: ApiErrorBodySchema,
    meta: ApiMetaSchema
  })
  .strict();

export const GenerateStudySetApiResponseSchema = z.union([
  GenerateStudySetSuccessResponseSchema,
  GenerateStudySetErrorResponseSchema
]);

export type GenerateStudySetRequest = z.infer<typeof GenerateStudySetRequestSchema>;
export type RefineStudySetRequest = z.infer<typeof RefineStudySetRequestSchema>;
export type ContinueStudySetRequest = z.infer<typeof ContinueStudySetRequestSchema>;
export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>;
export type ApiErrorBody = z.infer<typeof ApiErrorBodySchema>;
export type GenerateStudySetSuccessResponse = z.infer<typeof GenerateStudySetSuccessResponseSchema>;
export type GenerateStudySetErrorResponse = z.infer<typeof GenerateStudySetErrorResponseSchema>;
export type GenerateStudySetApiResponse = z.infer<typeof GenerateStudySetApiResponseSchema>;

import { z } from "zod";

import { STUDY_SET_LIMITS, StudySetSchema } from "./studySetSchema";

export const SESSION_STORAGE_VERSION = 2 as const;
export const MAX_SAVED_SESSIONS = 8;

export const SavedStudySessionSchema = z
  .object({
    id: z.string().uuid(),
    sourceText: z
      .string()
      .min(STUDY_SET_LIMITS.minSourceLength)
      .max(STUDY_SET_LIMITS.maxSourceLength),
    studySet: StudySetSchema,
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime()
  })
  .strict();

export const SavedSessionEnvelopeSchema = z
  .object({
    version: z.literal(SESSION_STORAGE_VERSION),
    sessions: z.array(SavedStudySessionSchema).max(MAX_SAVED_SESSIONS)
  })
  .strict();

export const LegacySavedSessionEnvelopeSchema = z
  .object({
    version: z.literal(1),
    sessions: z.array(SavedStudySessionSchema).max(MAX_SAVED_SESSIONS)
  })
  .strict();

export type SavedStudySession = z.infer<typeof SavedStudySessionSchema>;
export type SavedSessionEnvelope = z.infer<typeof SavedSessionEnvelopeSchema>;

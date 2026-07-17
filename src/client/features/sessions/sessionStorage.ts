import {
  MAX_SAVED_SESSIONS,
  LegacySavedSessionEnvelopeSchema,
  SavedSessionEnvelopeSchema,
  SESSION_STORAGE_VERSION
} from "../../../shared/sessionSchema";
import { createClientId } from "../../lib/id/createClientId";

import type { SavedStudySession } from "../../../shared/sessionSchema";
import type { StudySet } from "../../../shared/studySetSchema";

export const SESSION_STORAGE_KEY = "flam-study-assistant.sessions.v2";
const LEGACY_SESSION_STORAGE_KEY = "flam-study-assistant.sessions.v1";

type SessionDraft = {
  id?: string;
  sourceText: string;
  studySet: StudySet;
};

export const readSavedSessions = (storage: Pick<Storage, "getItem">): SavedStudySession[] => {
  const rawValue = storage.getItem(SESSION_STORAGE_KEY) ?? storage.getItem(LEGACY_SESSION_STORAGE_KEY);

  if (!rawValue) {
    return [];
  }

  try {
    const value: unknown = JSON.parse(rawValue);
    const parsed = SavedSessionEnvelopeSchema.safeParse(value);

    if (parsed.success) {
      return parsed.data.sessions;
    }

    const legacy = LegacySavedSessionEnvelopeSchema.safeParse(value);
    return legacy.success ? legacy.data.sessions : [];
  } catch {
    return [];
  }
};

export const writeSavedSessions = (
  storage: Pick<Storage, "setItem">,
  sessions: SavedStudySession[]
): void => {
  const envelope = SavedSessionEnvelopeSchema.parse({
    version: SESSION_STORAGE_VERSION,
    sessions
  });

  storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(envelope));
};

export const upsertSavedSession = (
  sessions: SavedStudySession[],
  draft: SessionDraft,
  now = new Date(),
  createId: () => string = createClientId
): { sessions: SavedStudySession[]; savedSession: SavedStudySession } => {
  const existing = draft.id ? sessions.find((session) => session.id === draft.id) : undefined;
  const timestamp = now.toISOString();
  const savedSession: SavedStudySession = {
    id: existing?.id ?? createId(),
    sourceText: draft.sourceText.trim(),
    studySet: draft.studySet,
    createdAt: existing?.createdAt ?? timestamp,
    updatedAt: timestamp
  };

  const nextSessions = [savedSession, ...sessions.filter((session) => session.id !== savedSession.id)]
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .slice(0, MAX_SAVED_SESSIONS);

  return { sessions: nextSessions, savedSession };
};

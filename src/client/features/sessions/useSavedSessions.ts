import { useCallback, useState } from "react";

import { readSavedSessions, upsertSavedSession, writeSavedSessions } from "./sessionStorage";

import type { SavedStudySession } from "../../../shared/sessionSchema";
import type { StudySet } from "../../../shared/studySetSchema";

type SaveSessionInput = {
  id?: string;
  sourceText: string;
  studySet: StudySet;
};

const getBrowserStorage = (): Storage | null => {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export const useSavedSessions = () => {
  const [sessions, setSessions] = useState<SavedStudySession[]>(() => {
    const storage = getBrowserStorage();
    return storage ? readSavedSessions(storage) : [];
  });
  const [storageError, setStorageError] = useState<string>();

  const persist = useCallback((nextSessions: SavedStudySession[]) => {
    const storage = getBrowserStorage();

    if (!storage) {
      return;
    }

    try {
      writeSavedSessions(storage, nextSessions);
      setStorageError(undefined);
    } catch {
      setStorageError("This browser could not persist the session. It will remain available until this tab closes.");
    }
  }, []);

  const save = useCallback((input: SaveSessionInput): SavedStudySession => {
    const result = upsertSavedSession(sessions, input);
    persist(result.sessions);
    setSessions(result.sessions);
    return result.savedSession;
  }, [persist, sessions]);

  const remove = useCallback((sessionId: string) => {
    setSessions((currentSessions) => {
      const nextSessions = currentSessions.filter((session) => session.id !== sessionId);
      persist(nextSessions);
      return nextSessions;
    });
  }, [persist]);

  return { sessions, storageError, save, remove };
};

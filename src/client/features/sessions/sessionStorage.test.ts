import { describe, expect, it } from "vitest";

import { MAX_SAVED_SESSIONS } from "../../../shared/sessionSchema";
import {
  readSavedSessions,
  SESSION_STORAGE_KEY,
  upsertSavedSession,
  writeSavedSessions
} from "./sessionStorage";

import type { StudySet } from "../../../shared/studySetSchema";

const studySet = (id: string): StudySet => ({
  id,
  title: `Study set ${id}`,
  sourceSummary: "A valid study set.",
  flashcards: Array.from({ length: 5 }, (_, index) => ({
    id: `card-${index}`,
    front: `Front ${index}`,
    back: `Back ${index}`
  })),
  quizQuestions: Array.from({ length: 5 }, (_, questionIndex) => ({
    id: `question-${questionIndex}`,
    prompt: `Question ${questionIndex}`,
    options: Array.from({ length: 4 }, (_, optionIndex) => ({
      id: `question-${questionIndex}-option-${optionIndex}`,
      label: `Option ${optionIndex}`
    })),
    correctOptionId: `question-${questionIndex}-option-0`,
    explanation: "Explanation"
  })),
  generation: {
    targetFlashcardCount: 5,
    targetQuizQuestionCount: 5,
    flashcardCountMode: "explicit",
    quizQuestionCountMode: "explicit"
  }
});

const createStorage = (initialValue: string | null = null) => {
  let value = initialValue;

  return {
    getItem: () => value,
    setItem: (_key: string, nextValue: string) => {
      value = nextValue;
    },
    value: () => value
  };
};

describe("session storage", () => {
  it("returns an empty library for malformed or invalid stored data", () => {
    expect(readSavedSessions(createStorage("not-json"))).toEqual([]);
    expect(readSavedSessions(createStorage(JSON.stringify({ version: 1, sessions: [{}] })))).toEqual([]);
  });

  it("writes a versioned envelope that can be validated and read back", () => {
    const storage = createStorage();
    const result = upsertSavedSession(
      [],
      { sourceText: "React notes", studySet: studySet("one") },
      new Date("2026-01-01T10:00:00.000Z"),
      () => "00000000-0000-4000-8000-000000000001"
    );

    writeSavedSessions(storage, result.sessions);

    expect(storage.value()).toContain('"version":2');
    expect(readSavedSessions(storage)).toEqual(result.sessions);
  });

  it("restores legacy fixed-count sessions with completed generation targets", () => {
    const legacyStudySet = structuredClone(studySet("legacy"));
    Reflect.deleteProperty(legacyStudySet, "generation");
    const storage = createStorage(
      JSON.stringify({
        version: 1,
        sessions: [
          {
            id: "00000000-0000-4000-8000-000000000001",
            sourceText: "Legacy notes",
            studySet: legacyStudySet,
            createdAt: "2026-01-01T10:00:00.000Z",
            updatedAt: "2026-01-01T10:00:00.000Z"
          }
        ]
      })
    );

    expect(readSavedSessions(storage)[0].studySet.generation).toEqual({
      targetFlashcardCount: 5,
      targetQuizQuestionCount: 5,
      flashcardCountMode: "automatic",
      quizQuestionCountMode: "automatic"
    });
  });

  it("updates an existing session and caps the library at the newest eight", () => {
    let sessions = [] as ReturnType<typeof upsertSavedSession>["sessions"];

    for (let index = 0; index <= MAX_SAVED_SESSIONS; index += 1) {
      sessions = upsertSavedSession(
        sessions,
        { sourceText: `Notes ${index}`, studySet: studySet(String(index)) },
        new Date(`2026-01-${String(index + 1).padStart(2, "0")}T10:00:00.000Z`),
        () => `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`
      ).sessions;
    }

    expect(sessions).toHaveLength(MAX_SAVED_SESSIONS);
    expect(sessions[0].studySet.id).toBe(String(MAX_SAVED_SESSIONS));
    expect(sessions.some((session) => session.studySet.id === "0")).toBe(false);

    const updated = upsertSavedSession(
      sessions,
      {
        id: sessions[0].id,
        sourceText: "Updated notes",
        studySet: studySet("updated")
      },
      new Date("2026-02-01T10:00:00.000Z")
    ).savedSession;

    expect(updated.createdAt).toBe(sessions[0].createdAt);
    expect(updated.sourceText).toBe("Updated notes");
  });

  it("uses the expected stable storage key", () => {
    expect(SESSION_STORAGE_KEY).toBe("flam-study-assistant.sessions.v2");
  });
});

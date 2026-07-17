import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  continueStudySetApi,
  generateStudySetApi,
  refineStudySetApi
} from "../../lib/api/generateStudySet";
import { useStudyGeneration, validateSourceText } from "./useStudyGeneration";

import type { GenerateStudySetSuccessResponse } from "../../../shared/apiSchema";
import type { StudySet } from "../../../shared/studySetSchema";

vi.mock("../../lib/api/generateStudySet", () => ({
  continueStudySetApi: vi.fn(),
  generateStudySetApi: vi.fn(),
  refineStudySetApi: vi.fn()
}));

const createStudySet = (id: string, generatedCount = 5, targetCount = generatedCount): StudySet => ({
  id,
  title: `Set ${id}`,
  sourceSummary: `Summary ${id}`,
  flashcards: Array.from({ length: generatedCount }, (_, index) => ({
    id: `${id}-card-${index}`,
    front: `Front ${index}`,
    back: `Back ${index}`
  })),
  quizQuestions: Array.from({ length: generatedCount }, (_, questionIndex) => ({
    id: `${id}-question-${questionIndex}`,
    prompt: `Question ${questionIndex}`,
    options: Array.from({ length: 4 }, (_, optionIndex) => ({
      id: `${id}-question-${questionIndex}-option-${optionIndex}`,
      label: `Option ${optionIndex}`
    })),
    correctOptionId: `${id}-question-${questionIndex}-option-0`,
    explanation: "Explanation"
  })),
  generation: {
    targetFlashcardCount: targetCount,
    targetQuizQuestionCount: targetCount,
    flashcardCountMode: "explicit",
    quizQuestionCountMode: "explicit"
  }
});

const apiResponse = (data: StudySet): GenerateStudySetSuccessResponse => ({
  data: { kind: "study_set", studySet: data },
  meta: { attempts: 1 }
});

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((promiseResolve) => {
    resolve = promiseResolve;
  });
  return { promise, resolve };
};

describe("useStudyGeneration", () => {
  beforeEach(() => {
    vi.mocked(continueStudySetApi).mockReset();
    vi.mocked(generateStudySetApi).mockReset();
    vi.mocked(refineStudySetApi).mockReset();
  });

  it("accepts greetings and one-character input while rejecting empty input", () => {
    expect(validateSourceText("hello")).toBeNull();
    expect(validateSourceText("hi")).toBeNull();
    expect(validateSourceText("AI")).toBeNull();
    expect(validateSourceText("C")).toBeNull();
    expect(validateSourceText("I")).toBeNull();
    expect(validateSourceText(" ")).toBe("Enter a topic or paste a few notes first.");
  });

  it("exposes structured greeting guidance without creating a study set", async () => {
    vi.mocked(generateStudySetApi).mockResolvedValue({
      data: {
        kind: "message",
        intent: "greeting",
        title: "Hello",
        message: "What would you like to study?",
        suggestions: ["React", "Biology", "History"]
      },
      meta: { attempts: 1 }
    });
    const { result } = renderHook(() => useStudyGeneration());

    await act(async () => {
      await result.current.generate("hello");
    });

    expect(result.current.data).toBeUndefined();
    expect(result.current.guidance?.intent).toBe("greeting");
  });

  it("prevents an older response from replacing the latest result", async () => {
    const first = deferred<GenerateStudySetSuccessResponse>();
    const second = deferred<GenerateStudySetSuccessResponse>();
    vi.mocked(generateStudySetApi).mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { result } = renderHook(() => useStudyGeneration());

    act(() => {
      void result.current.generate("First topic");
      void result.current.generate("Second topic");
    });

    await act(async () => {
      second.resolve(apiResponse(createStudySet("latest")));
      await second.promise;
    });

    await waitFor(() => expect(result.current.data?.id).toBe("latest"));

    await act(async () => {
      first.resolve(apiResponse(createStudySet("stale")));
      await first.promise;
    });

    expect(result.current.data?.id).toBe("latest");
  });

  it("sends refinement context and replaces the result only on success", async () => {
    const original = createStudySet("original");
    const refined = createStudySet("refined");
    vi.mocked(refineStudySetApi).mockResolvedValue(apiResponse(refined));
    const { result } = renderHook(() => useStudyGeneration());

    act(() => result.current.restore("Original source notes", original));
    await act(async () => {
      await result.current.refine("Make it more challenging");
    });

    expect(refineStudySetApi).toHaveBeenCalledWith(
      expect.objectContaining({
        sourceText: "Original source notes",
        existingStudySet: original,
        refinementInstruction: "Make it more challenging"
      })
    );
    expect(result.current.data).toEqual(refined);
    expect(result.current.sourceSnapshot).toBe("Original source notes");
  });

  it("sends the existing result when requesting the next batch", async () => {
    const firstBatch = createStudySet("first", 5, 10);
    const merged = createStudySet("merged", 10, 10);
    vi.mocked(continueStudySetApi).mockResolvedValue(apiResponse(merged));
    const { result } = renderHook(() => useStudyGeneration());

    act(() => result.current.restore("JavaScript questions", firstBatch));
    await act(async () => {
      await result.current.continueGeneration();
    });

    expect(continueStudySetApi).toHaveBeenCalledWith(
      expect.objectContaining({
        sourceText: "JavaScript questions",
        existingStudySet: firstBatch
      })
    );
    expect(result.current.data).toEqual(merged);
    expect(result.current.flashcardStartIndex).toBe(firstBatch.flashcards.length);
  });

  it("keeps the visible result and its original source after a failed regeneration", async () => {
    const original = createStudySet("original");
    vi.mocked(generateStudySetApi).mockRejectedValue(new Error("network"));
    const { result } = renderHook(() => useStudyGeneration());

    act(() => result.current.restore("Original source notes", original));
    await act(async () => {
      await result.current.generate("Replacement source notes");
    });

    expect(result.current.data).toEqual(original);
    expect(result.current.sourceSnapshot).toBe("Original source notes");
    expect(result.current.error?.retryable).toBe(true);
  });
});

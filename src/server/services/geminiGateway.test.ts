import { describe, expect, it, vi } from "vitest";

import { GeminiStudySetGateway } from "./geminiGateway";

import type { GenerateContentParameters, GenerateContentResponse } from "@google/genai";
import type { StudySet } from "../../shared/studySetSchema";

type GenerateContent = (parameters: GenerateContentParameters) => Promise<GenerateContentResponse>;

const validPayload = {
  result: {
    kind: "study_set",
    studySet: {
      title: "React Hooks",
      sourceSummary: "A concise review of React hooks.",
      generationPlan: {
        targetFlashcardCount: 5,
        targetQuizQuestionCount: 5,
        flashcardCountMode: "explicit",
        quizQuestionCountMode: "explicit"
      },
      flashcards: Array.from({ length: 5 }, (_, index) => ({
        front: `Prompt ${index + 1}`,
        back: `Answer ${index + 1}`
      })),
      quizQuestions: Array.from({ length: 5 }, (_, index) => ({
        prompt: `Question ${index + 1}`,
        options: ["A", "B", "C", "D"],
        correctOptionIndex: index % 4,
        explanation: `Explanation ${index + 1}`
      }))
    }
  }
};

const responseWithText = (text: string): GenerateContentResponse =>
  ({ text }) as GenerateContentResponse;

describe("GeminiStudySetGateway", () => {
  it("fails clearly when the selected provider key is missing", () => {
    expect(() => new GeminiStudySetGateway("")).toThrow("The server is missing GEMINI_API_KEY.");
  });

  it("requests schema-constrained JSON and parses the response", async () => {
    const generateContent = vi.fn<GenerateContent>(async () => responseWithText(JSON.stringify(validPayload)));
    const gateway = new GeminiStudySetGateway("", generateContent);

    await expect(gateway.generateStudySet({ sourceText: "React hooks" })).resolves.toEqual(validPayload);

    expect(generateContent).toHaveBeenCalledWith(
      expect.objectContaining({
        config: expect.objectContaining({
          responseMimeType: "application/json",
          responseJsonSchema: expect.objectContaining({ type: "object" })
        })
      })
    );
  });

  it("leaves large refinement array lengths to application validation", async () => {
    const generateContent = vi.fn<GenerateContent>(async () => responseWithText(JSON.stringify(validPayload)));
    const gateway = new GeminiStudySetGateway("", generateContent);
    const existingStudySet: StudySet = {
      id: "set-50",
      title: "React",
      sourceSummary: "Advanced React interview material.",
      flashcards: Array.from({ length: 50 }, (_, index) => ({
        id: `card-${index + 1}`,
        front: `Prompt ${index + 1}`,
        back: `Answer ${index + 1}`
      })),
      quizQuestions: validPayload.result.studySet.quizQuestions.map((question, index) => {
        const questionId = `question-${index + 1}`;
        return {
          id: questionId,
          prompt: question.prompt,
          options: question.options.map((label, optionIndex) => ({
            id: `${questionId}-option-${optionIndex + 1}`,
            label
          })),
          correctOptionId: `${questionId}-option-${question.correctOptionIndex + 1}`,
          explanation: question.explanation
        };
      }),
      generation: {
        targetFlashcardCount: 50,
        targetQuizQuestionCount: 5,
        flashcardCountMode: "explicit",
        quizQuestionCountMode: "explicit"
      }
    };

    await gateway.generateStudySet({
      operation: "refine",
      sourceText: "React interview questions",
      existingStudySet,
      refinementInstruction: "Use simpler language"
    });

    const schema = generateContent.mock.calls[0]?.[0]?.config?.responseJsonSchema as {
      properties: {
        result: {
          anyOf: Array<{
            properties?: {
              studySet?: {
                properties: {
                  flashcards: { minItems?: number; maxItems?: number };
                  quizQuestions: { minItems?: number; maxItems?: number };
                };
              };
            };
          }>;
        };
      };
    };
    const studySetSchema = schema.properties.result.anyOf[0].properties?.studySet;

    expect(studySetSchema?.properties.flashcards).not.toHaveProperty("minItems");
    expect(studySetSchema?.properties.flashcards).not.toHaveProperty("maxItems");
    expect(studySetSchema?.properties.quizQuestions).toMatchObject({ minItems: 5, maxItems: 5 });
  });

  it("converts malformed JSON into a model-output failure", async () => {
    const gateway = new GeminiStudySetGateway("", async () => responseWithText("not-json"));

    await expect(gateway.generateStudySet({ sourceText: "React hooks" })).rejects.toMatchObject({
      name: "ModelOutputError",
      message: "Gemini returned malformed JSON."
    });
  });

  it("rejects an empty model response", async () => {
    const gateway = new GeminiStudySetGateway("", async () => responseWithText("  "));

    await expect(gateway.generateStudySet({ sourceText: "React hooks" })).rejects.toMatchObject({
      name: "ModelOutputError",
      message: "Gemini returned an empty structured response."
    });
  });
});

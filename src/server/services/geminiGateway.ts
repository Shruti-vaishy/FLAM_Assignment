import { GoogleGenAI } from "@google/genai";

import { STUDY_SET_LIMITS } from "../../shared/studySetSchema";
import { serverConfig } from "../lib/config";
import { appErrors, ModelOutputError } from "../lib/errors";
import { buildStudySetPrompt, STUDY_SET_SYSTEM_PROMPT } from "./studySetPrompt";
import { getModelArrayLimits, resolveGenerationOperation } from "./modelGateway";

import type { GenerateContentParameters, GenerateContentResponse } from "@google/genai";
import type { ModelGateway, StudySetGenerationInput } from "./modelGateway";

type GenerateContent = (parameters: GenerateContentParameters) => Promise<GenerateContentResponse>;

const buildModelStudySetJsonSchema = (input: StudySetGenerationInput) => {
  const limits = getModelArrayLimits(input);
  const operation = resolveGenerationOperation(input);
  const flashcardLengthSchema =
    operation === "refine" && limits.flashcardMax > STUDY_SET_LIMITS.flashcardBatchMax
      ? {}
      : { minItems: limits.flashcardMin, maxItems: limits.flashcardMax };
  const quizLengthSchema =
    operation === "refine" && limits.quizQuestionMax > STUDY_SET_LIMITS.quizBatchMax
      ? {}
      : { minItems: limits.quizQuestionMin, maxItems: limits.quizQuestionMax };

  return {
  type: "object",
  additionalProperties: false,
  required: ["title", "sourceSummary", "generationPlan", "flashcards", "quizQuestions"],
  properties: {
    title: { type: "string", description: "Short title for the study set" },
    sourceSummary: { type: "string", description: "One-sentence summary of the covered material" },
    generationPlan: {
      type: "object",
      additionalProperties: false,
      required: [
        "targetFlashcardCount",
        "targetQuizQuestionCount",
        "flashcardCountMode",
        "quizQuestionCountMode"
      ],
      properties: {
        targetFlashcardCount: {
          type: "integer",
          minimum: 1,
          maximum: STUDY_SET_LIMITS.maxTargetCount
        },
        targetQuizQuestionCount: {
          type: "integer",
          minimum: 1,
          maximum: STUDY_SET_LIMITS.maxTargetCount
        },
        flashcardCountMode: { type: "string", enum: ["automatic", "explicit"] },
        quizQuestionCountMode: { type: "string", enum: ["automatic", "explicit"] }
      }
    },
    flashcards: {
      type: "array",
      ...flashcardLengthSchema,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["front", "back"],
        properties: {
          front: { type: "string", description: "Question or recall prompt" },
          back: { type: "string", description: "Concise answer" }
        }
      }
    },
    quizQuestions: {
      type: "array",
      ...quizLengthSchema,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["prompt", "options", "correctOptionIndex", "explanation"],
        properties: {
          prompt: { type: "string", description: "Multiple-choice question" },
          options: {
            type: "array",
            minItems: STUDY_SET_LIMITS.quizOptionCount,
            maxItems: STUDY_SET_LIMITS.quizOptionCount,
            items: { type: "string" }
          },
          correctOptionIndex: {
            type: "integer",
            minimum: 0,
            maximum: STUDY_SET_LIMITS.quizOptionCount - 1
          },
          explanation: { type: "string", description: "Why the correct option is right" }
        }
      }
    }
  }
  } as const;
};

const buildModelGenerationEnvelopeJsonSchema = (input: StudySetGenerationInput) => ({
  type: "object",
  additionalProperties: false,
  required: ["result"],
  properties: {
    result: {
      anyOf: [
        {
          type: "object",
          additionalProperties: false,
          required: ["kind", "studySet"],
          properties: {
            kind: { type: "string", enum: ["study_set"] },
            studySet: buildModelStudySetJsonSchema(input)
          }
        },
        {
          type: "object",
          additionalProperties: false,
          required: ["kind", "intent"],
          properties: {
            kind: { type: "string", enum: ["message"] },
            intent: { type: "string", enum: ["greeting", "unsupported"] }
          }
        }
      ]
    }
  }
} as const);

export class GeminiStudySetGateway implements ModelGateway {
  private readonly generateContent: GenerateContent;

  constructor(apiKey = serverConfig.geminiApiKey, generateContent?: GenerateContent) {
    if (generateContent) {
      this.generateContent = generateContent;
      return;
    }

    if (!apiKey) {
      throw appErrors.configuration("The server is missing GEMINI_API_KEY.");
    }

    const client = new GoogleGenAI({ apiKey });
    this.generateContent = client.models.generateContent.bind(client.models);
  }

  async generateStudySet(input: StudySetGenerationInput): Promise<unknown> {
    const response = await this.generateContent({
      model: serverConfig.geminiModel,
      contents: buildStudySetPrompt(input),
      config: {
        systemInstruction: STUDY_SET_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseJsonSchema: buildModelGenerationEnvelopeJsonSchema(input),
        temperature: 0.3,
        maxOutputTokens: 20_000,
        abortSignal: input.signal
      }
    });

    if (!response.text?.trim()) {
      throw new ModelOutputError("Gemini returned an empty structured response.");
    }

    try {
      return JSON.parse(response.text);
    } catch (error) {
      throw new ModelOutputError(
        "Gemini returned malformed JSON.",
        error instanceof Error ? error.message : undefined
      );
    }
  }
}

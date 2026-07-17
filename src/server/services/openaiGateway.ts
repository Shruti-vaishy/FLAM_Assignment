import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";

import { createModelGenerationEnvelopeSchema } from "../../shared/studySetSchema";
import { serverConfig } from "../lib/config";
import { appErrors, ModelOutputError } from "../lib/errors";
import { buildStudySetPrompt, STUDY_SET_SYSTEM_PROMPT } from "./studySetPrompt";
import { getModelArrayLimits } from "./modelGateway";

import type { ModelGateway, StudySetGenerationInput } from "./modelGateway";

export class OpenAiStudySetGateway implements ModelGateway {
  private readonly client: OpenAI;

  constructor(apiKey = serverConfig.openAiApiKey) {
    if (!apiKey) {
      throw appErrors.configuration();
    }

    this.client = new OpenAI({
      apiKey,
      maxRetries: 0
    });
  }

  async generateStudySet(input: StudySetGenerationInput): Promise<unknown> {
    const response = await this.client.responses.parse(
      {
        model: serverConfig.openAiModel,
        input: [
          {
            role: "system",
            content: STUDY_SET_SYSTEM_PROMPT
          },
          {
            role: "user",
            content: buildStudySetPrompt(input)
          }
        ],
        max_output_tokens: 20_000,
        text: {
          format: zodTextFormat(
            createModelGenerationEnvelopeSchema(getModelArrayLimits(input)),
            "study_generation"
          )
        }
      },
      {
        signal: input.signal
      }
    );

    if (!response.output_parsed) {
      throw new ModelOutputError("Structured output parser returned no parsed object.");
    }

    return response.output_parsed;
  }
}

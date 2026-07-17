import { serverConfig } from "../lib/config";
import { GeminiStudySetGateway } from "./geminiGateway";
import { OpenAiStudySetGateway } from "./openaiGateway";

import type { AiProvider } from "../lib/config";
import type { ModelGateway } from "./modelGateway";

export const createModelGateway = (provider: AiProvider = serverConfig.aiProvider): ModelGateway => {
  switch (provider) {
    case "gemini":
      return new GeminiStudySetGateway();
    case "openai":
      return new OpenAiStudySetGateway();
  }
};

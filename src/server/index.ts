import { createApp } from "./app";
import { serverConfig } from "./lib/config";
import { logger } from "./lib/logger";

const app = createApp();

app.listen(serverConfig.port, () => {
  logger.info("server listening", {
    port: serverConfig.port,
    provider: serverConfig.aiProvider,
    model: serverConfig.aiProvider === "gemini" ? serverConfig.geminiModel : serverConfig.openAiModel
  });
});

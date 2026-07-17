import express from "express";
import { fileURLToPath } from "node:url";

import { serverConfig } from "./lib/config";
import { errorHandler } from "./middleware/errorHandler";
import { studySetsRouter } from "./routes/studySets";

const clientDistPath = fileURLToPath(new URL("../../dist", import.meta.url));

export const createApp = () => {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "32kb" }));

  app.get("/api/health", (_request, response) => {
    response.json({ ok: true, provider: serverConfig.aiProvider });
  });

  app.use("/api/study-sets", studySetsRouter);

  if (serverConfig.isProduction) {
    app.use(
      express.static(clientDistPath, {
        index: false,
        setHeaders(response, filePath) {
          if (filePath.includes("/assets/")) {
            response.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          }
        }
      })
    );

    app.use((request, response, next) => {
      if (request.method !== "GET" || request.path.startsWith("/api/")) {
        next();
        return;
      }

      response.setHeader("Cache-Control", "no-cache");
      response.sendFile("index.html", { root: clientDistPath });
    });
  }

  app.use(errorHandler);

  return app;
};

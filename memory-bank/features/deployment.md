# Deployment

## Production Shape

One Node web service hosts both the API and built React application:

```text
npm run build
  -> strict client/server type checks
  -> Vite assets in dist/

npm run start:prod
  -> Express API
  -> static dist assets
  -> client-side route fallback
```

Hashed files under `/assets` receive a one-year immutable cache header. `index.html` and SPA fallback use `no-cache` so deployments can point browsers to current hashes.

## Render Blueprint

`render.yaml` defines:

- Node 22 runtime.
- Free web-service plan.
- `npm ci && npm run build`.
- `npm run start:prod`.
- `/api/health` check.
- Gemini provider and model.
- Secret `GEMINI_API_KEY` entered in Render, never committed.

The health response reports only readiness and provider name, not secrets or model output.

## Why One Service

- No CORS configuration is needed.
- Client and API deploy atomically.
- Relative `/api` requests work locally and in production.
- It is easier for an interviewer to run and inspect.

Separate static hosting and serverless API would be reasonable at larger scale, but adds two deployment surfaces for this assignment.

## Mobile Delivery

The deployed URL is the mobile deployment. The responsive layout is browser-based and needs no app-store packaging. A future PWA could add offline shell caching, but generated/refined content still needs network access and provider credentials on the server.

## Verification

- Production build passes.
- Express serves `/` with the built Vite HTML.
- Unknown client paths return the same SPA HTML.
- `/api/health` returns HTTP 200.
- npm audit reports zero known vulnerabilities.

## Interview Questions

**Why not deploy the key with Vite variables?** Any frontend variable included in a bundle can be read by users. Provider keys belong only in server environment variables.

**What would change for serverless?** Move the route/service composition to a function handler, preserve schemas and gateways, and confirm provider timeout limits fit the platform.

# AI Providers

## User Value

Gemini is the default so the assignment can be demonstrated with a free-tier API key. The default model is `gemini-3.1-flash-lite`: it supports the complete structured-output contract, is available on the free tier, and is sized appropriately for this small transformation task. OpenAI remains available for reviewers who already have an OpenAI key.

## Implementation

`AI_PROVIDER` selects `gemini` or `openai`. If it is omitted, configuration recognizes an existing provider key for backward compatibility and otherwise defaults to Gemini.

Provider values are loaded once when the Express process starts. After editing `.env`, restart `npm start`; Vite reloading its client process does not mutate the already-created server configuration object.

Both adapters implement the same `ModelGateway`:

```ts
generateStudySet(input: StudySetGenerationInput): Promise<unknown>
```

The return type is intentionally `unknown`. A provider saying its output is structured does not make it trusted application data. The shared service must validate it.

Continuation state is application-owned. Both gateways receive the same targets and compact prior-prompt ledger; neither provider's conversational-memory feature is required.

Gemini uses `@google/genai`, `responseMimeType: application/json`, and a JSON schema. OpenAI uses `responses.parse` with `zodTextFormat`. Both return the same object-wrapped discriminated result: a complete study set, a greeting intent, or an unsupported intent. Both use the same system prompt and user-prompt builder.

## Why This Design

- Provider SDK details stop at the gateway boundary.
- Retry and validation behavior cannot drift between providers.
- The UI never knows which provider generated a set.
- A provider can be replaced in a focused live-interview change.

## Alternatives Rejected

- Provider logic in the route would mix HTTP, prompting, and SDK behavior.
- Provider selection in the browser would risk exposing API keys.
- Automatic fallback from one paid provider to another could duplicate cost and make failures harder to explain.
- A large AI abstraction library was unnecessary for two small adapters.

## Failure Behavior

- Missing selected-provider key becomes `CONFIGURATION_ERROR`.
- 401/403 becomes a non-retryable configuration error.
- 429 becomes a retryable rate-limit error.
- 404 becomes an actionable model-configuration error.
- Provider 5xx becomes retryable unavailability.
- Empty or malformed provider content becomes `AI_BAD_OUTPUT`.

## Tests

- Provider configuration parsing and key-based resolution.
- Provider status mapping for unavailable models and rate limits.
- Gemini JSON schema request shape.
- Gemini valid JSON parsing.
- Empty and malformed Gemini response handling.
- Shared prompt refinement content.
- Structured result-envelope request shape.

## Interview Questions

**Why keep OpenAI after adding Gemini?** It demonstrates a real provider boundary and preserves compatibility without adding UI complexity.

**Why is the gateway output unknown?** SDK types describe a successful SDK call, not trusted domain validity. Runtime validation owns that transition.

**Would you fail over automatically?** Only with explicit product and cost requirements, idempotency rules, observability, and a policy for which failures permit fallback.

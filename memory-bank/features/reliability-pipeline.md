# Structured Output Reliability

## Goal

Unpredictable model output must never crash the UI or cross into trusted application state without validation.

## Parsing Pipeline

```text
Provider response
  -> provider-level JSON extraction
  -> ModelGenerationEnvelopeSchema.safeParse
  -> study_set: semantic checks, normalization, app-owned IDs
  -> message: validated intent mapped to app-owned copy
  -> StudyGenerationResultSchema.safeParse
  -> success response schema
  -> client response schema
  -> React state
```

Separate model and domain schemas exist for a reason. `ModelStudySetSchema` is optimized for model generation with indexes and no IDs. `StudySetSchema` is the application domain with stable IDs and referential checks such as `correctOptionId` pointing to a real option. Discriminated unions around them allow greeting and unsupported intents without pretending those results are study sets.

## Retry Policy

The server permits at most two model attempts. It retries bad structured output, rate limits, and provider unavailability. Validation feedback is included in the second prompt for bad output. Authentication, configuration, request validation, and internal programming errors are not retried.

This is bounded because uncontrolled retries increase latency and cost. The provider SDK's internal retries are disabled for OpenAI so retry ownership stays in one place.

## Timeouts And Cancellation

- Server model timeout: 65 seconds by default.
- Client request timeout: 75 seconds.
- A linked server signal combines the model timeout with client disconnect cancellation.
- Starting another operation aborts the previous browser request.
- Restoring or resetting a session also aborts in-flight work.

## Stale Response Protection

Cancellation is only an optimization. A provider or mock may still resolve after abort. `latestSequenceRef` is a monotonic ownership token; only the latest sequence may dispatch success or error.

The server echoes `clientRequestId`, and the API client rejects a mismatched response. This gives a second correlation check at the network boundary.

## Previous Valid Data

Regeneration, refinement, and continuation keep the current study set visible. A new result replaces it only after every validation stage succeeds. The state stores the visible result's original source separately from the attempted operation, preventing a failed new input from being saved alongside old data.

## Alternatives Rejected

- `JSON.parse` plus TypeScript casting cannot validate runtime shape.
- Rendering partial invalid data would spread optional checks across every component.
- Infinite or exponential multi-retry policies are inappropriate for an interactive assignment and free-tier quotas.
- AbortController alone cannot guarantee stale promises never resolve.

## Tests

- Wrong option counts and dangling correct-answer references.
- Invalid first model attempt followed by successful retry.
- Malformed and empty Gemini content.
- Out-of-order client responses.
- Failed regeneration preserving old data and its original source.
- Valid and invalid API refinement payloads.
- Greeting, unsupported, and one-character input handling.
- Batch size, target preservation, and continuation merge validation.

## Interview Questions

**Why validate on both server and client?** The server protects the domain from the model. The client protects the UI from a broken or changed server contract.

**Why exactly one retry?** It recovers common stochastic formatting failures while bounding time and cost.

**What remains unvalidated?** Factual correctness. Schema validity guarantees safe rendering, not truth.

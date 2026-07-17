# AI Refinement Loop

## User Value

A user can request changes such as harder questions or simpler language while keeping the original notes and current study set as context.

## Request Contract

The refinement request contains:

- Original source text.
- Current validated `StudySet`.
- A 3 to 500 character refinement instruction.
- Client request ID.

The server asks the provider for a complete replacement object matching the same model schema. It does not request a patch.

## Why Complete Replacement

- The same generation validation pipeline can be reused.
- There is no custom patch language to validate.
- Referential IDs and correct-answer mapping are regenerated consistently.
- The previous result stays visible if the replacement fails.

The tradeoff is higher token usage than a small patch. Refinement preserves the current generated counts and continuation targets, so very large completed sets cost more to replace than early batches.

Gemini rejects exact array-length response-schema constraints above the normal 25-item batch with `INVALID_ARGUMENT`. For larger refinements, the Gemini gateway keeps the complete object schema but omits only those oversized provider-side length keywords. The prompt still requires the exact count, and the shared Zod normalization pipeline enforces it before replacing the current study set. OpenAI retains its native exact-length structured schema.

## Prompt Safety

Source notes and the existing study set are wrapped as untrusted reference material. The system prompt permits refinement instructions about study content but rejects requests to change role, reveal hidden instructions, or bypass the response schema.

Prompt-injection resistance is best effort. The hard safety boundary is still the output schema and application normalization.

## UX Behavior

- Preset instructions reduce typing but remain editable.
- The existing set remains interactive while refinement runs.
- Cancel aborts the request and keeps the old set.
- Retry replays the exact failed operation.
- Success closes the panel because the new study-set ID resets it.

## Tests

- Refinement request schema.
- Shared prompt contains source, existing set, and instruction.
- Gemini large-refinement schemas defer oversized array lengths to application validation.
- Hook sends the complete context.
- Result changes only after success.
- Form input and preset behavior.

## Interview Questions

**Why send the original source again?** It prevents iterative refinements from drifting too far from the user's material.

**How would true patch refinement work?** Define a small discriminated operation schema, validate every referenced ID, apply operations transactionally, then validate the final domain object.

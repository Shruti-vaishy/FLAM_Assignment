# Testing Strategy

## Test Pyramid

The suite favors deterministic tests at boundaries and state transitions:

- Shared schema tests protect network and model contracts.
- Service tests exercise normalization and retry behavior through a fake gateway.
- Provider tests inject a fake Gemini call and verify parsing/configuration.
- Reducer and hook tests cover quiz and asynchronous generation behavior.
- Component tests cover keyboard and form interactions.
- Browser checks cover integrated production layout and workflows.

## Current Automated Coverage

- Model and domain schema validation.
- Structured study/greeting/unsupported result variants.
- Greetings, punctuation, one-character, empty, and whitespace input boundaries.
- Refinement API schema.
- Continuation API schema, merge behavior, target preservation, and offset IDs.
- Model-output retry and normalization.
- Gemini valid, malformed, and empty output.
- Provider configuration selection.
- Provider model-not-found and rate-limit error mapping.
- Prompt refinement context.
- Stale response rejection.
- Failed regeneration preserving visible data.
- Refinement success behavior.
- Versioned session persistence and corruption recovery.
- Quiz answer/review/wrong-only transitions.
- Flashcard and tab keyboard interaction.
- Theme persistence decisions.
- Greeting provider bypass, scope-copy mapping, and guidance UI actions.
- Adaptive progress UI and next-batch hook behavior.

## Why Fake Provider Calls

Live model calls are nondeterministic, cost money, depend on credentials, and can fail because of quota rather than code. The adapters are thin; deterministic tests verify what the application controls. A manual smoke test with a real key verifies provider connectivity before submission.

## Commands

```bash
npm test
npm run lint
npm run build
npm audit
```

## Gaps And Next Tests

- A provider-key smoke test can run only in protected CI with secrets.
- HTTP route integration could use Supertest, but core request and response schemas already test the boundary without opening local ports.
- Automated accessibility tooling such as axe would be the next focused test dependency.
- Cross-browser CI would add WebKit and Firefox after deployment.

## Interview Questions

**Why not snapshot the whole UI?** Large snapshots are noisy and say little about behavior. Tests assert transitions, validation, accessible controls, and results.

**What is the highest-risk untested behavior?** Live provider compatibility and factual quality. The first needs a protected smoke test; the second needs product-level evaluation rather than a unit test.

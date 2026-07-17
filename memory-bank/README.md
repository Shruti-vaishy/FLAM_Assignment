# Engineering Memory Bank

This memory bank explains why the application is shaped the way it is. It is intended for code walkthroughs, debugging, and live feature work, while the root README stays concise.

## Feature Map

| Feature | Detailed note | Main implementation |
| --- | --- | --- |
| AI providers | [AI providers](./features/ai-providers.md) | `src/server/services/*Gateway.ts` |
| Structured output resilience | [Reliability pipeline](./features/reliability-pipeline.md) | `generateStudySet.ts`, shared Zod schemas |
| Input intent handling | [Greetings and scope](./features/input-intent-handling.md) | generation result union, `AssistantGuidance` |
| Adaptive counts and continuation | [Generation batching](./features/generation-batching.md) | generation plan, `/continue`, progress UI |
| Study interactions | [Flashcards and quiz](./features/study-experience.md) | `features/flashcards`, `features/quiz` |
| Saved sessions | [Session persistence](./features/session-persistence.md) | `features/sessions` |
| AI refinement | [Refinement loop](./features/refinement-loop.md) | `RefinementPanel`, `/refine` route |
| Responsive and accessible UI | [UX and accessibility](./features/responsive-accessibility.md) | semantic components, `index.css` |
| Production delivery | [Deployment](./features/deployment.md) | `app.ts`, `render.yaml` |
| Verification | [Testing strategy](./features/testing.md) | colocated `*.test.ts(x)` files |

## System Shape

```text
Browser
  App
    useStudyGeneration ---- sequence guard + AbortController
    useSavedSessions ------- validated local storage
    StudyWorkspace --------- flashcards, quiz, refinement
    AssistantGuidance ------ greeting or study-scope response
    GenerationProgress ----- targets and next-batch action
        |
        v
Express API
  request Zod schema
  generateStudySet service - timeout + retry + normalization
  ModelGateway ------------ Gemini or OpenAI
        |
        v
structured model response
  discriminated intent/result schema
  semantic checks
  normalized domain schema
  response Zod schema
```

## Ownership Boundaries

- `src/shared` owns runtime schemas and types used on both sides of the network.
- `src/server/routes` owns HTTP concerns and request cancellation on disconnect.
- `src/server/services` owns model prompts, provider adapters, retries, and normalization.
- `src/client/lib/api` owns fetch and response-boundary validation.
- `src/client/features` owns user-facing state and interactions.
- `src/client/lib/ui` contains only small reusable visual primitives.

No Redux or React Context is used. State is local to the feature that owns it, and cross-feature coordination remains small enough for `App` to compose directly.

## Live Interview Entry Points

- Add a provider: implement `ModelGateway`, then extend `createModelGateway`.
- Change generated counts: update shared limits, prompt schema, and tests together.
- Add a study mode: extend `StudyTabs` and compose a new feature under `StudyWorkspace`.
- Add server persistence: replace the storage adapter without changing the study domain.
- Debug request races: start at `useStudyGeneration.ts` and follow `latestSequenceRef`.
- Change greeting/scope behavior: start at the result union and `createAssistantMessage`.
- Change batch sizes or count semantics: update shared limits, prompt rules, provider schemas, and continuation tests together.

## Deliberate Non-Goals

- Authentication is not required by the assignment.
- Streaming structured JSON would add partial-parse and incomplete-schema states.
- Arbitrary card/chart/checklist blocks would widen the domain beyond the selected Study Assistant.
- A native mobile app would duplicate delivery work when the requirement only asks the web app to work on mobile.

# Adaptive Counts And Continuation

## Product Rules

The model interprets natural-language counts but the application owns hard bounds:

- A bare `N questions` request means `N` question-style flashcards.
- Only `N quiz questions` explicitly sets the quiz target.
- `N flashcards` explicitly sets the flashcard target.
- Without an explicit flashcard count, the model chooses 10–25.
- Without an explicit quiz count, the model chooses 20–25.
- Explicit targets are capped at 100 per content type.

The first response contains at most 25 flashcards and 25 quiz questions. A request for 25 items therefore completes in one model call. Larger explicit targets use continuation requests that append at most 25 items of each incomplete content type until both targets are complete.

## Structured Plan

Every model study-set result includes:

```text
targetFlashcardCount
targetQuizQuestionCount
flashcardCountMode: automatic | explicit
quizQuestionCountMode: automatic | explicit
```

The server validates automatic targets against their configured ranges and checks that each returned array matches the expected batch size. The trusted `StudySet` persists this plan so sessions can continue after reload.

## Provider-Neutral Context

Gemini and OpenAI API requests are treated as stateless. Continuation does not use Gemini chat history or OpenAI response IDs. The application sends:

- Original source text.
- Validated generation targets.
- Previously generated flashcard fronts.
- Previously generated quiz prompts.
- Exact counts required in the next batch.

This makes saved sessions portable across providers and avoids depending on temporary provider conversation state.

## Merge Pipeline

`POST /api/study-sets/continue` validates the existing domain object, requests only the next batch, then:

1. Requires unchanged targets and count modes.
2. Requires exact batch lengths.
3. Normalizes whitespace and option mappings.
4. Rejects duplicate fronts/prompts within and across batches.
5. Assigns IDs using offsets such as `card-16`.
6. Merges transactionally and validates the complete domain object.

The previous set remains visible if any stage fails. Exact normalized duplicates are rejected deterministically; semantic paraphrases are discouraged by the prompt but would require embeddings or a second model judgment to detect reliably.

## UX

The workspace shows generated/target progress for both content types. When material remains, one explicit button requests the next batch. The accumulated set remains available, while the flashcard deck opens on the first newly appended card so the user can continue without navigating past previous material. This is clearer than overloading the refinement text field with the word `Continue`.

Refinement remains a replacement operation; continuation is an append operation. They share cancellation, retry, stale-response protection, and provider gateways but retain separate API semantics.

## Alternatives Rejected

- Unbounded model-selected arrays make latency, validation, and layout unpredictable.
- Provider chat sessions cannot be restored reliably from local saved sessions and would couple behavior to one SDK.
- Automatically generating every batch could trigger many paid requests and leave users waiting for content they may not need.
- Parsing counts with regular expressions would be brittle for natural language and combined requests.

## Automated And Live Verification

- Automatic target range validation.
- Natural-language count instructions in the shared prompt.
- Continuation API request validation.
- Exact batch sizing and target preservation.
- Offset IDs and cross-batch duplicate checks.
- Hook context forwarding and progress-control behavior.
- Live Gemini check: `Give me 25 hard-level React interview questions` produced 25/25 flashcards plus 20/20 automatic quiz questions in one attempt and did not require continuation.

## Interview Questions

**Does the model remember previous batches?** No. The application reconstructs the minimum required context on every request.

**Why is the batch size 25?** It matches the upper bound of a normal model-selected set, so explicit requests up to 25 complete in one call. Larger requests remain bounded for latency, output reliability, and free-tier quotas.

**How would semantic deduplication be added?** Store embeddings for normalized prompts and reject candidates above a similarity threshold, while retaining exact comparison as a deterministic first pass.

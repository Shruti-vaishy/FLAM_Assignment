# Greetings And Study Scope

## User Behavior

The generator accepts any non-empty input up to 12,000 characters. There is no three-character minimum: `C`, `R`, `I`, greetings, and punctuation all cross the API boundary and receive an intentional result.

Responses have three semantic outcomes:

- Study material returns a validated first batch plus persisted generation targets.
- A greeting returns a short welcome and example study topics.
- An unrelated request returns a concise reminder that this is a study assistant, without answering the unrelated request.

The latter two use a dedicated guidance view, not a chat transcript.

## Structured Contract

The model cannot return arbitrary user-facing prose for non-study input. Its validated result is a discriminated union:

```text
study_set  -> structured ModelStudySet batch and generation plan
message    -> greeting | unsupported intent
```

The server maps the validated intent to fixed title, message, and suggestion copy. The API then returns a second discriminated domain union: either an app-owned `StudySet` or an `AssistantMessage`. The client validates this union before updating React state.

This keeps the assignment's structured-output requirement intact and prevents malformed or unbounded chatbot text from reaching the UI.

Count intent is also structured. Bare `N questions` requests target flashcards; an explicit quiz count must say `quiz questions`. Details are in [Generation batching](./generation-batching.md).

## Greeting Fast Path

Exact common greetings such as `hi`, `hello`, and `good morning` are recognized on the server before creating a provider client. This makes the most predictable social inputs immediate and available even when a free-tier provider is rate limited. The browser still makes a normal API request, so request state, cancellation, and response validation remain consistent.

Other inputs, including ambiguous one-character text, go through the model classifier. A plausible short subject or abbreviation may become a study set; an unrelated fragment may become scope guidance. The app does not pretend that every character contains enough material for useful flashcards.

## Refinement Safety

Refinement can only return `study_set`. If the model returns a message intent during refinement, the service treats it as invalid output and uses the existing bounded retry path. The last valid study set remains visible.

## Alternatives Rejected

- Rejecting greetings in the form created a dead click and contradicted natural user expectations.
- Converting greetings into fake flashcards would satisfy the shape while producing poor study content.
- Letting the model write free-form fallback copy would weaken the structured-data boundary and make UI length unpredictable.
- Classifying every input with local keywords would be brittle for ambiguous topics and natural language.

## Automated Tests

- API schemas accept greetings, punctuation, and one-character input but reject whitespace-only input.
- Model schemas accept only the defined study, greeting, and unsupported variants.
- Common greetings bypass the provider and return app-owned copy.
- Unsupported model intent maps to app-owned scope guidance.
- The generation hook exposes guidance separately from study data.
- The guidance component renders accessible actions and reports the selected suggestion.

## Interview Questions

**Why not validate whether input is a real study topic in the browser?** That is semantic classification, not form validation. The browser enforces only deterministic constraints; the server/model pipeline owns intent.

**Why special-case common greetings?** They are unambiguous, frequent, and do not need an expensive or failure-prone model call. The fast path is deliberately narrow, with the model handling everything ambiguous.

**What should `I` return?** It should never be blocked or crash. Because its meaning is ambiguous, the structured classifier decides between a plausible study interpretation and scope guidance.

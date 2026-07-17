# Flam Study Assistant

A responsive React study tool that turns notes or a topic into validated flashcards and a multiple-choice quiz. The AI returns structured data, never chatbot text, and untrusted output is validated before it reaches the UI.

## Features

- Gemini free-tier support by default, with OpenAI as an optional provider.
- Schema-constrained generation plus server and client Zod validation.
- Friendly greeting handling, one-character input support, and structured guidance for requests outside study scope.
- Natural-language item counts, one-call generation up to 25 items, and validated continuation batches for targets up to 100.
- One bounded retry for malformed, empty, or invalid model output.
- Timeout, cancellation, recoverable errors, and stale-response protection.
- Animated flashcards, quiz scoring, explanations, and wrong-answer retesting.
- AI refinement of an existing study set instead of full manual regeneration.
- Versioned, validated local session persistence with automatic restore.
- Responsive mobile layout, dark mode, reduced-motion support, and keyboard navigation.
- Production Express server and Render Blueprint.

## Setup

Requirements: Node.js 20 or newer and a free [Google AI Studio API key](https://aistudio.google.com/apikey).

```bash
npm install
cp .env.example .env
```

Set the Gemini key in `.env`:

```bash
AI_PROVIDER=gemini
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.1-flash-lite
```

Restart `npm start` after changing `.env`; the Express server reads provider configuration at process startup.

Run both the React client and Express API:

```bash
npm start
```

Open `http://localhost:5173`. Vite will use the next available port if 5173 is busy.

To use OpenAI instead:

```bash
AI_PROVIDER=openai
OPENAI_API_KEY=your_key_here
OPENAI_MODEL=gpt-4o-mini
```

## Commands

```bash
npm start           # Local client and API
npm test            # Automated test suite
npm run lint        # ESLint
npm run build       # Strict type checks and production client build
npm run start:prod  # Serve the built client and API from Express
```

## Architecture

```text
React UI -> typed API client -> Express route -> provider gateway
         <- validated domain data <- Zod <- structured model output
```

Gemini and OpenAI share one provider-independent prompt, model gateway contract, retry service, and discriminated response schema. A response is either a validated study set or app-owned guidance for a greeting/out-of-scope request; arbitrary chatbot text is never rendered. Large requested sets are generated in bounded batches, with targets and prior prompts owned by the application rather than provider chat memory. Large Gemini refinements relax only unsupported provider-side array-length constraints; the same strict Zod validation still protects the domain boundary. API keys remain server-side. The client aborts replaced requests and uses a monotonic sequence guard so stale responses cannot update state.

Detailed implementation and interview notes are in [memory-bank/README.md](./memory-bank/README.md).

## Deployment

`render.yaml` defines a free Render web service. It builds Vite, starts Express, serves hashed assets with immutable caching, provides SPA fallback, and checks `/api/health`. Add `GEMINI_API_KEY` when creating the Render Blueprint.

The project is a responsive web app, not a native iOS or Android app. One deployment works in desktop and mobile browsers down to a 320px viewport.

## AI Usage Note

AI assistance was used for planning, implementation support, test generation, documentation, and review. Provider behavior was checked against official documentation. The architecture, validation boundaries, retry policy, state transitions, and submitted code were reviewed for interview explanation and live modification.

## Known Limits

- Generated content can be factually incorrect even when its structure is valid.
- Sessions use browser local storage and do not sync across devices.
- Refinement returns a complete validated replacement, not a streamed patch.
- Explicit generation targets are capped at 100 flashcards and 100 quiz questions.
- Free-tier availability and rate limits are controlled by the selected provider.
- Authentication, server-side persistence, streaming, and arbitrary AI block types are intentionally out of scope.

## Time Spent

Approximately 8 hours across design, implementation, tests, resilience work, documentation, and responsive polish.

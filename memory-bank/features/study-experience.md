# Flashcards And Quiz

## Flashcards

The deck owns only current index and revealed state. Changing the study-set ID resets both. Navigation clamps to the available range and always hides the next answer.

The visual flip is CSS-only. The DOM keeps both faces stable to avoid layout shifts, while `aria-hidden` exposes only the visible face and the button label includes the current prompt or answer. Reduced-motion preferences collapse animation duration.

Controls:

- Click, Enter, or Space flips the focused card.
- Left and Right arrows navigate cards.
- Previous and next icon buttons remain available on touch devices.

## Quiz

`useQuiz` is a reducer-driven state machine with two statuses (`answering`, `reviewing`) and two modes (`full`, `wrong-only`). Answers are immutable during review. Submission derives wrong question IDs from validated domain data.

After submission:

- Focus moves to the results summary.
- Correct and selected-wrong options are marked independently.
- Every question shows an explanation.
- `Retest wrong` creates a new answering round containing only missed questions.
- `Restart quiz` resets the complete set.

## Why Reducers

Quiz transitions affect status, mode, answers, and wrong IDs together. A reducer makes legal transitions explicit and unit-testable. The flashcard state is simpler, so two local state values are clearer than another reducer.

## Alternatives Rejected

- One large study component would couple navigation, grading, tabs, and rendering.
- Server-side quiz grading is unnecessary because correct answers are already delivered to the client for an offline interactive tool.
- Random answer order adds mapping complexity without being requested.

## Tests

- Answer recording and immutability during review.
- Wrong-only filtering.
- Flashcard reveal and arrow-key navigation.
- Tab keyboard behavior.
- Browser walkthrough of submission, score, review, and retest.

## Interview Questions

**Why keep correct answers in the browser?** This is a study tool, not a secure assessment. Client grading is immediate and avoids unnecessary API calls.

**How would you add shuffling?** Derive a stable order once per quiz attempt, keep question and option IDs unchanged, and test that grading uses IDs rather than positions.

import { RotateCw } from "lucide-react";

import type { Flashcard as FlashcardType } from "../../../shared/studySetSchema";

type FlashcardProps = {
  flashcard: FlashcardType;
  isRevealed: boolean;
  onReveal: () => void;
};

export const Flashcard = ({ flashcard, isRevealed, onReveal }: FlashcardProps) => (
  <button
    type="button"
    onClick={onReveal}
    className="flashcard"
    aria-pressed={isRevealed}
    aria-label={isRevealed ? `Answer: ${flashcard.back}. Hide answer` : `Prompt: ${flashcard.front}. Reveal answer`}
  >
    <span className="flashcard-inner" data-revealed={isRevealed || undefined}>
      <span className="flashcard-face flashcard-front" aria-hidden={isRevealed}>
        <span className="flashcard-meta">
          <span>Prompt</span>
          <RotateCw aria-hidden="true" size={18} />
        </span>
        <span className="flashcard-copy">{flashcard.front}</span>
        <span className="flashcard-hint">Tap to reveal the answer</span>
      </span>
      <span className="flashcard-face flashcard-back" aria-hidden={!isRevealed}>
        <span className="flashcard-meta">
          <span>Answer</span>
          <RotateCw aria-hidden="true" size={18} />
        </span>
        <span className="flashcard-copy">{flashcard.back}</span>
        <span className="flashcard-hint">Tap to return to the prompt</span>
      </span>
    </span>
  </button>
);

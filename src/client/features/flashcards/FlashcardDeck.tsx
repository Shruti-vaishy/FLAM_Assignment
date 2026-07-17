import { ArrowLeft, ArrowRight } from "lucide-react";

import { Button } from "../../lib/ui/Button";
import { Flashcard } from "./Flashcard";
import { useFlashcardDeck } from "./useFlashcardDeck";

import type { Flashcard as FlashcardType } from "../../../shared/studySetSchema";
import type { KeyboardEvent } from "react";

type FlashcardDeckProps = {
  studySetId: string;
  flashcards: FlashcardType[];
  startIndex?: number;
};

export const FlashcardDeck = ({ studySetId, flashcards, startIndex }: FlashcardDeckProps) => {
  const deck = useFlashcardDeck(studySetId, flashcards.length, startIndex);
  const currentCard = flashcards[deck.currentIndex];

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    if (event.key === "ArrowLeft" && deck.canGoPrevious) {
      event.preventDefault();
      deck.goPrevious();
    } else if (event.key === "ArrowRight" && deck.canGoNext) {
      event.preventDefault();
      deck.goNext();
    }
  };

  return (
    <section className="flashcard-deck" onKeyDown={handleKeyDown}>
      <div className="deck-toolbar">
        <p className="deck-progress" aria-live="polite">
          Card {deck.currentIndex + 1} of {flashcards.length}
        </p>
        <div className="deck-controls">
          <Button
            variant="secondary"
            size="icon"
            aria-label="Previous card"
            onClick={deck.goPrevious}
            disabled={!deck.canGoPrevious}
            icon={<ArrowLeft aria-hidden="true" size={18} />}
          />
          <Button
            variant="secondary"
            size="icon"
            aria-label="Next card"
            onClick={deck.goNext}
            disabled={!deck.canGoNext}
            icon={<ArrowRight aria-hidden="true" size={18} />}
          />
        </div>
      </div>
      <Flashcard flashcard={currentCard} isRevealed={deck.isRevealed} onReveal={deck.reveal} />
    </section>
  );
};

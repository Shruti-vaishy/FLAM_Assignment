import { useEffect, useState } from "react";

export const useFlashcardDeck = (studySetId: string, cardCount: number, startIndex?: number) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    setCurrentIndex(0);
    setIsRevealed(false);
  }, [studySetId]);

  useEffect(() => {
    if (startIndex === undefined) {
      return;
    }

    setCurrentIndex(Math.min(Math.max(startIndex, 0), Math.max(cardCount - 1, 0)));
    setIsRevealed(false);
  }, [cardCount, startIndex, studySetId]);

  const goNext = () => {
    setCurrentIndex((index) => Math.min(index + 1, cardCount - 1));
    setIsRevealed(false);
  };

  const goPrevious = () => {
    setCurrentIndex((index) => Math.max(index - 1, 0));
    setIsRevealed(false);
  };

  return {
    currentIndex,
    isRevealed,
    canGoPrevious: currentIndex > 0,
    canGoNext: currentIndex < cardCount - 1,
    reveal: () => setIsRevealed((value) => !value),
    goNext,
    goPrevious
  };
};

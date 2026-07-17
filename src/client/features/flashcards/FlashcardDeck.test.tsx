import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { FlashcardDeck } from "./FlashcardDeck";

const flashcards = Array.from({ length: 3 }, (_, index) => ({
  id: `card-${index}`,
  front: `Prompt ${index + 1}`,
  back: `Answer ${index + 1}`
}));

describe("FlashcardDeck", () => {
  it("flips the current card and navigates with arrow keys", async () => {
    const user = userEvent.setup();
    render(<FlashcardDeck studySetId="set-one" flashcards={flashcards} />);
    const card = screen.getByRole("button", { name: /Reveal answer/ });

    await user.click(card);
    expect(screen.getByRole("button", { name: /Hide answer/ })).toHaveAttribute("aria-pressed", "true");

    card.focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByText("Card 2 of 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Reveal answer/ })).toHaveAttribute("aria-pressed", "false");
  });

  it("opens at the first newly appended card after continuation", () => {
    render(<FlashcardDeck studySetId="set-one" flashcards={flashcards} startIndex={2} />);

    expect(screen.getByText("Card 3 of 3")).toBeInTheDocument();
    expect(screen.getByText("Prompt 3")).toBeInTheDocument();
  });
});

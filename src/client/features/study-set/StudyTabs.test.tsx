import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { StudyTabs } from "./StudyTabs";

import type { StudyTab } from "./StudyTabs";

const ControlledTabs = () => {
  const [tab, setTab] = useState<StudyTab>("flashcards");
  return (
    <StudyTabs
      activeTab={tab}
      flashcardCount={15}
      quizQuestionCount={22}
      onTabChange={setTab}
    />
  );
};

describe("StudyTabs", () => {
  it("supports arrow, Home, and End key navigation", async () => {
    const user = userEvent.setup();
    render(<ControlledTabs />);
    const flashcards = screen.getByRole("tab", { name: /Flashcards/ });
    const quiz = screen.getByRole("tab", { name: /Quiz/ });

    flashcards.focus();
    await user.keyboard("{ArrowRight}");
    expect(quiz).toHaveAttribute("aria-selected", "true");
    expect(quiz).toHaveFocus();

    await user.keyboard("{Home}");
    expect(flashcards).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{End}");
    expect(quiz).toHaveAttribute("aria-selected", "true");
  });
});

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AssistantGuidance } from "./AssistantGuidance";

describe("AssistantGuidance", () => {
  it("renders validated scope guidance and lets the user choose an example topic", () => {
    const onSelectSuggestion = vi.fn();

    render(
      <AssistantGuidance
        guidance={{
          kind: "message",
          intent: "unsupported",
          title: "Study topics only",
          message: "I am a study assistant.",
          suggestions: ["React hooks", "Photosynthesis", "World War II"]
        }}
        onSelectSuggestion={onSelectSuggestion}
      />
    );

    expect(screen.getByRole("heading", { name: "Study topics only" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "React hooks" }));
    expect(onSelectSuggestion).toHaveBeenCalledWith("React hooks");
  });
});

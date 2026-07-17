import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { RefinementPanel } from "./RefinementPanel";

describe("RefinementPanel", () => {
  it("collects a refinement instruction and submits it", async () => {
    const user = userEvent.setup();
    const onRefine = vi.fn();
    render(
      <RefinementPanel
        studySetId="set-one"
        isLoading={false}
        onRefine={onRefine}
        onCancel={vi.fn()}
        onRetry={vi.fn()}
      />
    );

    await user.click(screen.getByRole("button", { name: "Refine with AI" }));
    await user.type(screen.getByLabelText("Refinement instruction"), "Focus on practical examples");
    await user.click(screen.getByRole("button", { name: "Apply refinement" }));

    expect(onRefine).toHaveBeenCalledWith("Focus on practical examples");
  });

  it("offers useful preset instructions", async () => {
    const user = userEvent.setup();
    render(
      <RefinementPanel
        studySetId="set-one"
        isLoading={false}
        onRefine={vi.fn()}
        onCancel={vi.fn()}
        onRetry={vi.fn()}
      />
    );

    await user.click(screen.getByRole("button", { name: "Refine with AI" }));
    await user.click(screen.getByRole("button", { name: "Make it more challenging" }));

    const instruction = screen.getByLabelText("Refinement instruction") as HTMLTextAreaElement;
    expect(instruction.value).toBe("Make it more challenging");
  });
});

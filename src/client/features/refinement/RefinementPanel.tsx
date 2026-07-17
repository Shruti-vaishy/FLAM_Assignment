import { RotateCcw, Sparkles, WandSparkles, X } from "lucide-react";
import { useEffect, useState } from "react";

import { REFINEMENT_LIMITS } from "../../../shared/studySetSchema";
import { validateRefinementInstruction } from "../generator/useStudyGeneration";
import { Button } from "../../lib/ui/Button";
import { InlineAlert } from "../../lib/ui/InlineAlert";

import type { FormEvent } from "react";
import type { GenerationError } from "../generator/useStudyGeneration";

type RefinementPanelProps = {
  studySetId: string;
  isLoading: boolean;
  error?: GenerationError;
  onRefine: (instruction: string) => void;
  onCancel: () => void;
  onRetry: () => void;
};

const suggestions = ["Make it more challenging", "Use simpler language", "Focus on key definitions"];

export const RefinementPanel = ({
  studySetId,
  isLoading,
  error,
  onRefine,
  onCancel,
  onRetry
}: RefinementPanelProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [instruction, setInstruction] = useState("");
  const validationError = validateRefinementInstruction(instruction);

  useEffect(() => {
    setIsOpen(false);
    setInstruction("");
  }, [studySetId]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!validationError) {
      onRefine(instruction.trim());
    }
  };

  if (!isOpen) {
    return (
      <Button
        variant="secondary"
        onClick={() => setIsOpen(true)}
        icon={<WandSparkles aria-hidden="true" size={16} />}
      >
        Refine with AI
      </Button>
    );
  }

  return (
    <form className="refinement-panel" onSubmit={handleSubmit} aria-label="Refine study set">
      <div className="refinement-heading">
        <div>
          <p className="section-kicker">Refinement</p>
          <h3 className="section-title">Tune this study set</h3>
        </div>
        {!isLoading ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close refinement"
            title="Close refinement"
            onClick={() => setIsOpen(false)}
            icon={<X aria-hidden="true" size={18} />}
          />
        ) : null}
      </div>

      <label htmlFor="refinement-instruction" className="sr-only">
        Refinement instruction
      </label>
      <textarea
        id="refinement-instruction"
        value={instruction}
        onChange={(event) => setInstruction(event.target.value)}
        maxLength={REFINEMENT_LIMITS.maxInstructionLength}
        rows={3}
        disabled={isLoading}
        className="refinement-input"
        placeholder="For example: make the quiz harder and focus on practical applications"
      />

      <div className="suggestion-row" aria-label="Refinement suggestions">
        {suggestions.map((suggestion) => (
          <button key={suggestion} type="button" onClick={() => setInstruction(suggestion)} disabled={isLoading}>
            {suggestion}
          </button>
        ))}
      </div>

      {error ? (
        <InlineAlert title={error.message} tone="error">
          The previous valid study set is still available.
        </InlineAlert>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          disabled={Boolean(validationError) || isLoading}
          icon={<Sparkles aria-hidden="true" size={16} />}
        >
          {isLoading ? "Refining..." : "Apply refinement"}
        </Button>
        {isLoading ? (
          <Button variant="danger" onClick={onCancel} icon={<X aria-hidden="true" size={16} />}>
            Cancel
          </Button>
        ) : null}
        {error?.retryable ? (
          <Button variant="secondary" onClick={onRetry} icon={<RotateCcw aria-hidden="true" size={16} />}>
            Retry
          </Button>
        ) : null}
      </div>
    </form>
  );
};

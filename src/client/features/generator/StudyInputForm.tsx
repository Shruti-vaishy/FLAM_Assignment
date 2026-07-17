import { RotateCcw, Sparkles, X } from "lucide-react";

import { STUDY_SET_LIMITS } from "../../../shared/studySetSchema";
import { Button } from "../../lib/ui/Button";
import { InlineAlert } from "../../lib/ui/InlineAlert";
import { validateSourceText } from "./useStudyGeneration";

import type { FormEvent } from "react";
import type { GenerationError } from "./useStudyGeneration";

type StudyInputFormProps = {
  sourceText: string;
  onSourceTextChange: (value: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
  onRetry: () => void;
  isLoading: boolean;
  error?: GenerationError;
};

export const StudyInputForm = ({
  sourceText,
  onSourceTextChange,
  onSubmit,
  onCancel,
  onRetry,
  isLoading,
  error
}: StudyInputFormProps) => {
  const validationError = validateSourceText(sourceText);
  const characterCount = sourceText.length;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!validationError) {
      onSubmit();
    }
  };

  return (
    <form className="composer-panel" onSubmit={handleSubmit}>
      <div>
        <p className="section-kicker">New material</p>
        <h2 className="section-title">Build a study set</h2>
      </div>
      <div className="space-y-2">
        <div className="field-heading">
          <label htmlFor="source-text" className="field-label">
            Notes or topic
          </label>
          <span className="character-count">
            {characterCount.toLocaleString()} / {STUDY_SET_LIMITS.maxSourceLength.toLocaleString()}
          </span>
        </div>
        <textarea
          id="source-text"
          value={sourceText}
          onChange={(event) => onSourceTextChange(event.target.value)}
          rows={10}
          className="source-textarea"
          placeholder="Paste notes or enter a topic, for example: React hooks and component state"
          aria-describedby="source-help"
        />
        <p id="source-help" className="field-help">
          Add a study topic or up to {STUDY_SET_LIMITS.maxSourceLength.toLocaleString()} characters of notes.
        </p>
      </div>

      {error ? (
        <InlineAlert title={error.message} tone="error">
          {error.retryable ? "You can retry the same input, or edit it and generate again." : "Edit the input and try again."}
        </InlineAlert>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="submit"
          disabled={Boolean(validationError)}
          icon={<Sparkles aria-hidden="true" size={16} className={isLoading ? "icon-pulse" : undefined} />}
        >
          {isLoading ? "Generate new" : "Generate"}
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

      {validationError ? <p className="validation-hint">{validationError}</p> : null}
    </form>
  );
};

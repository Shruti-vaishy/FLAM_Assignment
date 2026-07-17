import { Layers3, RotateCcw, X } from "lucide-react";

import { STUDY_SET_LIMITS } from "../../../shared/studySetSchema";
import { Button } from "../../lib/ui/Button";
import { InlineAlert } from "../../lib/ui/InlineAlert";

import type { StudySet } from "../../../shared/studySetSchema";
import type { GenerationError } from "../generator/useStudyGeneration";

type GenerationProgressProps = {
  studySet: StudySet;
  isLoading: boolean;
  error?: GenerationError;
  onContinue: () => void;
  onCancel: () => void;
  onRetry: () => void;
};

export const GenerationProgress = ({
  studySet,
  isLoading,
  error,
  onContinue,
  onCancel,
  onRetry
}: GenerationProgressProps) => {
  const generatedFlashcards = studySet.flashcards.length;
  const generatedQuizQuestions = studySet.quizQuestions.length;
  const remainingFlashcards = Math.max(
    0,
    studySet.generation.targetFlashcardCount - generatedFlashcards
  );
  const remainingQuizQuestions = Math.max(
    0,
    studySet.generation.targetQuizQuestionCount - generatedQuizQuestions
  );
  const hasMore = remainingFlashcards > 0 || remainingQuizQuestions > 0;
  const nextFlashcards = Math.min(remainingFlashcards, STUDY_SET_LIMITS.flashcardBatchMax);
  const nextQuizQuestions = Math.min(remainingQuizQuestions, STUDY_SET_LIMITS.quizBatchMax);
  const nextBatchLabel =
    nextFlashcards > 0 && nextQuizQuestions > 0
      ? "Generate next batch"
      : nextFlashcards > 0
        ? `Generate next ${nextFlashcards} flashcards`
        : `Generate next ${nextQuizQuestions} quiz questions`;

  return (
    <section className="generation-progress" aria-label="Study set generation progress">
      <div className="generation-progress-grid">
        <div className="generation-progress-item">
          <div>
            <span>Flashcards</span>
            <strong>
              {generatedFlashcards} / {studySet.generation.targetFlashcardCount}
            </strong>
          </div>
          <progress
            value={generatedFlashcards}
            max={studySet.generation.targetFlashcardCount}
            aria-label="Flashcard generation progress"
          />
        </div>
        <div className="generation-progress-item">
          <div>
            <span>Quiz questions</span>
            <strong>
              {generatedQuizQuestions} / {studySet.generation.targetQuizQuestionCount}
            </strong>
          </div>
          <progress
            value={generatedQuizQuestions}
            max={studySet.generation.targetQuizQuestionCount}
            aria-label="Quiz question generation progress"
          />
        </div>
      </div>

      {hasMore ? (
        <div className="generation-progress-actions">
          <Button
            onClick={onContinue}
            disabled={isLoading}
            icon={<Layers3 aria-hidden="true" size={16} />}
          >
            {isLoading ? "Generating next batch" : nextBatchLabel}
          </Button>
          {isLoading ? (
            <Button
              variant="danger"
              onClick={onCancel}
              icon={<X aria-hidden="true" size={16} />}
            >
              Cancel
            </Button>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <InlineAlert title={error.message} tone="error">
          {error.retryable ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={onRetry}
              icon={<RotateCcw aria-hidden="true" size={15} />}
              className="mt-2"
            >
              Retry batch
            </Button>
          ) : (
            "The existing study set is unchanged."
          )}
        </InlineAlert>
      ) : null}
    </section>
  );
};

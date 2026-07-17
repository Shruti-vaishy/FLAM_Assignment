import { Save, Sparkles } from "lucide-react";
import { useState } from "react";

import { FlashcardDeck } from "../flashcards/FlashcardDeck";
import { Quiz } from "../quiz/Quiz";
import { RefinementPanel } from "../refinement/RefinementPanel";
import { StudyTabs } from "./StudyTabs";
import { GenerationProgress } from "./GenerationProgress";
import { Button } from "../../lib/ui/Button";

import type { StudySet } from "../../../shared/studySetSchema";
import type { StudyTab } from "./StudyTabs";
import type { GenerationError } from "../generator/useStudyGeneration";

type StudyWorkspaceProps = {
  studySet: StudySet;
  flashcardStartIndex?: number;
  isSaved: boolean;
  onSave: () => void;
  isRefining: boolean;
  refinementError?: GenerationError;
  onRefine: (instruction: string) => void;
  onCancelRefinement: () => void;
  onRetryRefinement: () => void;
  isContinuing: boolean;
  continuationError?: GenerationError;
  onContinue: () => void;
  onCancelContinuation: () => void;
  onRetryContinuation: () => void;
};

export const StudyWorkspace = ({
  studySet,
  flashcardStartIndex,
  isSaved,
  onSave,
  isRefining,
  refinementError,
  onRefine,
  onCancelRefinement,
  onRetryRefinement,
  isContinuing,
  continuationError,
  onContinue,
  onCancelContinuation,
  onRetryContinuation
}: StudyWorkspaceProps) => {
  const [activeTab, setActiveTab] = useState<StudyTab>("flashcards");

  return (
    <section className="study-workspace" aria-labelledby="study-set-title">
      <div className="study-set-header">
        <div className="study-title-block">
          <div className="min-w-0 space-y-1">
            <p className="section-kicker">Current study set</p>
            <h2 id="study-set-title" className="study-set-title">
              {studySet.title}
            </h2>
            <p className="study-set-summary">{studySet.sourceSummary}</p>
          </div>
          <div className="study-actions">
            <Button
              variant="secondary"
              onClick={onSave}
              disabled={isSaved}
              icon={isSaved ? <Sparkles aria-hidden="true" size={16} /> : <Save aria-hidden="true" size={16} />}
            >
              {isSaved ? "Saved" : "Save session"}
            </Button>
            <StudyTabs
              activeTab={activeTab}
              flashcardCount={studySet.flashcards.length}
              quizQuestionCount={studySet.quizQuestions.length}
              onTabChange={setActiveTab}
            />
          </div>
        </div>
      </div>

      <GenerationProgress
        studySet={studySet}
        isLoading={isContinuing}
        error={continuationError}
        onContinue={onContinue}
        onCancel={onCancelContinuation}
        onRetry={onRetryContinuation}
      />

      <RefinementPanel
        studySetId={studySet.id}
        isLoading={isRefining}
        error={refinementError}
        onRefine={onRefine}
        onCancel={onCancelRefinement}
        onRetry={onRetryRefinement}
      />

      <div
        id="flashcards-panel"
        role="tabpanel"
        aria-labelledby="flashcards-tab"
        hidden={activeTab !== "flashcards"}
      >
        {activeTab === "flashcards" ? (
          <FlashcardDeck
            studySetId={studySet.id}
            flashcards={studySet.flashcards}
            startIndex={flashcardStartIndex}
          />
        ) : null}
      </div>

      <div id="quiz-panel" role="tabpanel" aria-labelledby="quiz-tab" hidden={activeTab !== "quiz"}>
        {activeTab === "quiz" ? <Quiz studySetId={studySet.id} questions={studySet.quizQuestions} /> : null}
      </div>
    </section>
  );
};

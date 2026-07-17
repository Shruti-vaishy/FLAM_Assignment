import { BookOpenCheck } from "lucide-react";
import { useState } from "react";

import { AssistantGuidance } from "../features/guidance/AssistantGuidance";
import { GenerationStatus } from "../features/generator/GenerationStatus";
import { StudyInputForm } from "../features/generator/StudyInputForm";
import { useStudyGeneration } from "../features/generator/useStudyGeneration";
import { StudyWorkspace } from "../features/study-set/StudyWorkspace";
import { SessionLibrary } from "../features/sessions/SessionLibrary";
import { useSavedSessions } from "../features/sessions/useSavedSessions";
import { LoadingSkeleton } from "../lib/ui/LoadingSkeleton";
import { AppShell } from "./AppShell";

export const App = () => {
  const savedSessions = useSavedSessions();
  const initialSession = savedSessions.sessions[0];
  const [sourceText, setSourceText] = useState(initialSession?.sourceText ?? "");
  const [activeSessionId, setActiveSessionId] = useState<string | undefined>(initialSession?.id);
  const generation = useStudyGeneration(
    initialSession ? { sourceText: initialSession.sourceText, data: initialSession.studySet } : undefined
  );
  const activeSession = savedSessions.sessions.find((session) => session.id === activeSessionId);
  const currentIsSaved = Boolean(
    generation.data && activeSession?.studySet.id === generation.data.id
  );

  const handleGenerate = () => {
    setActiveSessionId(undefined);
    void generation.generate(sourceText);
  };

  const handleSave = () => {
    if (!generation.data || !generation.sourceSnapshot) {
      return;
    }

    const savedSession = savedSessions.save({
      id: activeSessionId,
      sourceText: generation.sourceSnapshot,
      studySet: generation.data
    });
    setActiveSessionId(savedSession.id);
  };

  return (
    <AppShell>
      <aside className="composer-column">
        <StudyInputForm
          sourceText={sourceText}
          onSourceTextChange={setSourceText}
          onSubmit={handleGenerate}
          onCancel={generation.cancel}
          onRetry={generation.retry}
          isLoading={generation.isLoading}
          error={generation.errorOperation === "generate" ? generation.error : undefined}
        />
        <GenerationStatus
          isLoading={generation.isLoading}
          hasData={Boolean(generation.data)}
          isRefining={generation.isRefining}
          isContinuing={generation.isContinuing}
        />
        <SessionLibrary
          sessions={savedSessions.sessions}
          activeSessionId={activeSessionId}
          storageError={savedSessions.storageError}
          onLoad={(session) => {
            setSourceText(session.sourceText);
            setActiveSessionId(session.id);
            generation.restore(session.sourceText, session.studySet);
          }}
          onDelete={(sessionId) => {
            savedSessions.remove(sessionId);
            if (sessionId === activeSessionId) {
              setActiveSessionId(undefined);
            }
          }}
        />
      </aside>

      <section className="workspace-column" aria-busy={generation.isLoading}>
        {generation.data ? (
          <StudyWorkspace
            studySet={generation.data}
            flashcardStartIndex={generation.flashcardStartIndex}
            isSaved={currentIsSaved}
            onSave={handleSave}
            isRefining={generation.isRefining}
            refinementError={generation.errorOperation === "refine" ? generation.error : undefined}
            onRefine={(instruction) => void generation.refine(instruction)}
            onCancelRefinement={generation.cancel}
            onRetryRefinement={generation.retry}
            isContinuing={generation.isContinuing}
            continuationError={generation.errorOperation === "continue" ? generation.error : undefined}
            onContinue={() => void generation.continueGeneration()}
            onCancelContinuation={generation.cancel}
            onRetryContinuation={generation.retry}
          />
        ) : null}

        {generation.guidance ? (
          <AssistantGuidance
            guidance={generation.guidance}
            onSelectSuggestion={(suggestion) => setSourceText(suggestion)}
          />
        ) : null}

        {!generation.data && !generation.guidance && generation.isLoading ? (
          <div className="loading-panel">
            <LoadingSkeleton />
          </div>
        ) : null}

        {!generation.data && !generation.guidance && !generation.isLoading ? (
          <div className="empty-workspace">
            <div className="empty-visual" aria-hidden="true">
              <span />
              <BookOpenCheck size={34} />
              <span />
            </div>
            <p className="section-kicker">Workspace</p>
            <h2>Ready for your next study set</h2>
            <p>Your generated practice material will appear here.</p>
          </div>
        ) : null}
      </section>
    </AppShell>
  );
};

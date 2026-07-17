import { RotateCcw } from "lucide-react";

import { Button } from "../../lib/ui/Button";
import { InlineAlert } from "../../lib/ui/InlineAlert";

import type { RefObject } from "react";

type QuizResultsProps = {
  correctCount: number;
  totalCount: number;
  wrongCount: number;
  containerRef: RefObject<HTMLDivElement | null>;
  onRetestWrong: () => void;
  onRestartFull: () => void;
};

export const QuizResults = ({
  correctCount,
  totalCount,
  wrongCount,
  containerRef,
  onRetestWrong,
  onRestartFull
}: QuizResultsProps) => (
  <div className="quiz-results" tabIndex={-1} ref={containerRef}>
    <InlineAlert title={`Score: ${correctCount} / ${totalCount}`} tone={wrongCount === 0 ? "success" : "info"}>
      {wrongCount === 0 ? "All answers are correct." : `${wrongCount} question${wrongCount === 1 ? "" : "s"} missed.`}
    </InlineAlert>
    <div className="flex flex-wrap gap-2">
      {wrongCount > 0 ? (
        <Button variant="primary" onClick={onRetestWrong} icon={<RotateCcw aria-hidden="true" size={16} />}>
          Retest wrong
        </Button>
      ) : null}
      <Button variant="secondary" onClick={onRestartFull} icon={<RotateCcw aria-hidden="true" size={16} />}>
        Restart quiz
      </Button>
    </div>
  </div>
);

import { Check } from "lucide-react";
import { useEffect, useRef } from "react";

import { Button } from "../../lib/ui/Button";
import { QuestionView } from "./QuestionView";
import { QuizResults } from "./QuizResults";
import { useQuiz } from "./useQuiz";

import type { QuizQuestion } from "../../../shared/studySetSchema";

type QuizProps = {
  studySetId: string;
  questions: QuizQuestion[];
};

export const Quiz = ({ studySetId, questions }: QuizProps) => {
  const quiz = useQuiz(studySetId, questions);
  const isReviewing = quiz.state.status === "reviewing";
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isReviewing) {
      resultsRef.current?.focus();
    }
  }, [isReviewing]);

  return (
    <section className="quiz-workspace">
      <div className="quiz-toolbar">
        <div className="quiz-progress-group">
          <p aria-live="polite">
            {isReviewing
              ? `${quiz.correctCount} correct out of ${quiz.visibleQuestions.length}`
              : `${quiz.answeredCount} of ${quiz.visibleQuestions.length} answered`}
          </p>
          <progress
            className="quiz-progress"
            value={isReviewing ? quiz.correctCount : quiz.answeredCount}
            max={quiz.visibleQuestions.length}
            aria-label={isReviewing ? "Quiz score" : "Quiz completion"}
          />
        </div>
        {!isReviewing ? (
          <Button
            onClick={quiz.submit}
            disabled={!quiz.canSubmit}
            icon={<Check aria-hidden="true" size={16} />}
            className="sm:w-auto"
          >
            Submit answers
          </Button>
        ) : null}
      </div>

      {isReviewing ? (
        <QuizResults
          correctCount={quiz.correctCount}
          totalCount={quiz.visibleQuestions.length}
          wrongCount={quiz.wrongQuestionIds.length}
          containerRef={resultsRef}
          onRetestWrong={quiz.restartWrong}
          onRestartFull={quiz.restartFull}
        />
      ) : null}

      <div className="question-list">
        {quiz.visibleQuestions.map((question, index) => (
          <QuestionView
            key={question.id}
            question={question}
            index={index}
            selectedOptionId={quiz.state.answers[question.id]}
            isReviewing={isReviewing}
            onAnswer={quiz.answer}
          />
        ))}
      </div>
    </section>
  );
};

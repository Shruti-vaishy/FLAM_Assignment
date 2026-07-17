import { CheckCircle2, XCircle } from "lucide-react";

import { cx } from "../../lib/ui/cx";

import type { QuizQuestion } from "../../../shared/studySetSchema";

type QuestionViewProps = {
  question: QuizQuestion;
  index: number;
  selectedOptionId?: string;
  isReviewing: boolean;
  onAnswer: (questionId: string, optionId: string) => void;
};

export const QuestionView = ({
  question,
  index,
  selectedOptionId,
  isReviewing,
  onAnswer
}: QuestionViewProps) => {
  const selectedIsWrong =
    isReviewing && selectedOptionId !== undefined && selectedOptionId !== question.correctOptionId;

  return (
    <fieldset className="question-card">
      <legend className="question-legend">
        {index + 1}. {question.prompt}
      </legend>

      <div className="question-options">
        {question.options.map((option) => {
          const isSelected = selectedOptionId === option.id;
          const isCorrect = question.correctOptionId === option.id;
          const shouldMarkCorrect = isReviewing && isCorrect;
          const shouldMarkWrong = isReviewing && isSelected && !isCorrect;

          return (
            <label
              key={option.id}
              className={cx(
                "quiz-option",
                isSelected && !isReviewing ? "quiz-option--selected" : "",
                shouldMarkCorrect ? "quiz-option--correct" : "",
                shouldMarkWrong ? "quiz-option--wrong" : "",
                isReviewing ? "quiz-option--reviewing" : ""
              )}
            >
              <input
                type="radio"
                name={question.id}
                value={option.id}
                checked={isSelected}
                disabled={isReviewing}
                onChange={() => onAnswer(question.id, option.id)}
                className="quiz-radio"
              />
              <span className="min-w-0 flex-1 break-words">{option.label}</span>
              {shouldMarkCorrect ? (
                <span className="answer-state answer-state--correct">
                  <CheckCircle2 aria-hidden="true" size={15} />
                  Correct
                </span>
              ) : null}
              {shouldMarkWrong ? (
                <span className="answer-state answer-state--wrong">
                  <XCircle aria-hidden="true" size={15} />
                  Your answer
                </span>
              ) : null}
            </label>
          );
        })}
      </div>

      {isReviewing ? (
        <div className="question-explanation">
          <p>{selectedIsWrong ? "Review" : "Explanation"}</p>
          <p>{question.explanation}</p>
        </div>
      ) : null}
    </fieldset>
  );
};

import { ArrowUpRight, BookOpenCheck, MessageCircle } from "lucide-react";

import { Button } from "../../lib/ui/Button";

import type { AssistantMessage } from "../../../shared/studySetSchema";

type AssistantGuidanceProps = {
  guidance: AssistantMessage;
  onSelectSuggestion: (suggestion: string) => void;
};

export const AssistantGuidance = ({ guidance, onSelectSuggestion }: AssistantGuidanceProps) => {
  const Icon = guidance.intent === "greeting" ? MessageCircle : BookOpenCheck;

  return (
    <section className="assistant-guidance" aria-live="polite">
      <div className="assistant-guidance-icon" aria-hidden="true">
        <Icon size={28} />
      </div>
      <p className="section-kicker">
        {guidance.intent === "greeting" ? "Study assistant" : "Focused workspace"}
      </p>
      <h2>{guidance.title}</h2>
      <p className="assistant-guidance-message">{guidance.message}</p>
      <div className="assistant-guidance-suggestions" aria-label="Example study topics">
        {guidance.suggestions.map((suggestion) => (
          <Button
            key={suggestion}
            variant="secondary"
            size="sm"
            icon={<ArrowUpRight aria-hidden="true" size={15} />}
            onClick={() => onSelectSuggestion(suggestion)}
          >
            {suggestion}
          </Button>
        ))}
      </div>
    </section>
  );
};

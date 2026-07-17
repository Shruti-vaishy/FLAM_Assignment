import { useRef } from "react";

import { cx } from "../../lib/ui/cx";

import type { KeyboardEvent } from "react";

export type StudyTab = "flashcards" | "quiz";

type StudyTabsProps = {
  activeTab: StudyTab;
  flashcardCount: number;
  quizQuestionCount: number;
  onTabChange: (tab: StudyTab) => void;
};

const tabs: Array<{ id: StudyTab; label: string }> = [
  { id: "flashcards", label: "Flashcards" },
  { id: "quiz", label: "Quiz" }
];

export const StudyTabs = ({
  activeTab,
  flashcardCount,
  quizQuestionCount,
  onTabChange
}: StudyTabsProps) => {
  const tabRefs = useRef<Partial<Record<StudyTab, HTMLButtonElement>>>({});

  const selectTab = (tab: StudyTab) => {
    onTabChange(tab);
    tabRefs.current[tab]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex: number | undefined;

    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex !== undefined) {
      event.preventDefault();
      selectTab(tabs[nextIndex].id);
    }
  };

  return (
    <div className="study-tabs" role="tablist" aria-label="Study modes">
      {tabs.map((tab, index) => (
        <button
          key={tab.id}
          ref={(node) => {
            tabRefs.current[tab.id] = node ?? undefined;
          }}
          type="button"
          role="tab"
          aria-selected={activeTab === tab.id}
          aria-controls={`${tab.id}-panel`}
          id={`${tab.id}-tab`}
          tabIndex={activeTab === tab.id ? 0 : -1}
          className={cx("study-tab", activeTab === tab.id ? "study-tab--active" : "")}
          onClick={() => onTabChange(tab.id)}
          onKeyDown={(event) => handleKeyDown(event, index)}
        >
          {tab.label}
          <span className="study-tab-count">
            {tab.id === "flashcards" ? flashcardCount : quizQuestionCount}
          </span>
        </button>
      ))}
    </div>
  );
};

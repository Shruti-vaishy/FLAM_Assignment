import { BookOpen, Clock3, Trash2 } from "lucide-react";

import { Button } from "../../lib/ui/Button";

import type { SavedStudySession } from "../../../shared/sessionSchema";

type SessionLibraryProps = {
  sessions: SavedStudySession[];
  activeSessionId?: string;
  storageError?: string;
  onLoad: (session: SavedStudySession) => void;
  onDelete: (sessionId: string) => void;
};

const updatedTimeFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit"
});

export const SessionLibrary = ({
  sessions,
  activeSessionId,
  storageError,
  onLoad,
  onDelete
}: SessionLibraryProps) => (
  <section className="session-library" aria-labelledby="saved-sessions-heading">
    <div className="section-heading-row">
      <div>
        <p className="section-kicker">Your library</p>
        <h2 id="saved-sessions-heading" className="section-title">
          Saved sessions
        </h2>
      </div>
      <span className="count-badge">{sessions.length}</span>
    </div>

    {storageError ? <p className="session-storage-error" role="status">{storageError}</p> : null}

    {sessions.length === 0 ? (
      <div className="session-empty">
        <BookOpen aria-hidden="true" size={18} />
        <p>Saved study sets will appear here.</p>
      </div>
    ) : (
      <ul className="session-list">
        {sessions.map((session) => {
          const isActive = session.id === activeSessionId;

          return (
            <li key={session.id} className="session-row" data-active={isActive || undefined}>
              <button type="button" className="session-load" onClick={() => onLoad(session)}>
                <span className="session-title">{session.studySet.title}</span>
                <span className="session-time">
                  <Clock3 aria-hidden="true" size={13} />
                  {updatedTimeFormatter.format(new Date(session.updatedAt))}
                </span>
              </button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Delete ${session.studySet.title}`}
                title={`Delete ${session.studySet.title}`}
                onClick={() => onDelete(session.id)}
                icon={<Trash2 aria-hidden="true" size={16} />}
              />
            </li>
          );
        })}
      </ul>
    )}
  </section>
);

import { BookOpenCheck } from "lucide-react";

import { ThemeToggle } from "../features/theme/ThemeToggle";
import { useTheme } from "../features/theme/useTheme";

import type { ReactNode } from "react";

type AppShellProps = {
  children: ReactNode;
};

export const AppShell = ({ children }: AppShellProps) => {
  const theme = useTheme();

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="brand-lockup">
            <span className="brand-mark" aria-hidden="true">
              <BookOpenCheck size={21} />
            </span>
            <div>
              <h1>Study Assistant</h1>
              <p>Flam AI assignment</p>
            </div>
          </div>
          <ThemeToggle theme={theme.theme} onToggle={theme.toggleTheme} />
        </div>
      </header>
      <main className="app-layout">{children}</main>
    </div>
  );
};

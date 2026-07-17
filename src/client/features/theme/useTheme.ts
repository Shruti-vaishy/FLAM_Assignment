import { useEffect, useState } from "react";

import { readTheme, writeTheme } from "./themeStorage";

import type { Theme } from "./themeStorage";

const getInitialTheme = (): Theme => {
  if (typeof window === "undefined") {
    return "light";
  }

  const prefersDark =
    typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;

  try {
    return readTheme(window.localStorage, prefersDark);
  } catch {
    return prefersDark ? "dark" : "light";
  }
};

export const useTheme = () => {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    try {
      writeTheme(window.localStorage, theme);
    } catch {
      // A blocked storage API should not prevent theme switching for this tab.
    }
  }, [theme]);

  return {
    theme,
    toggleTheme: () => setTheme((currentTheme) => (currentTheme === "light" ? "dark" : "light"))
  };
};

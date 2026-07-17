export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "flam-study-assistant.theme";

export const readTheme = (
  storage: Pick<Storage, "getItem">,
  prefersDark: boolean
): Theme => {
  const savedTheme = storage.getItem(THEME_STORAGE_KEY);

  if (savedTheme === "light" || savedTheme === "dark") {
    return savedTheme;
  }

  return prefersDark ? "dark" : "light";
};

export const writeTheme = (storage: Pick<Storage, "setItem">, theme: Theme): void => {
  storage.setItem(THEME_STORAGE_KEY, theme);
};

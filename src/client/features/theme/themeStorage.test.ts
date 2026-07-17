import { describe, expect, it } from "vitest";

import { readTheme, THEME_STORAGE_KEY, writeTheme } from "./themeStorage";

describe("theme storage", () => {
  it("uses a saved theme before the system preference", () => {
    expect(readTheme({ getItem: () => "light" }, true)).toBe("light");
    expect(readTheme({ getItem: () => "dark" }, false)).toBe("dark");
  });

  it("falls back to the system preference for missing or invalid values", () => {
    expect(readTheme({ getItem: () => null }, true)).toBe("dark");
    expect(readTheme({ getItem: () => "unknown" }, false)).toBe("light");
  });

  it("writes to the stable theme key", () => {
    let savedKey = "";
    let savedValue = "";
    writeTheme(
      {
        setItem: (key, value) => {
          savedKey = key;
          savedValue = value;
        }
      },
      "dark"
    );

    expect(savedKey).toBe(THEME_STORAGE_KEY);
    expect(savedValue).toBe("dark");
  });
});

import { describe, expect, it, vi } from "vitest";

import { createClientId } from "./createClientId";

describe("createClientId", () => {
  it("uses randomUUID when the browser provides it", () => {
    const randomUUID = vi.fn(() => "00000000-0000-4000-8000-000000000001");

    expect(createClientId({ randomUUID })).toBe("00000000-0000-4000-8000-000000000001");
    expect(randomUUID).toHaveBeenCalledOnce();
  });

  it("creates a valid version 4 UUID when randomUUID is unavailable", () => {
    const id = createClientId({
      getRandomValues(values) {
        values.fill(0);
        return values;
      }
    });

    expect(id).toBe("00000000-0000-4000-8000-000000000000");
  });

  it("still creates a valid UUID when the entire Web Crypto API is unavailable", () => {
    const id = createClientId({}, () => 0.5);

    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});

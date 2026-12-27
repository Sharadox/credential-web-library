import { vi } from "vitest";

/** A clipboard for tests: what it holds, and spies on its reads and writes. */
export function createTestClipboard() {
  let held = "";
  return {
    writeText: vi.fn(async (text: string) => {
      held = text;
    }),
    readText: vi.fn(async () => held),
    held: () => held,
  };
}

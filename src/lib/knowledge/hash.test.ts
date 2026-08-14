import { describe, expect, it } from "vitest";

import { hashContent } from "./hash";

describe("hashContent", () => {
  it("creates a stable lowercase SHA-256 content hash", () => {
    expect(hashContent("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});

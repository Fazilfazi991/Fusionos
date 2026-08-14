import { afterEach, describe, expect, it, vi } from "vitest";

import {
  DEFAULT_EMBEDDING_DIMENSIONS,
  DEFAULT_EMBEDDING_MODEL,
  getEmbeddingConfiguration,
} from "./embedding";

describe("embedding configuration", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("uses the locked Batch 1 defaults", () => {
    vi.stubEnv("OPENAI_EMBEDDING_MODEL", "");
    vi.stubEnv("OPENAI_EMBEDDING_DIMENSIONS", "");

    expect(getEmbeddingConfiguration()).toEqual({
      dimensions: DEFAULT_EMBEDDING_DIMENSIONS,
      model: DEFAULT_EMBEDDING_MODEL,
    });
  });

  it("accepts a centralized override", () => {
    vi.stubEnv("OPENAI_EMBEDDING_MODEL", "test-embedding-model");
    vi.stubEnv("OPENAI_EMBEDDING_DIMENSIONS", "768");

    expect(getEmbeddingConfiguration()).toEqual({
      dimensions: 768,
      model: "test-embedding-model",
    });
  });

  it("rejects invalid dimensions", () => {
    vi.stubEnv("OPENAI_EMBEDDING_DIMENSIONS", "0");
    expect(() => getEmbeddingConfiguration()).toThrow(
      "Embedding dimensions must be a positive integer.",
    );
  });
});

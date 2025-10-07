import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { createPersistencePort } from "../src/persistence.js";

let tempDir: string;

async function createWorkspaceTmp(): Promise<string> {
  const root = join(process.cwd(), "tmp", "cli-tests");
  await mkdir(root, { recursive: true });
  return mkdtemp(join(root, "case-"));
}

beforeEach(async () => {
  tempDir = await createWorkspaceTmp();
});

afterEach(async () => {
  if (tempDir) {
    await rm(tempDir, { recursive: true, force: true });
  }
});

describe("cli persistence port", () => {
  it("saves and loads the high score using a JSON payload", async () => {
    const filePath = join(tempDir, "store", "high-score.json");
    const port = createPersistencePort(filePath);
    const { saveHighScore, loadHighScore } = port;

    if (!saveHighScore || !loadHighScore) {
      throw new Error("Persistence port is missing save/load implementations.");
    }

    await saveHighScore(42);
    const payload = await readFile(filePath, "utf8");

    expect(payload).toBe('{\n  "highScore": 42\n}\n');

    const value = await loadHighScore();
    expect(value).toBe(42);
  });

  it("returns zero when there is no stored high score", async () => {
    const filePath = join(tempDir, "missing", "score.json");
    const port = createPersistencePort(filePath);
    const { loadHighScore } = port;

    if (!loadHighScore) {
      throw new Error("Persistence port is missing load implementation.");
    }

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const value = await loadHighScore();

    expect(value).toBe(0);
    expect(warnSpy).not.toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it("parses legacy numeric payloads without logging warnings", async () => {
    const filePath = join(tempDir, "plain-number.txt");
    await writeFile(filePath, "17", "utf8");

    const port = createPersistencePort(filePath);
    const { loadHighScore } = port;

    if (!loadHighScore) {
      throw new Error("Persistence port is missing load implementation.");
    }

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const value = await loadHighScore();

    expect(value).toBe(17);
    expect(warnSpy).not.toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});

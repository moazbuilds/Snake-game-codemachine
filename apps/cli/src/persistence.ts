import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import type { PersistencePort } from "@snake-game/core";

import { resolveDataFile } from "./config.js";

type ScorePayload = {
  highScore: number;
};

function parseScorePayload(raw: string): number | null {
  try {
    const parsed = JSON.parse(raw) as Partial<ScorePayload>;
    if (typeof parsed.highScore === "number" && Number.isFinite(parsed.highScore)) {
      return parsed.highScore;
    }
  } catch {
    // fall through and try plain number parsing
  }
  const fallback = Number(raw);
  return Number.isFinite(fallback) ? fallback : null;
}

async function ensureDir(filePath: string): Promise<void> {
  await mkdir(dirname(filePath), { recursive: true });
}

export function createPersistencePort(filePath = resolveDataFile()): PersistencePort {
  return {
    async loadHighScore() {
      try {
        const contents = await readFile(filePath, "utf8");
        const value = parseScorePayload(contents);
        return value ?? 0;
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (code !== "ENOENT") {
          console.warn(`[snake-cli] Failed to load high score: ${String(error)}`);
        }
        return 0;
      }
    },
    async saveHighScore(score) {
      try {
        await ensureDir(filePath);
        const payload: ScorePayload = { highScore: score };
        await writeFile(filePath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
      } catch (error) {
        console.warn(`[snake-cli] Failed to persist high score: ${String(error)}`);
      }
    }
  };
}

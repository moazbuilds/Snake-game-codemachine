import { homedir } from "node:os";
import { join } from "node:path";

export const GRID_WIDTH = 20;
export const GRID_HEIGHT = 20;
export const INITIAL_LENGTH = 3;
export const DEFAULT_SPEED_MS = 140;

const DEFAULT_DATA_DIR = join(homedir(), ".snake-game-cli");

export function resolveDataFile(): string {
  const overrideDir = process.env.SNAKE_CLI_DATA_DIR;
  const dataDir = overrideDir && overrideDir.trim().length > 0 ? overrideDir : DEFAULT_DATA_DIR;
  return join(dataDir, "high-score.json");
}

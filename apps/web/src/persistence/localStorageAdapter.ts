import type { PersistencePort } from "@snake-game/core";

const HIGH_SCORE_KEY = "snake.web.highScore";

function readNumber(key: string): number | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw == null) return null;
    const parsed = JSON.parse(raw);
    const n = typeof parsed === "number" ? parsed : Number(parsed);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

function writeNumber(key: string, value: number): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

export function createLocalStoragePersistence(): PersistencePort {
  return {
    loadHighScore() {
      return readNumber(HIGH_SCORE_KEY) ?? 0;
    },
    saveHighScore(score) {
      writeNumber(HIGH_SCORE_KEY, score);
    }
  };
}

export type WebSettings = {
  speedMs: number;
};

const SETTINGS_KEY = "snake.web.settings";

export function loadSettings(): WebSettings | null {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WebSettings>;
    if (typeof parsed.speedMs === "number" && Number.isFinite(parsed.speedMs)) {
      return { speedMs: clampSpeed(parsed.speedMs) };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSettings(settings: WebSettings): void {
  try {
    const payload: WebSettings = { speedMs: clampSpeed(settings.speedMs) };
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

export function clampSpeed(speedMs: number): number {
  return Math.min(200, Math.max(100, Math.round(speedMs)));
}


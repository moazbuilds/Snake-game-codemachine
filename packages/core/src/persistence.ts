import { MaybePromise, PersistencePort } from "./types.js";

export function toPromise<T>(value: MaybePromise<T>): Promise<T> {
  return value instanceof Promise ? value : Promise.resolve(value);
}

export async function loadHighScoreSafely(persistence?: PersistencePort): Promise<number | null> {
  if (!persistence?.loadHighScore) {
    return null;
  }

  try {
    const value = await toPromise(persistence.loadHighScore());
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
  } catch (error) {
    console.warn("Failed to load high score:", error);
  }

  return null;
}

export async function saveHighScoreSafely(persistence: PersistencePort | undefined, score: number): Promise<void> {
  if (!persistence?.saveHighScore) {
    return;
  }

  try {
    await toPromise(persistence.saveHighScore(score));
  } catch (error) {
    console.warn("Failed to save high score:", error);
  }
}

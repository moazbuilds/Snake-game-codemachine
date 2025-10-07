import { Position, RandomGenerator } from "./types.js";
import { snakeOccupies } from "./snake.js";

export function spawnFood(
  width: number,
  height: number,
  snake: readonly Position[],
  rng: RandomGenerator
): Position | null {
  const emptyCells: Position[] = [];

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const pos = { x, y };
      if (!snakeOccupies(snake, pos)) {
        emptyCells.push(pos);
      }
    }
  }

  if (emptyCells.length === 0) {
    return null;
  }

  const index = rng.nextInt(emptyCells.length);
  return emptyCells[index];
}

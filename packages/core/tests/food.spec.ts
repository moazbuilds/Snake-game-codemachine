import { describe, expect, it } from "vitest";

import { spawnFood } from "../src/food.js";
import type { Position, RandomGenerator } from "../src/types.js";

function createIndexGenerator(indices: number[]): RandomGenerator {
  let cursor = 0;

  return {
    next() {
      return 0;
    },
    nextInt(maxExclusive: number) {
      const index = indices[cursor] ?? 0;
      cursor = Math.min(cursor + 1, indices.length);
      if (index >= maxExclusive) {
        throw new Error(`Requested index ${index} is outside the available range ${maxExclusive}.`);
      }
      return index;
    }
  };
}

function enumerateEmptyCells(width: number, height: number, snake: readonly Position[]): Position[] {
  const empty: Position[] = [];

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const occupied = snake.some((segment) => segment.x === x && segment.y === y);
      if (!occupied) {
        empty.push({ x, y });
      }
    }
  }

  return empty;
}

describe("spawnFood", () => {
  it("returns null when the grid has no free cells", () => {
    const snake = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 }
    ];

    const result = spawnFood(2, 2, snake, createIndexGenerator([0]));
    expect(result).toBeNull();
  });

  it("selects only unoccupied cells for food placement", () => {
    const snake = [
      { x: 1, y: 1 },
      { x: 1, y: 2 }
    ];
    const width = 3;
    const height = 3;
    const indices = [0, 1, 2, 3, 4, 5, 6];
    const rng = createIndexGenerator(indices);

    const expectedCells = enumerateEmptyCells(width, height, snake);
    const seen = new Set<string>();

    for (let i = 0; i < expectedCells.length; i += 1) {
      const food = spawnFood(width, height, snake, rng);
      expect(food).not.toBeNull();
      const key = `${food!.x},${food!.y}`;
      seen.add(key);
      const overlapping = snake.some((segment) => segment.x === food!.x && segment.y === food!.y);
      expect(overlapping).toBe(false);
    }

    expect(seen.size).toBe(expectedCells.length);
    const expectedKeys = expectedCells.map((pos) => `${pos.x},${pos.y}`);
    expect(seen).toEqual(new Set(expectedKeys));
  });
});

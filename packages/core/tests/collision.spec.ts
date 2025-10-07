import { describe, expect, it } from "vitest";

import { isOppositeDirection, willSelfCollide } from "../src/snake.js";
import { Direction } from "../src/types.js";

describe("collision utilities", () => {
  it("detects when the next head position overlaps the body", () => {
    const snake = [
      { x: 2, y: 2 },
      { x: 2, y: 3 },
      { x: 3, y: 3 },
      { x: 3, y: 2 }
    ];
    const nextHead = { x: 3, y: 3 };

    expect(willSelfCollide(snake, nextHead, true)).toBe(true);
  });

  it("ignores the tail segment when configured", () => {
    const snake = [
      { x: 5, y: 5 },
      { x: 5, y: 6 },
      { x: 5, y: 7 }
    ];
    const tail = { x: 5, y: 7 };

    expect(willSelfCollide(snake, tail, true)).toBe(false);
    expect(willSelfCollide(snake, tail, false)).toBe(true);
  });

  it("identifies opposite direction pairs", () => {
    expect(isOppositeDirection(Direction.Up, Direction.Down)).toBe(true);
    expect(isOppositeDirection(Direction.Left, Direction.Right)).toBe(true);
    expect(isOppositeDirection(Direction.Up, Direction.Left)).toBe(false);
  });
});

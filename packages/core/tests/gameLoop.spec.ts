import { describe, expect, it, vi } from "vitest";

import { SnakeGameEngine, Direction } from "../src/index.js";
import type { Position, RandomGenerator, RendererPort } from "../src/types.js";

function createRendererMock(): RendererPort & { draw: ReturnType<typeof vi.fn> } {
  return {
    draw: vi.fn()
  };
}

function computeSpawnIndex(target: Position, occupied: readonly Position[]): number {
  let index = 0;

  for (let y = 0; y < 20; y += 1) {
    for (let x = 0; x < 20; x += 1) {
      const blocked = occupied.some((segment) => segment.x === x && segment.y === y);
      if (blocked) {
        continue;
      }
      if (target.x === x && target.y === y) {
        return index;
      }
      index += 1;
    }
  }

  throw new Error("Target position is not available for spawning food.");
}

function createScriptedRandom(indices: number[]): RandomGenerator {
  let cursor = 0;

  return {
    next() {
      return 0;
    },
    nextInt(maxExclusive: number) {
      const index = indices[cursor] ?? 0;
      cursor = Math.min(cursor + 1, indices.length);
      if (index >= maxExclusive) {
        throw new Error(`Scripted random index ${index} exceeds upper bound ${maxExclusive}.`);
      }
      return index;
    }
  };
}

describe("SnakeGameEngine", () => {
  it("advances the snake forward and increments the tick when running", () => {
    const renderer = createRendererMock();
    const engine = new SnakeGameEngine({
      renderer,
      seed: 12345
    });

    engine.start();
    const state = engine.step();

    expect(state.tick).toBe(1);
    expect(state.status).toBe("running");
    expect(state.snake).toHaveLength(3);
    expect(state.snake[0]).toStrictEqual({ x: 11, y: 10 });
    expect(state.score).toBe(0);
    expect(renderer.draw).toHaveBeenCalledTimes(3);
  });

  it("grows the snake, increases the score, and respawns food after consumption", () => {
    const renderer = createRendererMock();
    const initialSnake: Position[] = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 }
    ];
    const foodAhead: Position = { x: 11, y: 10 };
    const firstFoodIndex = computeSpawnIndex(foodAhead, initialSnake);
    const rng = createScriptedRandom([firstFoodIndex, 0]);

    const engine = new SnakeGameEngine({
      renderer,
      randomGenerator: rng
    });

    engine.start();
    const state = engine.step();

    expect(state.tick).toBe(1);
    expect(state.snake).toHaveLength(4);
    expect(state.snake[0]).toStrictEqual(foodAhead);
    expect(state.score).toBe(1);
    expect(state.status).toBe("running");
    expect(state.food).not.toBeNull();

    const nextFood = state.food!;
    const overlapping = state.snake.some((segment) => segment.x === nextFood.x && segment.y === nextFood.y);
    expect(overlapping).toBe(false);
  });

  it("marks the game as over when the snake hits a wall", () => {
    const renderer = createRendererMock();
    const engine = new SnakeGameEngine({
      renderer,
      seed: 999
    });

    engine.start();
    let state = engine.getState();

    for (let i = 0; i < 25 && state.status === "running"; i += 1) {
      state = engine.step();
    }

    expect(state.status).toBe("over");
    expect(engine.isGameOver()).toBe(true);
    expect(state.snake[0]).toStrictEqual({ x: 19, y: 10 });
  });

  it("ends the game when the snake collides with itself", () => {
    const renderer = createRendererMock();
    const engine = new SnakeGameEngine({
      renderer,
      initialLength: 6
    });

    engine.start();
    engine.step();
    engine.setDirection(Direction.Down);
    engine.step();
    engine.setDirection(Direction.Left);
    engine.step();
    engine.setDirection(Direction.Up);
    const state = engine.step();

    expect(state.status).toBe("over");
    expect(engine.isGameOver()).toBe(true);
  });
});

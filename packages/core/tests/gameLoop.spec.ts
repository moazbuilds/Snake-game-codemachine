import { afterEach, describe, expect, it, vi } from "vitest";

import { SnakeGameEngine, GameLoop, Direction } from "../src/index.js";
import type { Clock, GameState, Position, RandomGenerator, RendererPort } from "../src/types.js";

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

interface FakeIntervalHandle {
  handler: () => void;
  intervalMs: number;
}

function createFakeClock() {
  const handles: FakeIntervalHandle[] = [];
  const setIntervalMock = vi.fn<Clock["setInterval"]>().mockImplementation((handler, intervalMs) => {
    const handle: FakeIntervalHandle = { handler, intervalMs };
    handles.push(handle);
    return handle;
  });
  const clearIntervalMock = vi.fn<Clock["clearInterval"]>();

  const clock: Clock = {
    setInterval: setIntervalMock,
    clearInterval: clearIntervalMock
  };

  return { clock, handles, setIntervalMock, clearIntervalMock };
}

function createEngine(renderer: RendererPort, seed = 2024): SnakeGameEngine {
  return new SnakeGameEngine({
    renderer,
    seed
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SnakeGameEngine", () => {
  it("advances the snake forward and increments the tick when running", () => {
    const renderer = createRendererMock();
    const engine = createEngine(renderer, 12345);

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

describe("GameLoop", () => {
  it("starts the engine once and schedules ticks using the provided clock", () => {
    const renderer = createRendererMock();
    const engine = createEngine(renderer, 31415);
    const fake = createFakeClock();
    const loop = new GameLoop(engine, fake.clock);
    const startSpy = vi.spyOn(engine, "start");
    const stepSpy = vi.spyOn(engine, "step");

    loop.start();

    expect(startSpy).toHaveBeenCalledTimes(1);
    expect(fake.setIntervalMock).toHaveBeenCalledTimes(1);
    expect(fake.setIntervalMock).toHaveBeenCalledWith(expect.any(Function), engine.getSpeed());

    fake.handles[0]?.handler();
    expect(stepSpy).toHaveBeenCalledTimes(1);

    loop.start();
    expect(fake.setIntervalMock).toHaveBeenCalledTimes(1);
  });

  it("clears the interval and pauses the engine when stopped", () => {
    const renderer = createRendererMock();
    const engine = createEngine(renderer, 27182);
    const fake = createFakeClock();
    const loop = new GameLoop(engine, fake.clock);
    const pauseSpy = vi.spyOn(engine, "pause");

    loop.start();
    const scheduledHandle = fake.handles[0];

    loop.stop();

    expect(pauseSpy).toHaveBeenCalledTimes(1);
    expect(fake.clearIntervalMock).toHaveBeenCalledTimes(1);
    expect(fake.clearIntervalMock).toHaveBeenCalledWith(scheduledHandle);
  });

  it("restarts the running interval when the speed changes", () => {
    const renderer = createRendererMock();
    const engine = createEngine(renderer, 16180);
    const fake = createFakeClock();
    const loop = new GameLoop(engine, fake.clock);

    loop.start();
    fake.setIntervalMock.mockClear();
    fake.clearIntervalMock.mockClear();

    const applied = loop.setSpeed(120);

    expect(applied).toBe(120);
    expect(engine.getSpeed()).toBe(120);
    expect(fake.clearIntervalMock).toHaveBeenCalledTimes(1);
    expect(fake.setIntervalMock).toHaveBeenCalledTimes(1);
    expect(fake.setIntervalMock).toHaveBeenCalledWith(expect.any(Function), 120);
  });

  it("returns the engine step result when ticking manually", () => {
    const renderer = createRendererMock();
    const engine = createEngine(renderer, 42424);
    const fake = createFakeClock();
    const loop = new GameLoop(engine, fake.clock);
    const sentinelState: GameState = {
      width: 20,
      height: 20,
      speedMs: 150,
      tick: 99,
      snake: [{ x: 5, y: 5 }],
      direction: Direction.Right,
      food: { x: 7, y: 5 },
      score: 42,
      highScore: 100,
      status: "running"
    };
    const stepSpy = vi.spyOn(engine, "step").mockReturnValueOnce(sentinelState);

    const state = loop.tick();

    expect(state).toBe(sentinelState);
    expect(stepSpy).toHaveBeenCalledTimes(1);
  });
});

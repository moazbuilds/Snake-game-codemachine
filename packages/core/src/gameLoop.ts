import { spawnFood } from "./food.js";
import { createRandomGenerator } from "./random.js";
import { advanceSnake, computeNextHead, isOppositeDirection, willSelfCollide } from "./snake.js";
import {
  cloneForPublicState,
  createGameConfig,
  createInitialInternalState,
  InternalState
} from "./state.js";
import type {
  Clock,
  Direction,
  GameConfig,
  GameState,
  GameStatus,
  PersistencePort,
  RendererPort,
  RandomGenerator,
  SnakeGameHooks,
  SnakeGameOptions
} from "./types.js";
import { loadHighScoreSafely, saveHighScoreSafely } from "./persistence.js";

function positionsEqual(a: { x: number; y: number } | null, b: { x: number; y: number } | null): boolean {
  if (!a || !b) {
    return false;
  }
  return a.x === b.x && a.y === b.y;
}

function isOutOfBounds(config: GameConfig, position: { x: number; y: number }): boolean {
  return position.x < 0 || position.x >= config.width || position.y < 0 || position.y >= config.height;
}

type IntervalHandle = ReturnType<typeof setInterval>;

const defaultClock: Clock = {
  setInterval(handler, intervalMs) {
    return setInterval(handler, intervalMs);
  },
  clearInterval(handle) {
    clearInterval(handle as IntervalHandle);
  }
};

export class SnakeGameEngine {
  private config: GameConfig;
  private readonly renderer: RendererPort;
  private readonly persistence?: PersistencePort;
  private readonly hooks?: SnakeGameHooks;
  private random: RandomGenerator;
  private readonly randomFactory: () => RandomGenerator;
  private state: InternalState;

  constructor(options: SnakeGameOptions) {
    this.renderer = options.renderer;
    this.persistence = options.persistence;
    this.hooks = options.hooks;

    this.config = createGameConfig({
      width: options.width,
      height: options.height,
      initialLength: options.initialLength,
      speedMs: options.speedMs,
      initialDirection: options.initialDirection
    });

    if (options.randomGenerator) {
      const provided = options.randomGenerator;
      this.randomFactory = () => provided;
      this.random = provided;
    } else {
      const seed = options.seed;
      this.randomFactory = () => createRandomGenerator(seed);
      this.random = this.randomFactory();
    }

    this.state = createInitialInternalState(this.config, this.random, 0);

    this.publishState();
    void this.initializeHighScore();
  }

  private async initializeHighScore(): Promise<void> {
    const storedScore = await loadHighScoreSafely(this.persistence);
    if (typeof storedScore === "number" && storedScore > this.state.highScore) {
      this.state.highScore = storedScore;
      this.publishState();
    }
  }

  start(): void {
    if (this.state.status === "running") {
      return;
    }

    if (this.state.status === "over" || this.state.status === "won") {
      this.reset();
    }

    this.state.status = "running";
    this.publishState();
  }

  pause(): void {
    if (this.state.status !== "running") {
      return;
    }
    this.state.status = "idle";
    this.publishState();
  }

  reset(): void {
    const highScore = this.state.highScore;
    this.random = this.randomFactory();
    this.state = createInitialInternalState(this.config, this.random, highScore ?? 0);
    this.publishState();
  }

  setDirection(direction: Direction): void {
    if (this.state.status === "over" || this.state.status === "won") {
      return;
    }

    const current = this.state.pendingDirection ?? this.state.direction;
    if (direction === current || isOppositeDirection(direction, current)) {
      return;
    }

    this.state.pendingDirection = direction;
  }

  getState(): GameState {
    return cloneForPublicState(this.config, this.state);
  }

  getConfig(): GameConfig {
    return { ...this.config };
  }

  getSpeed(): number {
    return this.config.speedMs;
  }

  setSpeed(speedMs: number): number {
    const normalized = Math.min(200, Math.max(100, Math.round(speedMs)));
    if (normalized === this.config.speedMs) {
      return this.config.speedMs;
    }

    this.config = {
      ...this.config,
      speedMs: normalized
    };
    this.publishState();
    return this.config.speedMs;
  }

  isGameOver(): boolean {
    return this.state.status === "over" || this.state.status === "won";
  }

  step(): GameState {
    if (this.state.status !== "running") {
      return this.publishState();
    }

    if (this.state.pendingDirection) {
      this.state.direction = this.state.pendingDirection;
      this.state.pendingDirection = null;
    }

    const nextHead = computeNextHead(this.state.snake[0], this.state.direction);

    if (isOutOfBounds(this.config, nextHead)) {
      return this.finishGame("over");
    }

    const willGrow = positionsEqual(nextHead, this.state.food);

    if (willSelfCollide(this.state.snake, nextHead, !willGrow)) {
      return this.finishGame("over");
    }

    const updatedSnake = advanceSnake(this.state.snake, this.state.direction, willGrow);
    let food = this.state.food;
    let status: GameStatus = this.state.status;

    if (willGrow) {
      food = spawnFood(this.config.width, this.config.height, updatedSnake, this.random);
      if (!food) {
        status = "won";
      }
    }

    const score = Math.max(0, updatedSnake.length - this.config.initialLength);

    if (score > this.state.highScore) {
      this.state.highScore = score;
      void saveHighScoreSafely(this.persistence, score);
    }

    this.state.snake = updatedSnake;
    this.state.food = food;
    this.state.score = score;
    this.state.tick += 1;
    this.state.status = status;

    if (status === "won") {
      return this.finishGame("won");
    }

    return this.publishState();
  }

  private finishGame(status: Exclude<GameStatus, "idle" | "running">): GameState {
    if (this.state.status !== status) {
      this.state.status = status;
    }
    const snapshot = this.publishState();
    this.hooks?.onGameOver?.(snapshot);
    return snapshot;
  }

  private publishState(): GameState {
    const snapshot = cloneForPublicState(this.config, this.state);
    this.renderer.draw(snapshot);
    this.hooks?.onStateChange?.(snapshot);
    return snapshot;
  }
}

export class GameLoop {
  private intervalHandle: unknown = null;
  private readonly engine: SnakeGameEngine;
  private readonly clock: Clock;

  constructor(engine: SnakeGameEngine, clock: Clock = defaultClock) {
    this.engine = engine;
    this.clock = clock;
  }

  start(): void {
    if (this.intervalHandle) {
      return;
    }

    this.engine.start();
    this.intervalHandle = this.clock.setInterval(() => {
      this.engine.step();
    }, this.engine.getSpeed());
  }

  stop(): void {
    if (!this.intervalHandle) {
      return;
    }
    this.clock.clearInterval(this.intervalHandle);
    this.intervalHandle = null;
    this.engine.pause();
  }

  tick(): GameState {
    return this.engine.step();
  }

  isRunning(): boolean {
    return this.intervalHandle != null;
  }

  setSpeed(speedMs: number): number {
    const applied = this.engine.setSpeed(speedMs);
    if (this.intervalHandle) {
      this.clock.clearInterval(this.intervalHandle);
      this.intervalHandle = this.clock.setInterval(() => {
        this.engine.step();
      }, applied);
    }
    return applied;
  }
}

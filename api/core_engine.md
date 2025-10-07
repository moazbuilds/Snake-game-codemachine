# Core Engine API Reference

This document describes the public TypeScript API of the shared Snake Game core engine. The engine is UI‑agnostic and powers both the terminal (CLI) and web (SPA) adapters via simple ports for rendering, input, persistence, and timing.

- Package: `@snake-game/core`
- Entry: `packages/core/src/index.ts`
- Grid: 20x20 by default (configurable, but adapters should use 20x20)
- Initial length: 3 segments (configurable)
- Speed: clamped to 100–200 ms per tick

## Installation

- Monorepo import (internal): `import { SnakeGameEngine } from "@snake-game/core"`
- External usage (after publishing): `npm i @snake-game/core`

## Quick Start

```ts
import { SnakeGameEngine, GameLoop, Direction } from "@snake-game/core";
import type { RendererPort } from "@snake-game/core";

const renderer: RendererPort = {
  draw(state) {
    // Render the frame (CLI, canvas, etc.)
    // state contains width, height, snake segments, food, score, etc.
  }
};

const engine = new SnakeGameEngine({
  renderer,
  // optional: speedMs, initialLength, width/height, seed, persistence, hooks
});

// Drive with a fixed-interval loop (100–200 ms enforced)
const loop = new GameLoop(engine);
loop.start();

// Input handling example
window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowUp" || e.key.toLowerCase() === "w") engine.setDirection(Direction.Up);
  if (e.key === "ArrowDown" || e.key.toLowerCase() === "s") engine.setDirection(Direction.Down);
  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") engine.setDirection(Direction.Left);
  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") engine.setDirection(Direction.Right);
});
```

## Public Types

```ts
export enum Direction { Up = "up", Down = "down", Left = "left", Right = "right" }

export interface Position { readonly x: number; readonly y: number }

export type GameStatus = "idle" | "running" | "over" | "won";

export interface GameConfig {
  readonly width: number;            // grid width (default 20)
  readonly height: number;           // grid height (default 20)
  readonly initialLength: number;    // default 3
  readonly speedMs: number;          // clamped to [100, 200]
  readonly initialDirection: Direction;
}

export interface GameState {
  readonly width: number;
  readonly height: number;
  readonly speedMs: number;
  readonly tick: number;                  // increases each step while running
  readonly snake: ReadonlyArray<Position>;// head at index 0
  readonly direction: Direction;          // current applied direction
  readonly food: Position | null;         // null when board is full (win)
  readonly score: number;                 // snake.length - initialLength
  readonly highScore: number;             // persisted best score
  readonly status: GameStatus;            // idle | running | over | won
}

export interface RendererPort {
  draw(state: GameState): void;           // called every publish
  clear?(): void;                         // optional cleanup
}

export interface PersistencePort {
  loadHighScore?(): number | Promise<number | null | undefined>;
  saveHighScore?(score: number): void | Promise<void>;
}

export interface SnakeGameHooks {
  onGameOver?(state: GameState): void;    // invoked when status becomes over|won
  onStateChange?(state: GameState): void; // invoked on each publish
}

export interface SnakeGameOptions extends Partial<Omit<GameConfig, "initialDirection">> {
  renderer: RendererPort;
  persistence?: PersistencePort;
  randomGenerator?: RandomGenerator;      // deterministic tests
  seed?: number | string;                 // used if randomGenerator not provided
  initialDirection?: Direction;           // default Right
  hooks?: SnakeGameHooks;
}

export interface Clock {
  setInterval(handler: () => void, intervalMs: number): unknown;
  clearInterval(handle: unknown): void;
}
```

## Engine

```ts
class SnakeGameEngine {
  constructor(options: SnakeGameOptions);
  start(): void;               // transitions idle/over/won -> running; resets when over/won
  pause(): void;               // running -> idle (no movement)
  reset(): void;               // reinitializes state, preserves highScore
  step(): GameState;           // advances one tick if running; publishes state
  getState(): GameState;       // snapshot of current public state
  getConfig(): GameConfig;     // copy of current config
  getSpeed(): number;          // ms per tick
  setSpeed(ms: number): number;// clamps to [100, 200], returns applied
  setDirection(dir: Direction): void; // ignores same/opposite; queues until next step
  isGameOver(): boolean;       // true when status is over or won
}
```

- Movement and collisions follow classic Snake rules.
- Eating food grows the snake and increases `score` by 1.
- Food spawns only on empty cells; when the board is full, `status` becomes `"won"`.
- High score loads on init and persists when beaten (if `persistence` provided).

## Game Loop

```ts
class GameLoop {
  constructor(engine: SnakeGameEngine, clock?: Clock);
  start(): void;               // begins fixed-interval ticking and starts engine
  stop(): void;                // stops ticking and pauses engine
  tick(): GameState;           // manual single-step; useful for tests
  isRunning(): boolean;        // whether interval is active
  setSpeed(ms: number): number;// updates interval and engine speed (clamped)
}
```

- Default `clock` uses `setInterval`/`clearInterval`.
- Use manual `tick()` for deterministic tests or custom render timing.

## Randomness

```ts
import { createRandomGenerator } from "@snake-game/core";

const rng = createRandomGenerator(1234); // seed number|string
new SnakeGameEngine({ renderer, randomGenerator: rng });
```

- Provide a `RandomGenerator` or `seed` for reproducible behavior in tests.

## Minimal Adapters

Renderer example:

```ts
const renderer: RendererPort = {
  draw(state) {
    console.log(`Tick ${state.tick} Score ${state.score}`);
  },
  clear() {
    console.clear();
  }
};
```

Persistence example (CLI):

```ts
import { promises as fs } from "node:fs";

const persistence: PersistencePort = {
  async loadHighScore() {
    try { return Number(await fs.readFile(".score", "utf8")) || 0; } catch { return 0; }
  },
  async saveHighScore(score) {
    await fs.writeFile(".score", String(score));
  }
};
```

## Behavior Guarantees

- Grid bounds and self‑collision terminate the game with `status: "over"`.
- `setDirection` rejects immediate 180° reversals.
- `setSpeed` always clamps to `[100, 200]` ms and updates loop interval if running.
- Public `GameState` is immutable from consumer perspective (snapshotted data).

## Versioning

- API surface is stable for 0.x within this repository; breaking changes will update package minor version until 1.0.


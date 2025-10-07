export type MaybePromise<T> = T | Promise<T>;

export enum Direction {
  Up = "up",
  Down = "down",
  Left = "left",
  Right = "right"
}

export interface Position {
  readonly x: number;
  readonly y: number;
}

export type GameStatus = "idle" | "running" | "over" | "won";

export interface GameConfig {
  readonly width: number;
  readonly height: number;
  readonly initialLength: number;
  readonly speedMs: number;
  readonly initialDirection: Direction;
}

export interface GameState {
  readonly width: number;
  readonly height: number;
  readonly speedMs: number;
  readonly tick: number;
  readonly snake: ReadonlyArray<Position>;
  readonly direction: Direction;
  readonly food: Position | null;
  readonly score: number;
  readonly highScore: number;
  readonly status: GameStatus;
}

export interface RandomGenerator {
  next(): number;
  nextInt(maxExclusive: number): number;
}

export interface RendererPort {
  draw(state: GameState): void;
  clear?(): void;
}

export interface PersistencePort {
  loadHighScore?(): MaybePromise<number | null | undefined>;
  saveHighScore?(score: number): MaybePromise<void>;
}

export interface SnakeGameHooks {
  onGameOver?(state: GameState): void;
  onStateChange?(state: GameState): void;
}

export interface SnakeGameOptions extends Partial<Omit<GameConfig, "initialDirection">> {
  renderer: RendererPort;
  persistence?: PersistencePort;
  randomGenerator?: RandomGenerator;
  seed?: number | string;
  initialDirection?: Direction;
  hooks?: SnakeGameHooks;
}

export interface Clock {
  setInterval(handler: () => void, intervalMs: number): unknown;
  clearInterval(handle: unknown): void;
}

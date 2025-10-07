import { spawnFood } from "./food.js";
import { createInitialSnake } from "./snake.js";
import { Direction, GameConfig, GameState, GameStatus, Position, RandomGenerator } from "./types.js";

export interface InternalState {
  snake: Position[];
  direction: Direction;
  pendingDirection: Direction | null;
  food: Position | null;
  score: number;
  highScore: number;
  status: GameStatus;
  tick: number;
}

function chooseInitialHead(width: number, height: number, direction: Direction, length: number): Position {
  const horizontal = direction === Direction.Left || direction === Direction.Right;
  const centerX = Math.floor(width / 2);
  const centerY = Math.floor(height / 2);

  if (horizontal) {
    const maxOffset = Math.floor((length - 1) / 2);
    const headX = Math.min(width - 1 - maxOffset, Math.max(maxOffset, centerX));
    return { x: headX, y: centerY };
  }

  const maxOffset = Math.floor((length - 1) / 2);
  const headY = Math.min(height - 1 - maxOffset, Math.max(maxOffset, centerY));
  return { x: centerX, y: headY };
}

export function createGameConfig(options: Partial<Omit<GameConfig, "initialDirection">> & { initialDirection?: Direction } = {}): GameConfig {
  const width = options.width ?? 20;
  const height = options.height ?? 20;
  const initialLength = options.initialLength ?? 3;
  const speedMs = options.speedMs ?? 150;
  const initialDirection = options.initialDirection ?? Direction.Right;

  if (width !== 20 || height !== 20) {
    console.warn("SnakeGameEngine enforces a 20x20 grid; overriding provided dimensions.");
  }

  const boundedLength = Math.min(initialLength, 20 * 20);
  const normalizedLength = Math.max(3, Math.max(1, boundedLength));
  const normalizedSpeed = Math.min(200, Math.max(100, speedMs));

  const normalizedConfig: GameConfig = {
    width: 20,
    height: 20,
    initialLength: normalizedLength,
    speedMs: normalizedSpeed,
    initialDirection
  };

  return normalizedConfig;
}

export function createInitialInternalState(
  config: GameConfig,
  rng: RandomGenerator,
  highScore = 0
): InternalState {
  const head = chooseInitialHead(config.width, config.height, config.initialDirection, config.initialLength);
  const snake = createInitialSnake(config.initialLength, head, config.initialDirection);
  const food = spawnFood(config.width, config.height, snake, rng);

  return {
    snake,
    direction: config.initialDirection,
    pendingDirection: null,
    food,
    score: 0,
    highScore,
    status: "idle",
    tick: 0
  };
}

export function cloneForPublicState(config: GameConfig, state: InternalState): GameState {
  return {
    width: config.width,
    height: config.height,
    speedMs: config.speedMs,
    tick: state.tick,
    snake: state.snake.map((segment) => ({ ...segment })),
    direction: state.direction,
    food: state.food ? { ...state.food } : null,
    score: state.score,
    highScore: state.highScore,
    status: state.status
  };
}

import { Direction, Position } from "./types.js";

export const DIRECTION_VECTORS: Record<Direction, { dx: number; dy: number }> = {
  [Direction.Up]: { dx: 0, dy: -1 },
  [Direction.Down]: { dx: 0, dy: 1 },
  [Direction.Left]: { dx: -1, dy: 0 },
  [Direction.Right]: { dx: 1, dy: 0 }
};

export function isOppositeDirection(a: Direction, b: Direction): boolean {
  return (
    (a === Direction.Up && b === Direction.Down) ||
    (a === Direction.Down && b === Direction.Up) ||
    (a === Direction.Left && b === Direction.Right) ||
    (a === Direction.Right && b === Direction.Left)
  );
}

export function computeNextHead(head: Position, direction: Direction): Position {
  const vector = DIRECTION_VECTORS[direction];
  return {
    x: head.x + vector.dx,
    y: head.y + vector.dy
  };
}

export function createInitialSnake(length: number, head: Position, direction: Direction): Position[] {
  const vector = DIRECTION_VECTORS[direction];
  const segments: Position[] = [];

  for (let i = 0; i < length; i += 1) {
    segments.push({
      x: head.x - vector.dx * i,
      y: head.y - vector.dy * i
    });
  }

  return segments;
}

export function advanceSnake(snake: readonly Position[], direction: Direction, grow: boolean): Position[] {
  const newHead = computeNextHead(snake[0], direction);
  const segments: Position[] = [newHead, ...snake];

  if (!grow) {
    segments.pop();
  }

  return segments;
}

export function willSelfCollide(
  snake: readonly Position[],
  nextHead: Position,
  ignoreTail = false
): boolean {
  const upperBound = ignoreTail ? snake.length - 1 : snake.length;
  for (let i = 0; i < upperBound; i += 1) {
    const segment = snake[i];
    if (segment.x === nextHead.x && segment.y === nextHead.y) {
      return true;
    }
  }
  return false;
}

export function snakeOccupies(snake: readonly Position[], position: Position): boolean {
  return snake.some((segment) => segment.x === position.x && segment.y === position.y);
}

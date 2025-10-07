import type { GameState, RendererPort } from "@snake-game/core";

const BACKGROUND_COLOR = "#0f172a";
const GRID_COLOR = "rgba(148, 163, 184, 0.12)";
const SNAKE_HEAD_COLOR = "#22d3ee";
const SNAKE_BODY_COLOR = "#38bdf8";
const FOOD_COLOR = "#f87171";

function resizeCanvas(canvas: HTMLCanvasElement): { context: CanvasRenderingContext2D; scale: number } {
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Failed to acquire 2D rendering context");
  }

  const dpr = window.devicePixelRatio || 1;
  const displayWidth = Math.floor(canvas.clientWidth * dpr);
  const displayHeight = Math.floor(canvas.clientHeight * dpr);

  if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
    canvas.width = displayWidth;
    canvas.height = displayHeight;
  }

  context.resetTransform();
  context.scale(dpr, dpr);

  return { context, scale: dpr };
}

function drawGrid(context: CanvasRenderingContext2D, state: GameState, cellSize: number): void {
  context.strokeStyle = GRID_COLOR;
  context.lineWidth = 1;
  context.beginPath();

  for (let x = 0; x <= state.width; x += 1) {
    const posX = Math.round(x * cellSize) + 0.5;
    context.moveTo(posX, 0);
    context.lineTo(posX, state.height * cellSize);
  }

  for (let y = 0; y <= state.height; y += 1) {
    const posY = Math.round(y * cellSize) + 0.5;
    context.moveTo(0, posY);
    context.lineTo(state.width * cellSize, posY);
  }

  context.stroke();
}

function drawSnake(context: CanvasRenderingContext2D, state: GameState, cellSize: number): void {
  const [head, ...body] = state.snake;

  if (head) {
    context.fillStyle = SNAKE_HEAD_COLOR;
    context.fillRect(head.x * cellSize, head.y * cellSize, cellSize, cellSize);
  }

  if (body.length > 0) {
    context.fillStyle = SNAKE_BODY_COLOR;
    for (const segment of body) {
      context.fillRect(segment.x * cellSize, segment.y * cellSize, cellSize, cellSize);
    }
  }
}

function drawFood(context: CanvasRenderingContext2D, state: GameState, cellSize: number): void {
  if (!state.food) {
    return;
  }

  context.fillStyle = FOOD_COLOR;
  const margin = cellSize * 0.2;
  context.beginPath();
  context.roundRect(
    state.food.x * cellSize + margin,
    state.food.y * cellSize + margin,
    cellSize - margin * 2,
    cellSize - margin * 2,
    cellSize * 0.2
  );
  context.fill();
}

export function createCanvasRenderer(canvas: HTMLCanvasElement): RendererPort {
  resizeCanvas(canvas);

  const draw = (state: GameState) => {
    const { context: ctx } = resizeCanvas(canvas);
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || canvas.width / dpr;
    const height = canvas.clientHeight || canvas.height / dpr;

    const cellWidth = width / state.width;
    const cellHeight = height / state.height;
    const cellSize = Math.min(cellWidth, cellHeight);

    ctx.save();
    ctx.fillStyle = BACKGROUND_COLOR;
    ctx.fillRect(0, 0, width, height);

    drawGrid(ctx, state, cellSize);
    drawSnake(ctx, state, cellSize);
    drawFood(ctx, state, cellSize);

    ctx.restore();
  };

  const clear = () => {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  };

  return {
    draw,
    clear
  };
}

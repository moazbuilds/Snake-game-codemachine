import blessed from "blessed";
import type { Widgets } from "blessed";

import type { GameState, RendererPort } from "@snake-game/core";

interface RendererElements {
  screen: Widgets.Screen;
  boardBox: Widgets.BoxElement;
  statsBox: Widgets.BoxElement;
  messageBox: Widgets.BoxElement;
  helpBox: Widgets.BoxElement;
}

const HEAD_CELL = "{green-bg}{bold}  {/}";
const BODY_CELL = "{green-bg}  {/}";
const FOOD_CELL = "{red-bg}  {/}";
const EMPTY_CELL = "  ";

function createLayout(screen: Widgets.Screen, width: number, height: number): RendererElements {
  const boardWidth = width * 2;
  const boardHeight = height;
  const sidebarLeft = boardWidth + 3;
  const sidebarWidth = 32;

  const boardBox = blessed.box({
    parent: screen,
    top: 0,
    left: 0,
    width: boardWidth + 2,
    height: boardHeight + 2,
    label: " Snake ",
    border: "line",
    tags: true,
    style: {
      border: { fg: "green" }
    }
  });

  const statsBox = blessed.box({
    parent: screen,
    top: 0,
    left: sidebarLeft,
    width: sidebarWidth,
    height: 7,
    label: " Stats ",
    border: "line",
    tags: true
  });

  const messageBox = blessed.box({
    parent: screen,
    top: 7,
    left: sidebarLeft,
    width: sidebarWidth,
    height: 6,
    label: " Status ",
    border: "line",
    tags: true
  });

  const helpBox = blessed.box({
    parent: screen,
    top: 13,
    left: sidebarLeft,
    width: sidebarWidth,
    bottom: 0,
    border: "line",
    label: " Controls ",
    tags: true,
    content: [
      " Arrow / WASD  : Move",
      " Space / P     : Pause / Resume",
      " R             : Reset",
      " Q / Esc / ^C  : Quit"
    ].join("\n")
  });

  return { screen, boardBox, statsBox, messageBox, helpBox };
}

function buildBoard(state: GameState): string {
  const { width, height, snake, food } = state;
  const head = snake[0];
  const occupied = new Set<string>();

  for (let i = 1; i < snake.length; i += 1) {
    occupied.add(`${snake[i].x}:${snake[i].y}`);
  }

  const lines: string[] = [];

  for (let y = 0; y < height; y += 1) {
    let row = "";
    for (let x = 0; x < width; x += 1) {
      if (head && x === head.x && y === head.y) {
        row += HEAD_CELL;
      } else if (occupied.has(`${x}:${y}`)) {
        row += BODY_CELL;
      } else if (food && food.x === x && food.y === y) {
        row += FOOD_CELL;
      } else {
        row += EMPTY_CELL;
      }
    }
    lines.push(row);
  }

  return lines.join("\n");
}

function formatStats(state: GameState): string {
  const status = state.status === "running" ? "RUNNING" : state.status.toUpperCase();
  return [
    `{bold}Tick:{/} ${state.tick}`,
    `{bold}Score:{/} ${state.score}`,
    `{bold}High:{/} ${state.highScore}`,
    `{bold}Speed:{/} ${state.speedMs} ms`,
    `{bold}Status:{/} ${status}`
  ].join("\n");
}

function formatStatusMessage(state: GameState): string {
  switch (state.status) {
    case "idle":
      return "Press Space to resume.";
    case "running":
      return "Eat food, avoid walls and yourself!";
    case "over":
      return "Game over! Press R to restart.";
    case "won":
      return "Perfect! Board cleared. Press R to play again.";
    default:
      return "";
  }
}

export function createRenderer(screen: Widgets.Screen, width: number, height: number): RendererPort {
  const elements = createLayout(screen, width, height);
  elements.screen.program.clear();

  return {
    draw(state) {
      elements.boardBox.setContent(buildBoard(state));
      elements.statsBox.setContent(formatStats(state));
      elements.messageBox.setContent(formatStatusMessage(state));
      elements.screen.render();
    },
    clear() {
      elements.boardBox.setContent("");
      elements.statsBox.setContent("");
      elements.messageBox.setContent("");
      elements.helpBox.setContent("");
      elements.screen.render();
    }
  };
}

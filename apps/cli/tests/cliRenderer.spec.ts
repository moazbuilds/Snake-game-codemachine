import { beforeEach, describe, expect, it, vi } from "vitest";

import type { GameState } from "@snake-game/core";
import { Direction } from "@snake-game/core";

import type { Widgets } from "blessed";
import { createRenderer } from "../src/renderer.js";

interface BoxMock {
  label: string;
  content: string;
  setContent: ReturnType<typeof vi.fn<[string], void>>;
}

const boxRegistry = new Map<string, BoxMock>();

vi.mock("blessed", () => {
  const createBox = (options: { label?: string; content?: string } = {}) => {
    const label = typeof options.label === "string" ? options.label.trim() : "";
    const box: BoxMock = {
      label,
      content: options.content ?? "",
      setContent: vi.fn((value: string) => {
        box.content = value;
      })
    };
    const key = label.length > 0 ? label : `box-${boxRegistry.size}`;
    boxRegistry.set(key, box);
    return box;
  };

  return {
    default: {
      box: vi.fn(createBox)
    }
  };
});

function getBox(label: string): BoxMock {
  const box = boxRegistry.get(label);
  if (!box) {
    throw new Error(`Box with label "${label}" was not created.`);
  }
  return box;
}

function createMockScreen(): Widgets.Screen {
  return {
    program: {
      clear: vi.fn()
    },
    render: vi.fn()
  } as unknown as Widgets.Screen;
}

describe("cli renderer", () => {
  beforeEach(() => {
    boxRegistry.clear();
    vi.clearAllMocks();
  });

  it("renders the board, stats, and status message for a running game", () => {
    const screen = createMockScreen();
    const renderer = createRenderer(screen, 4, 3);

    expect(screen.program.clear).toHaveBeenCalledTimes(1);

    const state: GameState = {
      width: 4,
      height: 3,
      speedMs: 120,
      tick: 5,
      direction: Direction.Right,
      snake: [
        { x: 1, y: 1 },
        { x: 0, y: 1 },
        { x: 0, y: 2 }
      ],
      food: { x: 3, y: 0 },
      score: 7,
      highScore: 10,
      status: "running"
    };

    renderer.draw(state);

    const boardBox = getBox("Snake");
    const statsBox = getBox("Stats");
    const messageBox = getBox("Status");

    expect(boardBox.setContent).toHaveBeenCalledTimes(1);
    const boardContent = boardBox.content.split("\n");
    expect(boardContent).toHaveLength(3);
    expect(boardContent[0]).toContain("{red-bg}");
    expect(boardContent[1]).toContain("{green-bg}{bold}");
    expect(boardContent[1]).toContain("{green-bg}  {/}");

    expect(statsBox.content).toBe(
      [
        "{bold}Tick:{/} 5",
        "{bold}Score:{/} 7",
        "{bold}High:{/} 10",
        "{bold}Speed:{/} 120 ms",
        "{bold}Status:{/} RUNNING"
      ].join("\n")
    );

    expect(messageBox.content).toBe("Eat food, avoid walls and yourself!");
    expect(screen.render).toHaveBeenCalledTimes(1);
  });

  it("shows a game over message when the player loses", () => {
    const screen = createMockScreen();
    const renderer = createRenderer(screen, 4, 3);

    const state: GameState = {
      width: 4,
      height: 3,
      speedMs: 140,
      tick: 17,
      direction: Direction.Up,
      snake: [
        { x: 0, y: 0 },
        { x: 0, y: 1 },
        { x: 0, y: 2 }
      ],
      food: null,
      score: 3,
      highScore: 9,
      status: "over"
    };

    renderer.draw(state);

    const messageBox = getBox("Status");
    expect(messageBox.content).toBe("Game over! Press R to restart.");
  });

  it("clears all boxes and rerenders when clear is invoked", () => {
    const screen = createMockScreen();
    const renderer = createRenderer(screen, 4, 3);

    renderer.draw({
      width: 4,
      height: 3,
      speedMs: 140,
      tick: 1,
      direction: Direction.Right,
      snake: [
        { x: 1, y: 1 },
        { x: 0, y: 1 },
        { x: 0, y: 2 }
      ],
      food: null,
      score: 0,
      highScore: 0,
      status: "running"
    });

    renderer.clear?.();

    const boardBox = getBox("Snake");
    const statsBox = getBox("Stats");
    const messageBox = getBox("Status");
    const helpBox = getBox("Controls");

    expect(boardBox.setContent).toHaveBeenLastCalledWith("");
    expect(statsBox.setContent).toHaveBeenLastCalledWith("");
    expect(messageBox.setContent).toHaveBeenLastCalledWith("");
    expect(helpBox.setContent).toHaveBeenLastCalledWith("");
    expect(screen.render).toHaveBeenCalledTimes(2);
  });
});

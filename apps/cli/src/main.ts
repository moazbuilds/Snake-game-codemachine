import blessed from "blessed";

import { GameLoop, SnakeGameEngine } from "@snake-game/core";

import { DEFAULT_SPEED_MS, GRID_HEIGHT, GRID_WIDTH, INITIAL_LENGTH } from "./config.js";
import { registerInputHandlers } from "./input.js";
import { createPersistencePort } from "./persistence.js";
import { createRenderer } from "./renderer.js";

function createScreen(): blessed.Widgets.Screen {
  const screen = blessed.screen({
    smartCSR: true,
    title: "Snake Game CLI",
    fullUnicode: true
  });
  screen.program.hideCursor();
  return screen;
}

async function main(): Promise<void> {
  const screen = createScreen();
  const renderer = createRenderer(screen, GRID_WIDTH, GRID_HEIGHT);
  const persistence = createPersistencePort();

  let loop: GameLoop | null = null;
  let teardownInput: () => void = () => {};
  let exiting = false;

  const engine = new SnakeGameEngine({
    width: GRID_WIDTH,
    height: GRID_HEIGHT,
    initialLength: INITIAL_LENGTH,
    speedMs: DEFAULT_SPEED_MS,
    renderer,
    persistence,
    hooks: {
      onGameOver: () => {
        loop?.stop();
      }
    }
  });

  loop = new GameLoop(engine);

  const cleanup = (exitCode?: number) => {
    if (exiting) {
      return;
    }
    exiting = true;
    teardownInput();
    loop?.stop();
    renderer.clear?.();
    try {
      screen.program.showCursor();
      screen.destroy();
    } catch {
      // ignore destroy errors during shutdown
    }
    if (typeof exitCode === "number") {
      process.exit(exitCode);
    }
  };

  teardownInput = registerInputHandlers({
    screen,
    engine,
    loop,
    onQuit: () => {
      cleanup(0);
    }
  });

  process.once("SIGINT", () => {
    cleanup(0);
  });

  screen.once("destroy", () => {
    teardownInput();
    loop?.stop();
  });

  loop.start();
  screen.render();
}

main().catch((error) => {
  console.error("[snake-cli] Fatal error:\n", error);
  process.exit(1);
});

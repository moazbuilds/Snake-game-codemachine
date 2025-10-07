import type { Widgets } from "blessed";

import { Direction, GameLoop, SnakeGameEngine } from "@snake-game/core";

type ScreenKeyHandler = Parameters<Widgets.Screen["key"]>[1];

type KeyBinding = {
  keys: string[];
  handler: ScreenKeyHandler;
};

interface InputOptions {
  screen: Widgets.Screen;
  engine: SnakeGameEngine;
  loop: GameLoop;
  onQuit: () => void;
}

function bind(screen: Widgets.Screen, binding: KeyBinding): () => void {
  screen.key(binding.keys, binding.handler);
  return () => {
    for (const key of binding.keys) {
      screen.unkey(key, binding.handler);
    }
  };
}

function makeDirectionHandler(loop: GameLoop, engine: SnakeGameEngine, direction: Direction): ScreenKeyHandler {
  return () => {
    loop.start();
    engine.setDirection(direction);
  };
}

export function registerInputHandlers({ screen, engine, loop, onQuit }: InputOptions): () => void {
  const disposers: Array<() => void> = [];

  const directionBindings: Array<[string[], Direction]> = [
    [["up", "k", "w"], Direction.Up],
    [["down", "j", "s"], Direction.Down],
    [["left", "h", "a"], Direction.Left],
    [["right", "l", "d"], Direction.Right]
  ];

  for (const [keys, direction] of directionBindings) {
    const handler = makeDirectionHandler(loop, engine, direction);
    disposers.push(bind(screen, { keys, handler }));
  }

  disposers.push(
    bind(screen, {
      keys: ["space", "p"],
      handler: () => {
        if (loop.isRunning()) {
          loop.stop();
        } else {
          loop.start();
        }
      }
    })
  );

  disposers.push(
    bind(screen, {
      keys: ["r"],
      handler: () => {
        loop.stop();
        engine.reset();
        loop.start();
      }
    })
  );

  disposers.push(
    bind(screen, {
      keys: ["escape", "q", "C-c"],
      handler: () => {
        onQuit();
      }
    })
  );

  let released = false;
  return () => {
    if (released) {
      return;
    }
    released = true;
    for (const dispose of disposers) {
      dispose();
    }
  };
}

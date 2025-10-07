# Snake CLI Usage Guide

The terminal adapter lives in `apps/cli` and hosts the classic Snake gameplay loop built on top of the shared `@snake-game/core` engine. This guide explains how to run the CLI, the on-screen interface, available controls, persistence behaviour, and troubleshooting tips.

## Prerequisites

- Node.js 20 or newer (matches the workspace toolchain described in the repository `README.md`)
- pnpm 9 or newer
- A terminal capable of rendering 24-bit colours and at least 80×25 cells (the default layout needs ~60 columns)

## Quick Start

1. Install workspace dependencies once from the repository root:
   ```bash
   pnpm install
   ```
2. Launch the CLI adapter with live TypeScript execution:
   ```bash
   pnpm --filter @snake-game/cli start
   ```
   Use `pnpm --filter @snake-game/cli dev` for an auto-reloading development loop.
3. Quit at any time using `Q`, `Esc`, or `Ctrl+C`. The terminal cursor is restored automatically.

The executable entry point (`snake-cli`) is emitted to `apps/cli/dist/main.js` after running `pnpm --filter @snake-game/cli build`.

## Screen Layout

The renderer (`apps/cli/src/renderer.ts`) uses **blessed** widgets to draw the game board and side panels. Expect an interface similar to:

```
┌ Snake ┐              ┌ Stats ┐
│  ██                  │ Tick: 128
│    ██      🍎        │ Score: 14
│                      │ High: 42
│                      │ Speed: 140 ms
│                      │ Status: RUNNING
└──────┘              └────────┘
┌ Status ┐             ┌ Controls ┐
│ Eat food, avoid      │ Arrow / WASD : Move
│ walls and yourself!  │ Space / P    : Pause / Resume
│                      │ R            : Reset
└────────┘             │ Q / Esc / ^C : Quit
                       └──────────────┘
```

- **Board:** 20×20 grid (each cell rendered as two characters wide). The snake head uses a bold green block, body segments use solid green, and food is red. These visuals are defined in `apps/cli/src/renderer.ts`.
- **Stats panel:** Shows the engine state (`tick`, `score`, `high score`, `speed`, and current status). Status transitions originate from the core engine via `GameState.status` (`apps/cli/src/main.ts`).
- **Status panel:** Displays context-sensitive messages (`Press Space to resume`, `Game over! Press R to restart`, etc.).
- **Controls panel:** Static legend mirroring the bindings declared in `apps/cli/src/input.ts`.

## Controls

| Keys                 | Action                                   | Notes |
| -------------------- | ---------------------------------------- | ----- |
| Arrow keys / WASD / HJKL | Change direction                       | Direction updates resume the loop if it was paused. |
| `Space` or `P`       | Pause / resume the game loop             | Implemented by toggling `GameLoop` (`apps/cli/src/input.ts`). |
| `R`                  | Reset to a fresh game                    | Stops the loop, resets via `SnakeGameEngine.reset()`, then restarts. |
| `Q`, `Esc`, or `Ctrl+C` | Quit safely                           | Delegates to the cleanup callback in `apps/cli/src/main.ts`. |

The loop runs at `DEFAULT_SPEED_MS = 140` (see `apps/cli/src/config.ts`), which stays within the 100–200 ms frame target from the specification.

## High Scores & Persistence

Persistence is handled through the `PersistencePort` adapter in `apps/cli/src/persistence.ts`.

- **Default location:** `~/.snake-game-cli/high-score.json`
- **Environment override:** Set `SNAKE_CLI_DATA_DIR=/custom/path` before launching to store scores under `/custom/path/high-score.json`.
- **File format:** JSON payload like:
  ```json
  {
    "highScore": 42
  }
  ```
- **Resetting:** Delete the JSON file or change the environment override. The CLI falls back to `0` when the file is missing or unreadable.

High score writes are resilient—failures log a warning but do not crash the game.

## Tips & Troubleshooting

- **Terminal size:** Ensure the terminal is wide enough; widgets may overlap if the window is narrower than 80 columns.
- **Colour issues:** If colours appear muted, verify your terminal supports 256 colours and that `$TERM` is correctly set (e.g., `xterm-256color`).
- **Frozen input:** The loop pauses automatically when you press `Space`. Check the status panel; if it reads `IDLE`, press `Space` or any movement key to resume.
- **Reset high score:** Remove the persistence file or start with a different `SNAKE_CLI_DATA_DIR`.
- **Cursor remains hidden:** The cleanup routine in `apps/cli/src/main.ts` restores the cursor, but if the process crashes, run `tput cnorm` to unhide it manually.

## Verification & Testing

- Run automated adapter tests:
  ```bash
  pnpm --filter @snake-game/cli test
  ```
  These Vitest suites validate the renderer output (`apps/cli/tests/cliRenderer.spec.ts`) and persistence behaviour (`apps/cli/tests/persistence.spec.ts`).
- Build the CLI to confirm TypeScript emits cleanly:
  ```bash
  pnpm --filter @snake-game/cli build
  ```
- For smoke testing, launch the CLI, eat a piece of food to increment the score, and confirm the high score updates on the stats panel.

Refer back to `api/core_engine.md` for deeper details about the core engine lifecycle and hooks leveraged by the CLI adapter.

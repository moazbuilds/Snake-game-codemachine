# Web UI Guide — Snake Game

This guide covers running the web app, controls, settings, and persistence behavior.

## Run and Build

- Dev server: `pnpm --filter @snake-game/web dev` (opens browser)
- Production build: `pnpm --filter @snake-game/web build`
- Preview build: `pnpm --filter @snake-game/web preview`

## Controls

- Movement: Arrow keys or WASD
- Pause/Resume: Spacebar
- Reset: Click the Reset button (or press any movement key after game over)

The game pauses when the tab is hidden and resumes on focus if it was running.

## Settings

- Speed: Adjustable via the Settings panel slider (100–200 ms per frame). The speed value is persisted and applied on reload.

## Persistence

- High Score: Stored in `localStorage` under `snake.web.highScore`.
- Settings: Stored in `localStorage` under `snake.web.settings`.

## Notes

- Grid size is fixed at 20×20; initial snake length is 3.
- The renderer uses Canvas 2D; resizing is handled automatically for DPR.


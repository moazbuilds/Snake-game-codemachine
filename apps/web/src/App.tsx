import { useCallback, useEffect } from "react";

import { Direction } from "@snake-game/core";

import { useGame } from "./hooks/useGame.js";
import SettingsPanel from "./components/SettingsPanel.js";

const DIRECTION_KEYS: Record<string, Direction> = {
  ArrowUp: Direction.Up,
  ArrowDown: Direction.Down,
  ArrowLeft: Direction.Left,
  ArrowRight: Direction.Right,
  w: Direction.Up,
  W: Direction.Up,
  s: Direction.Down,
  S: Direction.Down,
  a: Direction.Left,
  A: Direction.Left,
  d: Direction.Right,
  D: Direction.Right
};

function formatStatus(status: string | undefined): string {
  switch (status) {
    case "running":
      return "Running";
    case "idle":
      return "Paused";
    case "over":
      return "Game Over";
    case "won":
      return "You Win!";
    default:
      return "Loading…";
  }
}

export default function App(): JSX.Element {
  const { state, canvasRef, setDirection, start, pause, reset, isRunning, speedMs, setSpeed } = useGame();

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const direction = DIRECTION_KEYS[event.key];
      if (!direction) {
        if (event.key === " ") {
          event.preventDefault();
          if (isRunning) {
            pause();
          } else {
            start();
          }
        }
        return;
      }

      event.preventDefault();
      if (state?.status === "over" || state?.status === "won") {
        reset();
      } else if (state?.status === "idle") {
        start();
      }
      setDirection(direction);
    },
    [isRunning, pause, reset, setDirection, start, state?.status]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown, { passive: false });
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleKeyDown]);

  return (
    <div className="game-container">
      <div className="game-surface">
        <header className="scoreboard">
          <span>Score: {state?.score ?? 0}</span>
          <span>High Score: {state?.highScore ?? 0}</span>
        </header>

        <div className="status-banner" data-status={state?.status}>
          {formatStatus(state?.status)}
        </div>

        <canvas ref={canvasRef} className="game-canvas" />

        <div className="button-row">
          <button
            type="button"
            className="game-action"
            onClick={isRunning ? pause : start}
            disabled={!state}
          >
            {isRunning ? "Pause" : state?.status === "over" ? "Resume" : "Start"}
          </button>
          <button type="button" className="game-action secondary" onClick={reset} disabled={!state}>
            Reset
          </button>
        </div>

        {state?.status === "over" && (
          <p role="alert">
            You crashed! Press Reset or hit any movement key to start again.
          </p>
        )}

        {state?.status === "won" && (
          <p role="status">Incredible! You filled the board. Try again for a higher streak.</p>
        )}
      </div>

      <section className="controls">
        <strong>Controls</strong>
        <div className="control-keys">
          <span className="control-chip">Move: Arrow Keys or WASD</span>
          <span className="control-chip">Pause/Resume: Spacebar</span>
          <span className="control-chip">Reset: Click Reset button</span>
        </div>
        <small>
          Tip: The game pauses when the tab loses focus to keep your snake safe while multitasking.
        </small>
      </section>

      <SettingsPanel currentSpeed={speedMs} onSpeedChange={setSpeed} />
    </div>
  );
}

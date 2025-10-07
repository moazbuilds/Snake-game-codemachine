import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

import { Direction, GameLoop, SnakeGameEngine, type GameState } from "@snake-game/core";

import { createCanvasRenderer } from "../renderer/canvasRenderer.js";
import { createLocalStoragePersistence, loadSettings, clampSpeed } from "../persistence/localStorageAdapter.js";

const GRID_WIDTH = 20;
const GRID_HEIGHT = 20;
const INITIAL_LENGTH = 3;
const DEFAULT_SPEED_MS = 150;

type UseGameReturn = {
  state: GameState | null;
  canvasRef: RefObject<HTMLCanvasElement>;
  start: () => void;
  pause: () => void;
  reset: () => void;
  setDirection: (direction: Direction) => void;
  isRunning: boolean;
  speedMs: number;
  setSpeed: (ms: number) => void;
};

export function useGame(): UseGameReturn {
  const [state, setState] = useState<GameState | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [speedMs, setSpeedMs] = useState<number>(DEFAULT_SPEED_MS);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SnakeGameEngine | null>(null);
  const loopRef = useRef<GameLoop | null>(null);
  const resumeOnFocusRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || engineRef.current) {
      return;
    }

    const renderer = createCanvasRenderer(canvas);
    const persisted = loadSettings();
    const initialSpeed = clampSpeed(persisted?.speedMs ?? DEFAULT_SPEED_MS);

    const engine = new SnakeGameEngine({
      width: GRID_WIDTH,
      height: GRID_HEIGHT,
      initialLength: INITIAL_LENGTH,
      speedMs: initialSpeed,
      renderer,
      persistence: createLocalStoragePersistence(),
      hooks: {
        onStateChange(nextState) {
          setState(nextState);
        },
        onGameOver(nextState) {
          setIsRunning(false);
          setState(nextState);
          resumeOnFocusRef.current = false;
        }
      }
    });

    const loop = new GameLoop(engine);

    engineRef.current = engine;
    loopRef.current = loop;
    setState(engine.getState());
    setSpeedMs(initialSpeed);

    engine.start();
    loop.start();
    setIsRunning(true);
    resumeOnFocusRef.current = true;

    const handleVisibility = () => {
      const loopInstance = loopRef.current;
      if (!loopInstance) {
        return;
      }
      if (document.hidden) {
        resumeOnFocusRef.current = loopInstance.isRunning();
        if (loopInstance.isRunning()) {
          loopInstance.stop();
          setIsRunning(false);
        }
      } else if (resumeOnFocusRef.current && !engine.isGameOver()) {
        loopInstance.start();
        setIsRunning(true);
        resumeOnFocusRef.current = false;
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      loop.stop();
      setIsRunning(false);
      renderer.clear?.();
      engineRef.current = null;
      loopRef.current = null;
      resumeOnFocusRef.current = false;
    };
  }, []);

  const start = useCallback(() => {
    const engine = engineRef.current;
    const loop = loopRef.current;
    if (!engine || !loop) {
      return;
    }
    engine.start();
    loop.start();
    setIsRunning(true);
    resumeOnFocusRef.current = true;
  }, []);

  const pause = useCallback(() => {
    const engine = engineRef.current;
    const loop = loopRef.current;
    if (!engine || !loop) {
      return;
    }
    engine.pause();
    loop.stop();
    setIsRunning(false);
    resumeOnFocusRef.current = false;
  }, []);

  const reset = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) {
      return;
    }
    engine.reset();
    setState(engine.getState());
    engine.start();
    loopRef.current?.start();
    setIsRunning(true);
    resumeOnFocusRef.current = true;
  }, []);

  const setDirection = useCallback((direction: Direction) => {
    engineRef.current?.setDirection(direction);
  }, []);

  const setSpeed = useCallback((ms: number) => {
    const loop = loopRef.current;
    if (!loop) return;
    const applied = loop.setSpeed(ms);
    setSpeedMs(applied);
  }, []);

  return {
    state,
    canvasRef,
    start,
    pause,
    reset,
    setDirection,
    isRunning,
    speedMs,
    setSpeed
  };
}

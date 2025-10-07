import { useCallback, useEffect, useMemo, useState } from "react";

import { clampSpeed, loadSettings, saveSettings } from "../persistence/localStorageAdapter.js";

type SettingsPanelProps = {
  currentSpeed: number;
  onSpeedChange: (next: number) => void;
};

export function SettingsPanel({ currentSpeed, onSpeedChange }: SettingsPanelProps): JSX.Element {
  const initial = useMemo(() => clampSpeed(currentSpeed), [currentSpeed]);
  const [speed, setSpeed] = useState<number>(initial);

  useEffect(() => {
    setSpeed(clampSpeed(currentSpeed));
  }, [currentSpeed]);

  useEffect(() => {
    const stored = loadSettings();
    if (stored?.speedMs) {
      const clamped = clampSpeed(stored.speedMs);
      setSpeed(clamped);
      onSpeedChange(clamped);
    }
  }, [onSpeedChange]);

  const apply = useCallback(
    (next: number) => {
      const clamped = clampSpeed(next);
      setSpeed(clamped);
      onSpeedChange(clamped);
      saveSettings({ speedMs: clamped });
    },
    [onSpeedChange]
  );

  return (
    <section className="controls">
      <strong>Settings</strong>
      <label htmlFor="speed" style={{ display: "grid", gap: "0.25rem" }}>
        <span>Speed: {speed} ms/frame</span>
        <input
          id="speed"
          type="range"
          min={100}
          max={200}
          step={1}
          value={speed}
          onChange={(e) => apply(Number(e.target.value))}
        />
      </label>
    </section>
  );
}

export default SettingsPanel;

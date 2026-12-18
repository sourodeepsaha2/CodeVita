import { useEffect, useState } from "react";
import { formatElapsed } from "../lib/practiceTimer";

/** Compact opt-in stopwatch for timing a problem practice session. */
export default function PracticeTimer({ paused = false }) {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running || paused) return undefined;
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        setElapsed((seconds) => seconds + 1);
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running, paused]);

  const toggle = () => setRunning((current) => !current);
  const reset = () => {
    setRunning(false);
    setElapsed(0);
  };

  return (
    <div className="practice-timer" aria-label="Practice session timer">
      <span className={`practice-timer-display${running && !paused ? " is-running" : ""}`} aria-live="off">
        {formatElapsed(elapsed)}
      </span>
      <button
        type="button"
        className="practice-timer-btn"
        onClick={toggle}
        aria-label={running ? "Pause timer" : "Start timer"}
      >
        {running ? "Pause" : elapsed > 0 ? "Resume" : "Start timer"}
      </button>
      {elapsed > 0 && (
        <button
          type="button"
          className="practice-timer-btn"
          onClick={reset}
          aria-label="Reset timer"
        >
          Reset
        </button>
      )}
    </div>
  );
}

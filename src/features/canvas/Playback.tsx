import { useEffect, useState } from 'react';
import { useSimStore } from '$stores/sim';

const SPEEDS = [0.5, 1, 2, 4];

export function Playback() {
  const running = useSimStore((s) => s.running);
  const speed = useSimStore((s) => s.speed);
  const multiplier = useSimStore((s) => s.multiplier);
  const toggle = useSimStore((s) => s.toggle);
  const setSpeed = useSimStore((s) => s.setSpeed);
  const setMultiplier = useSimStore((s) => s.setMultiplier);

  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!running) return;
    const t0 = performance.now();
    const base = elapsed;
    const id = setInterval(() => setElapsed(base + ((performance.now() - t0) / 1000) * speed), 100);
    return () => clearInterval(id);
  }, [running, speed]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="playback">
      <button className="sm" title="Restart" onClick={() => setElapsed(0)}>
        <svg width="12" height="12" viewBox="0 0 12 12">
          <path
            d="M2 3v6l4-3zM8 3v6"
            stroke="currentColor"
            strokeWidth="1.3"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </button>
      <button className={`play ${running ? '' : 'paused'}`} onClick={toggle}>
        {running ? (
          <svg width="12" height="12" viewBox="0 0 12 12">
            <path d="M3 2v8M9 2v8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        ) : (
          <svg width="12" height="12" viewBox="0 0 12 12">
            <path d="M3 2l7 4-7 4z" fill="currentColor" />
          </svg>
        )}
      </button>
      <div className="time">{elapsed.toFixed(1)}s</div>
      <div className="speed">
        {SPEEDS.map((s) => (
          <button key={s} className={speed === s ? 'active' : ''} onClick={() => setSpeed(s)}>
            {s}×
          </button>
        ))}
      </div>
      <div className="load">
        <span>traffic</span>
        <input
          type="range"
          min={20}
          max={300}
          value={multiplier * 100}
          onChange={(e) => setMultiplier(+e.target.value / 100)}
        />
        <span className="rps">{Math.round(420 * multiplier)}k rps</span>
      </div>
    </div>
  );
}

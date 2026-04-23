import { useGraphStore } from '$stores/graph';
import { useSimStore } from '$stores/sim';
import { useUiStore, type Screen } from '$stores/ui';
import { preloadScreen } from '$lib/preload';

const NAV: { key: Screen; label: string }[] = [
  { key: 'studio', label: 'Studio' },
  { key: 'canvas', label: 'Canvas' },
  { key: 'simulate', label: 'Simulate' },
  { key: 'report', label: 'Report' },
];

function isNavScreen(s: Screen): boolean {
  return s !== 'detail';
}

export function Topbar() {
  const screen = useUiStore((s) => s.screen);
  const goto = useUiStore((s) => s.goto);
  const projectName = useGraphStore((s) => s.graph.name);
  const running = useSimStore((s) => s.running) || screen === 'simulate';

  const saved = formatTime(useGraphStore((s) => s.graph.updatedAt));

  return (
    <div className="topbar">
      <div className="brand">
        <div className="mark">
          <svg viewBox="0 0 22 22">
            <defs>
              <linearGradient id="brg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#3b82f6" />
                <stop offset="1" stopColor="#06b6d4" />
              </linearGradient>
            </defs>
            <path d="M11,2 L20,7 L11,12 L2,7 Z" fill="url(#brg)" opacity="0.9" />
            <path d="M11,12 L20,7 L20,15 L11,20 Z" fill="url(#brg)" opacity="0.5" />
            <path d="M11,12 L2,7 L2,15 L11,20 Z" fill="url(#brg)" opacity="0.7" />
          </svg>
        </div>
        <span>Archdraft</span>
        <span className="dot" />
      </div>

      <div className="nav">
        {NAV.map((n) => (
          <button
            key={n.key}
            className={screen === n.key ? 'active' : ''}
            onClick={() => goto(n.key)}
            onMouseEnter={() => preloadScreen(n.key)}
            onFocus={() => preloadScreen(n.key)}
          >
            {n.label}
          </button>
        ))}
        {!isNavScreen(screen) && (
          <button className="active" onClick={() => goto('canvas')} title="Return to canvas">
            ← Detail
          </button>
        )}
      </div>

      <div className="spacer" />

      {screen !== 'studio' ? (
        <div className="meta">
          <div className="kv">
            <span className="k">project</span>
            <span className="v">{projectName}</span>
          </div>
          <div className="kv">
            <span className="k">branch</span>
            <span className="v">main</span>
          </div>
          <div className="kv">
            <span className="k">saved</span>
            <span className="v">{saved}</span>
          </div>
          <div className={`status-pill ${running ? '' : 'warn'}`}>{running ? 'Live' : 'Paused'}</div>
        </div>
      ) : (
        <div className="meta">
          <div className="kv">
            <span className="k">org</span>
            <span className="v">acme.design</span>
          </div>
          <div className="status-pill">All systems ok</div>
        </div>
      )}
    </div>
  );
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return d.toTimeString().slice(0, 5);
}

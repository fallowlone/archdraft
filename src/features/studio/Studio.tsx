import { useUiStore } from '$stores/ui';
import { useToastStore } from '$lib/toasts';
import { ProjectThumbnail } from './ProjectThumbnail';

interface ProjectMock {
  id: string;
  title: string;
  nodes: number;
  edges: number;
  status: 'ok' | 'warn' | 'err';
  statusText: string;
  updated: string;
  health: number;
  rps: string;
}

const PROJECTS: ProjectMock[] = [
  {
    id: 'p1',
    title: 'Video Streaming Platform',
    nodes: 12,
    edges: 14,
    status: 'warn',
    statusText: '2 bottlenecks',
    updated: '2 min ago',
    health: 72,
    rps: '420k',
  },
  {
    id: 'p2',
    title: 'E-commerce Checkout',
    nodes: 8,
    edges: 11,
    status: 'ok',
    statusText: 'healthy',
    updated: '1h ago',
    health: 96,
    rps: '38k',
  },
  {
    id: 'p3',
    title: 'Real-time Chat',
    nodes: 9,
    edges: 13,
    status: 'err',
    statusText: '1 critical',
    updated: '4h ago',
    health: 41,
    rps: '180k',
  },
  {
    id: 'p4',
    title: 'Payment Processor',
    nodes: 14,
    edges: 18,
    status: 'ok',
    statusText: 'healthy',
    updated: 'yesterday',
    health: 88,
    rps: '22k',
  },
  {
    id: 'p5',
    title: 'Analytics Pipeline',
    nodes: 11,
    edges: 9,
    status: 'warn',
    statusText: 'lag detected',
    updated: '3d ago',
    health: 67,
    rps: '14k',
  },
  {
    id: 'p6',
    title: 'IoT Telemetry',
    nodes: 7,
    edges: 8,
    status: 'ok',
    statusText: 'healthy',
    updated: '1w ago',
    health: 91,
    rps: '92k',
  },
];

export function Studio() {
  const goto = useUiStore((s) => s.goto);
  const pushToast = useToastStore((s) => s.push);

  const openProject = (id: string) => {
    goto('canvas');
    pushToast(`Opened ${id}`, 'ok');
  };

  return (
    <div className="dash">
      <aside className="side">
        <h4>Workspace</h4>
        <div className="item active">
          <span className="dot" />
          Studio<span className="count">6</span>
        </div>
        <div className="item">
          <span className="dot" />
          Templates<span className="count">24</span>
        </div>
        <div className="item">
          <span className="dot" />
          Shared with me<span className="count">3</span>
        </div>
        <div className="item">
          <span className="dot" />
          Archive<span className="count">12</span>
        </div>

        <h4>Collections</h4>
        <div className="item">
          <span className="dot" />
          Microservices
        </div>
        <div className="item">
          <span className="dot" />
          Streaming
        </div>
        <div className="item">
          <span className="dot" />
          E-commerce
        </div>
        <div className="item">
          <span className="dot" />
          Fintech
        </div>

        <h4>Filters</h4>
        <div className="item">
          <span className="dot" style={{ background: '#ef4444' }} />
          Has critical<span className="count">1</span>
        </div>
        <div className="item">
          <span className="dot" style={{ background: '#f59e0b' }} />
          Has warnings<span className="count">2</span>
        </div>
        <div className="item">
          <span className="dot" style={{ background: '#10b981' }} />
          Healthy<span className="count">3</span>
        </div>

        <div
          style={{
            marginTop: 28,
            padding: 12,
            border: '1px dashed var(--line-2)',
            borderRadius: 8,
            background: 'rgba(59,130,246,0.04)',
          }}
        >
          <div style={{ fontSize: 10, color: 'var(--text-3)', letterSpacing: '0.14em' }}>PRO TIP</div>
          <div style={{ fontSize: 11, color: 'var(--text-2)', marginTop: 4, lineHeight: 1.5 }}>
            Use <span style={{ color: 'var(--neon)' }}>⌘ K</span> to simulate traffic spikes across any
            project.
          </div>
        </div>
      </aside>

      <main className="main">
        <div className="hero">
          <div>
            <h1>
              Studio <span className="pipe">/</span> Your Systems
            </h1>
            <div className="sub">12 active projects · 4 shared · 2 simulations running</div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn ghost">Import</button>
            <button className="btn primary" onClick={() => openProject('p1')}>
              + New Project
            </button>
          </div>
        </div>

        <div className="stats">
          <Stat
            label="Total RPS simulated"
            value="764"
            unit="k"
            delta="+12.4% vs last week"
            deltaClass="up"
            spark={<Spark color="#10b981" points="0,18 8,14 16,16 24,10 32,12 40,6 48,9 60,3" withFill />}
          />
          <Stat
            label="Bottlenecks found"
            value="7"
            delta="−3 fixed this week"
            deltaClass="down"
            spark={<Spark color="#ff3a5e" points="0,6 10,8 20,6 30,12 40,10 50,14 60,18" />}
          />
          <Stat
            label="Avg simulation time"
            value="1.8"
            unit="s"
            delta="−240ms faster"
            deltaClass="up"
            spark={<Spark color="#06b6d4" points="0,8 10,6 20,10 30,8 40,6 50,5 60,4" />}
          />
          <Stat
            label="Components in library"
            value="148"
            delta="+12 custom"
            spark={<Spark color="#b57bff" points="0,14 15,12 30,10 45,8 60,6" />}
          />
        </div>

        <div className="projects-header">
          <h2>Recent Projects</h2>
          <div
            style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 11, color: 'var(--text-2)' }}
          >
            <span>Sort:</span>
            <button className="btn sm">Recent ↓</button>
            <button className="btn sm ghost">Grid</button>
          </div>
        </div>

        <div className="projects-grid">
          {PROJECTS.map((p) => (
            <div className="project-card" key={p.id} onClick={() => openProject(p.id)}>
              <div className="preview">
                <ProjectThumbnail variant={p.id} status={p.status} />
              </div>
              <div className="meta">
                <div className="title">{p.title}</div>
                <div className="row">
                  <span>
                    {p.nodes} nodes · {p.edges} edges · {p.rps} rps
                  </span>
                  <span className={`tag ${p.status}`}>{p.statusText}</span>
                </div>
                <div className="row" style={{ marginTop: 8 }}>
                  <span style={{ color: 'var(--text-3)', fontSize: 10 }}>{p.updated}</span>
                  <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                    <span style={{ fontSize: 10, color: 'var(--text-3)' }}>health</span>
                    <div
                      style={{
                        width: 60,
                        height: 3,
                        background: 'var(--bg)',
                        borderRadius: 2,
                        overflow: 'hidden',
                        marginLeft: 4,
                      }}
                    >
                      <div
                        style={{
                          width: `${p.health}%`,
                          height: '100%',
                          background:
                            p.health > 85 ? 'var(--neon)' : p.health > 60 ? 'var(--warn)' : 'var(--err)',
                          boxShadow: `0 0 6px ${p.health > 85 ? '#10b981' : p.health > 60 ? '#f59e0b' : '#ef4444'}`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

interface StatProps {
  label: string;
  value: string;
  unit?: string;
  delta: string;
  deltaClass?: 'up' | 'down';
  spark: React.ReactNode;
}

function Stat({ label, value, unit, delta, deltaClass, spark }: StatProps) {
  return (
    <div className="stat">
      <div className="label">{label}</div>
      <div className="value">
        {value}
        {unit && <span style={{ fontSize: 14, color: 'var(--text-2)', marginLeft: 3 }}>{unit}</span>}
      </div>
      <div className={`delta ${deltaClass ?? ''}`}>{delta}</div>
      {spark}
    </div>
  );
}

function Spark({ color, points, withFill }: { color: string; points: string; withFill?: boolean }) {
  return (
    <svg className="spark" viewBox="0 0 60 22" preserveAspectRatio="none">
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" />
      {withFill && <polyline points={`${points} 60,22 0,22`} fill={color} opacity="0.15" stroke="none" />}
    </svg>
  );
}

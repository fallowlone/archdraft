import { Fragment, useMemo, useState } from 'react';
import { useGraphStore } from '$stores/graph';
import { useSimStore } from '$stores/sim';
import { validateRuntime, validateStatic } from '$domain/validate';
import type { Issue } from '$domain/types';

interface Props {
  onBack: () => void;
  onOpenCanvas: () => void;
}

type Severity = 'critical' | 'warn' | 'info';

interface IssueRow {
  id: string;
  sev: Severity;
  code: string;
  title: string;
  desc: string;
  chain: string[];
}

const CODE_BY_KIND: Record<string, string> = {
  spof: 'SYS-004',
  cascade: 'SYS-001',
  overload: 'PERF-011',
  'no-auth': 'SEC-006',
  'no-cdn': 'PERF-018',
  'no-lb': 'CAP-004',
  unreachable: 'CFG-001',
};

export function Report({ onBack, onOpenCanvas }: Props) {
  const graph = useGraphStore((s) => s.graph);
  const metrics = useSimStore((s) => s.metrics);

  const issues: IssueRow[] = useMemo(() => {
    const all: Issue[] = [...validateStatic(graph), ...validateRuntime(graph, metrics)];
    return all.map((i) => toRow(i, graph));
  }, [graph, metrics]);

  const [open, setOpen] = useState<string | null>(issues[0]?.id ?? null);
  const [filter, setFilter] = useState<'all' | Severity>('all');

  const counts = {
    critical: issues.filter((i) => i.sev === 'critical').length,
    warn: issues.filter((i) => i.sev === 'warn').length,
    info: issues.filter((i) => i.sev === 'info').length,
  };
  const overloadPct = overallHealth(metrics);

  const filtered = filter === 'all' ? issues : issues.filter((i) => i.sev === filter);

  return (
    <div className="report">
      <div className="main">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <button className="btn sm ghost" onClick={onBack}>
            ← Back
          </button>
          <span style={{ color: 'var(--text-3)', fontSize: 11 }}>
            / {graph.name} / Simulation #{(metrics['__tick__'] ? 1 : 1).toString().padStart(3, '0')}
          </span>
        </div>
        <h1>Flow Analysis</h1>
        <div className="lead">
          {Object.keys(graph.nodes).length} components · {Object.keys(graph.edges).length} connections ·
          validated against SLO budget.
        </div>

        <div className="severity-grid">
          <div className="sev critical">
            <div className="n">{counts.critical}</div>
            <div className="l">Critical</div>
          </div>
          <div className="sev warn">
            <div className="n">{counts.warn}</div>
            <div className="l">Warnings</div>
          </div>
          <div className="sev info">
            <div className="n">{counts.info}</div>
            <div className="l">Suggestions</div>
          </div>
          <div className="sev ok">
            <div className="n">{overloadPct}%</div>
            <div className="l">Health Score</div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            margin: '18px 0 10px',
          }}
        >
          <h2 style={{ fontFamily: 'var(--display)', fontSize: 15, fontWeight: 500 }}>Issues</h2>
          <div style={{ display: 'flex', gap: 6 }}>
            <FilterBtn
              label={`All ${issues.length}`}
              active={filter === 'all'}
              onClick={() => setFilter('all')}
            />
            <FilterBtn
              label={`Critical ${counts.critical}`}
              active={filter === 'critical'}
              onClick={() => setFilter('critical')}
            />
            <FilterBtn
              label={`Warn ${counts.warn}`}
              active={filter === 'warn'}
              onClick={() => setFilter('warn')}
            />
            <FilterBtn
              label={`Info ${counts.info}`}
              active={filter === 'info'}
              onClick={() => setFilter('info')}
            />
          </div>
        </div>

        <div className="issues">
          {filtered.length === 0 && <div style={{ color: 'var(--text-3)', padding: 20 }}>No issues.</div>}
          {filtered.map((i) => (
            <div
              key={i.id}
              className={`issue ${i.sev} ${open === i.id ? 'open' : ''}`}
              onClick={() => setOpen(open === i.id ? null : i.id)}
            >
              <div className="head">
                <div className="sev-dot" />
                <div className="title">{i.title}</div>
                <div className="code">{i.code}</div>
              </div>
              {open === i.id && (
                <>
                  <div className="desc">{i.desc}</div>
                  {i.chain.length > 0 && (
                    <div className="chain">
                      <span
                        style={{
                          color: 'var(--text-3)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.1em',
                          marginRight: 4,
                        }}
                      >
                        chain
                      </span>
                      {i.chain.map((c, idx) => (
                        <Fragment key={idx}>
                          {idx > 0 && <span className="arr">→</span>}
                          <span className={`node ${idx === 0 ? 'hot' : ''}`}>{c}</span>
                        </Fragment>
                      ))}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 6, marginTop: 12, marginLeft: 18 }}>
                    <button
                      className="btn sm primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenCanvas();
                      }}
                    >
                      Open in Canvas
                    </button>
                    <button className="btn sm" onClick={(e) => e.stopPropagation()}>
                      Suggest Fix
                    </button>
                    <button className="btn sm ghost" onClick={(e) => e.stopPropagation()}>
                      Silence
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="aside">
        <h3>Simulation KPIs</h3>
        <KpiMini label="Peak throughput" value="420" unit="k rps" pct={84} />
        <KpiMini label="p99 latency" value={`${Math.round(30 + overloadPct * 2.4)}`} unit="ms" pct={72} />
        <KpiMini label="Error budget" value={`${100 - overloadPct}`} unit="%" pct={100 - overloadPct} />
        <KpiMini label="Cost per 1M rq" value="$0.42" unit="" pct={18} />

        <div style={{ marginTop: 20 }}>
          <button className="btn primary" style={{ width: '100%' }}>
            Apply Recommended Fixes
          </button>
          <div style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 6, textAlign: 'center' }}>
            will update {Math.min(4, counts.critical + counts.warn)} nodes
          </div>
        </div>
      </div>
    </div>
  );
}

function FilterBtn({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button className={`btn sm ${active ? '' : 'ghost'}`} onClick={onClick}>
      {label}
    </button>
  );
}

function KpiMini({ label, value, unit, pct }: { label: string; value: string; unit: string; pct: number }) {
  return (
    <div className="kpi-mini">
      <div className="l">{label}</div>
      <div className="v">
        {value}
        {unit && <span className="unit">{unit}</span>}
      </div>
      <div className="bar">
        <div className="f" style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
      </div>
    </div>
  );
}

function toRow(i: Issue, g: ReturnType<typeof useGraphStore.getState>['graph']): IssueRow {
  const sev: Severity = i.severity === 'error' ? 'critical' : i.severity === 'warn' ? 'warn' : 'info';
  const code = CODE_BY_KIND[i.kind] ?? 'GEN-000';
  const subject = i.nodeId ? (g.nodes[i.nodeId]?.label ?? 'node') : 'graph';
  const title = i.message;
  const desc = explain(i.kind, subject);
  const chain = i.nodeId ? buildChain(g, i.nodeId) : [];
  return { id: i.id, sev, code, title, desc, chain };
}

function explain(kind: Issue['kind'], subject: string): string {
  switch (kind) {
    case 'spof':
      return `${subject} has a single instance and multiple upstream clients — a failure brings the whole path down.`;
    case 'cascade':
      return `${subject} is failing because an upstream dependency is overloaded. Consider circuit breakers or retries with backoff.`;
    case 'overload':
      return `${subject} is at or above capacity. Scale instances or raise per-instance capacity.`;
    case 'no-auth':
      return `${subject} is reachable from client without an auth node in between.`;
    case 'no-cdn':
      return `${subject} serves media without a CDN. Consider caching at the edge.`;
    case 'no-lb':
      return `${subject} runs multiple instances but has no load balancer upstream.`;
    case 'unreachable':
      return `${subject} has no incoming connections — it may be orphaned.`;
    default:
      return '';
  }
}

function buildChain(g: ReturnType<typeof useGraphStore.getState>['graph'], nodeId: string): string[] {
  const labels: string[] = [];
  const start = g.nodes[nodeId];
  if (!start) return [];
  labels.push(start.label);
  // follow outgoing up to 3 hops
  let current = nodeId;
  const seen = new Set([current]);
  for (let i = 0; i < 3; i++) {
    const out = Object.values(g.edges).find((e) => e.from === current && !seen.has(e.to));
    if (!out) break;
    const to = g.nodes[out.to];
    if (!to) break;
    labels.push(to.label);
    seen.add(out.to);
    current = out.to;
  }
  return labels;
}

function overallHealth(metrics: Record<string, { loadPct: number }>): number {
  const vals = Object.values(metrics);
  if (vals.length === 0) return 100;
  const avg = vals.reduce((a, m) => a + Math.min(1, m.loadPct), 0) / vals.length;
  return Math.round((1 - avg * 0.6) * 100);
}

import { useMemo, useState } from 'react';
import { catalog } from '$domain/catalog';
import type { EdgeSpec, NodeSpec } from '$domain/types';
import { useGraphStore } from '$stores/graph';
import { useSimStore } from '$stores/sim';
import { useUiStore } from '$stores/ui';
import { kindColor, renderNode2D5, shortLabel } from '$lib/iconRegistry';

type Tab = 'overview' | 'resources' | 'scaling' | 'advanced' | 'connections';

const TABS: { key: Tab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'resources', label: 'Resources' },
  { key: 'scaling', label: 'Scaling' },
  { key: 'advanced', label: 'Advanced' },
  { key: 'connections', label: 'Connections' },
];

export function DetailView() {
  const nodeId = useUiStore((s) => s.detailNodeId);
  const closeDetail = useUiStore((s) => s.closeDetail);
  const openDetail = useUiStore((s) => s.openDetail);
  const nodesMap = useGraphStore((s) => s.graph.nodes);
  const edgesMap = useGraphStore((s) => s.graph.edges);
  const updateNode = useGraphStore((s) => s.updateNode);
  const metrics = useSimStore((s) => s.metrics);
  const [tab, setTab] = useState<Tab>('overview');

  const node = nodeId ? nodesMap[nodeId] : null;

  const nodeSvg = useMemo(() => (node ? renderNode2D5(node.kind, { load: 0.4 }) : ''), [node]);

  if (!node) {
    return (
      <div
        className="detail"
        style={{ display: 'grid', placeItems: 'center', height: '100%', color: 'var(--text-3)' }}
      >
        <div>
          <button className="btn sm ghost" onClick={closeDetail}>
            ← Back to canvas
          </button>
          <div style={{ marginTop: 16 }}>Node not found.</div>
        </div>
      </div>
    );
  }

  const def = catalog[node.kind];
  const edges = Object.values(edgesMap);
  const incoming = edges.filter((e) => e.to === node.id);
  const outgoing = edges.filter((e) => e.from === node.id);
  const load = metrics[node.id]?.loadPct ?? 0;
  const rps = Math.round(node.capacity * node.instances * load);

  return (
    <div className="detail">
      <aside className="detail-aside">
        <button className="btn sm ghost" onClick={closeDetail} style={{ alignSelf: 'flex-start' }}>
          ← Canvas
        </button>
        <div className="detail-hero">
          <div className="detail-hero-svg" dangerouslySetInnerHTML={{ __html: nodeSvg }} />
          <div className="detail-hero-meta">
            <div className="detail-kind" style={{ color: kindColor(node.kind) }}>
              {def.label} · {shortLabel(node.kind)}
            </div>
            <input
              type="text"
              value={node.label}
              className="detail-title-input"
              onChange={(e) => updateNode(node.id, { label: e.target.value })}
            />
          </div>
        </div>
        <div className="detail-stat-grid">
          <MiniStat
            label="Load"
            value={`${Math.round(load * 100)}%`}
            tone={load > 0.85 ? 'err' : load > 0.7 ? 'warn' : 'ok'}
          />
          <MiniStat label="Effective RPS" value={`${rps.toLocaleString()}`} />
          <MiniStat label="Capacity" value={`${(node.capacity * node.instances).toLocaleString()} rps`} />
          <MiniStat label="Instances" value={`×${node.instances}`} />
          <MiniStat label="CPU / node" value={`${node.cpu ?? '—'}vCPU`} />
          <MiniStat label="RAM / node" value={`${node.ram ?? '—'} GB`} />
        </div>
      </aside>

      <main className="detail-main">
        <div className="detail-tabs">
          {TABS.map((t) => (
            <button key={t.key} className={tab === t.key ? 'active' : ''} onClick={() => setTab(t.key)}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="detail-tab-content">
          {tab === 'overview' && <Overview node={node} incoming={incoming} outgoing={outgoing} />}
          {tab === 'resources' && <Resources node={node} onUpdate={(p) => updateNode(node.id, p)} />}
          {tab === 'scaling' && <Scaling node={node} onUpdate={(p) => updateNode(node.id, p)} />}
          {tab === 'advanced' && <Advanced node={node} onUpdate={(p) => updateNode(node.id, p)} />}
          {tab === 'connections' && (
            <Connections
              incoming={incoming}
              outgoing={outgoing}
              nodesMap={nodesMap}
              onOpen={(id) => openDetail(id)}
            />
          )}
        </div>
      </main>
    </div>
  );
}

function MiniStat({ label, value, tone }: { label: string; value: string; tone?: 'ok' | 'warn' | 'err' }) {
  const color = tone === 'err' ? 'var(--err)' : tone === 'warn' ? 'var(--warn)' : 'var(--text)';
  return (
    <div className="detail-mini-stat">
      <div className="l">{label}</div>
      <div className="v" style={{ color }}>
        {value}
      </div>
    </div>
  );
}

function Overview({
  node,
  incoming,
  outgoing,
}: {
  node: NodeSpec;
  incoming: EdgeSpec[];
  outgoing: EdgeSpec[];
}) {
  return (
    <div className="detail-grid">
      <Card title="Role">
        <p>
          <strong>{node.label}</strong> serves as a{' '}
          <span style={{ color: kindColor(node.kind) }}>{catalog[node.kind].label.toLowerCase()}</span> in
          this architecture.
        </p>
        <p>
          Currently running on <strong>×{node.instances}</strong> instance(s) at{' '}
          <strong>{node.capacity.toLocaleString()} rps</strong> per-instance capacity.
        </p>
      </Card>
      <Card title="Topology">
        <p>
          <strong>{incoming.length}</strong> upstream, <strong>{outgoing.length}</strong> downstream.
        </p>
      </Card>
      <Card title="Notes">
        <p>{node.notes?.trim() ? node.notes : 'No notes.'}</p>
      </Card>
    </div>
  );
}

function Resources({ node, onUpdate }: { node: NodeSpec; onUpdate: (p: Partial<NodeSpec>) => void }) {
  return (
    <div className="detail-grid">
      <Card title="Compute">
        <SliderRow
          label="CPU per instance"
          unit="vCPU"
          min={1}
          max={128}
          value={node.cpu ?? 8}
          onChange={(v) => onUpdate({ cpu: v })}
        />
        <SliderRow
          label="RAM per instance"
          unit="GB"
          min={1}
          max={2048}
          value={node.ram ?? 16}
          onChange={(v) => onUpdate({ ram: v })}
        />
      </Card>
      <Card title="Capacity">
        <SliderRow
          label="Per-instance RPS"
          unit="rps"
          min={100}
          max={100000}
          step={100}
          value={node.capacity}
          onChange={(v) => onUpdate({ capacity: v })}
        />
        <SliderRow
          label="Instances"
          unit="×"
          prefix
          min={1}
          max={128}
          value={node.instances}
          onChange={(v) => onUpdate({ instances: v })}
        />
        <div className="detail-derived">
          Total: <strong>{(node.capacity * node.instances).toLocaleString()} rps</strong>,
          <strong> {(node.cpu ?? 0) * node.instances} vCPU</strong>,
          <strong> {(node.ram ?? 0) * node.instances} GB</strong>
        </div>
      </Card>
    </div>
  );
}

function Scaling({ node, onUpdate }: { node: NodeSpec; onUpdate: (p: Partial<NodeSpec>) => void }) {
  // Scaling prefs live inside node.notes as a JSON blob prefixed by "scaling:"
  const prefs = parseScaling(node.notes);
  const write = (next: ScalingPrefs) => onUpdate({ notes: serializeScaling(node.notes, next) });
  return (
    <div className="detail-grid">
      <Card title="Autoscaling">
        <SliderRow
          label="Target CPU %"
          unit="%"
          min={30}
          max={95}
          value={prefs.targetCpu}
          onChange={(v) => write({ ...prefs, targetCpu: v })}
        />
        <SliderRow
          label="Min instances"
          unit="×"
          prefix
          min={1}
          max={64}
          value={prefs.min}
          onChange={(v) => write({ ...prefs, min: v })}
        />
        <SliderRow
          label="Max instances"
          unit="×"
          prefix
          min={1}
          max={256}
          value={prefs.max}
          onChange={(v) => write({ ...prefs, max: v })}
        />
      </Card>
      <Card title="Cooldown">
        <SliderRow
          label="Scale-up cooldown"
          unit="s"
          min={0}
          max={600}
          value={prefs.scaleUpCd}
          onChange={(v) => write({ ...prefs, scaleUpCd: v })}
        />
        <SliderRow
          label="Scale-down cooldown"
          unit="s"
          min={0}
          max={1800}
          value={prefs.scaleDownCd}
          onChange={(v) => write({ ...prefs, scaleDownCd: v })}
        />
      </Card>
    </div>
  );
}

function Advanced({ node, onUpdate }: { node: NodeSpec; onUpdate: (p: Partial<NodeSpec>) => void }) {
  return (
    <div className="detail-grid">
      <Card title="Identity">
        <FieldRow label="Label">
          <input type="text" value={node.label} onChange={(e) => onUpdate({ label: e.target.value })} />
        </FieldRow>
        <FieldRow label="Kind">
          <span style={{ fontFamily: 'var(--mono)', fontSize: 12 }}>{node.kind}</span>
        </FieldRow>
      </Card>
      <Card title="Notes">
        <textarea
          className="detail-notes"
          value={stripScaling(node.notes)}
          onChange={(e) => onUpdate({ notes: combineNotes(e.target.value, node.notes) })}
          placeholder="Free-form notes about this node…"
          rows={6}
        />
      </Card>
    </div>
  );
}

function Connections({
  incoming,
  outgoing,
  nodesMap,
  onOpen,
}: {
  incoming: EdgeSpec[];
  outgoing: EdgeSpec[];
  nodesMap: Record<string, NodeSpec>;
  onOpen: (id: string) => void;
}) {
  return (
    <div className="detail-grid">
      <Card title={`Incoming · ${incoming.length}`}>
        {incoming.length === 0 && <div className="detail-empty">No incoming traffic.</div>}
        {incoming.map((e) => {
          const from = nodesMap[e.from];
          if (!from) return null;
          return (
            <button key={e.id} className="detail-edge-row" onClick={() => onOpen(from.id)}>
              <span style={{ color: 'var(--data)' }}>←</span>
              <span className="nm">{from.label}</span>
              <span className="pr">{e.protocol}</span>
              <span className="lt">{e.latencyMs}ms</span>
              <span className="rp">{e.rps} rps</span>
            </button>
          );
        })}
      </Card>
      <Card title={`Outgoing · ${outgoing.length}`}>
        {outgoing.length === 0 && <div className="detail-empty">No downstream calls.</div>}
        {outgoing.map((e) => {
          const to = nodesMap[e.to];
          if (!to) return null;
          return (
            <button key={e.id} className="detail-edge-row" onClick={() => onOpen(to.id)}>
              <span style={{ color: 'var(--neon)' }}>→</span>
              <span className="nm">{to.label}</span>
              <span className="pr">{e.protocol}</span>
              <span className="lt">{e.latencyMs}ms</span>
              <span className="rp">{e.rps} rps</span>
            </button>
          );
        })}
      </Card>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="detail-card">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

function SliderRow({
  label,
  unit,
  prefix,
  min,
  max,
  step = 1,
  value,
  onChange,
}: {
  label: string;
  unit: string;
  prefix?: boolean;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="detail-slider">
      <div className="row">
        <span className="lb">{label}</span>
        <span className="val">
          {prefix ? unit : ''}
          {value.toLocaleString()}
          {!prefix ? ` ${unit}` : ''}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
      />
    </div>
  );
}

function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="detail-field">
      <span className="lb">{label}</span>
      <span className="v">{children}</span>
    </div>
  );
}

/* scaling prefs storage: node.notes can optionally contain a trailing '~~scaling:<json>' sentinel */

interface ScalingPrefs {
  targetCpu: number;
  min: number;
  max: number;
  scaleUpCd: number;
  scaleDownCd: number;
}

const SCALING_RE = /~~scaling:(\{.*\})$/;

function parseScaling(notes?: string): ScalingPrefs {
  const defaults: ScalingPrefs = { targetCpu: 70, min: 1, max: 16, scaleUpCd: 30, scaleDownCd: 300 };
  if (!notes) return defaults;
  const m = notes.match(SCALING_RE);
  if (!m) return defaults;
  try {
    return { ...defaults, ...(JSON.parse(m[1]!) as Partial<ScalingPrefs>) };
  } catch {
    return defaults;
  }
}

function serializeScaling(notes: string | undefined, prefs: ScalingPrefs): string {
  const body = stripScaling(notes);
  return body ? `${body}\n~~scaling:${JSON.stringify(prefs)}` : `~~scaling:${JSON.stringify(prefs)}`;
}

function stripScaling(notes?: string): string {
  if (!notes) return '';
  return notes.replace(SCALING_RE, '').trimEnd();
}

function combineNotes(newBody: string, oldNotes: string | undefined): string {
  const tail = oldNotes?.match(SCALING_RE)?.[0];
  return tail ? `${newBody.trimEnd()}\n${tail}` : newBody;
}

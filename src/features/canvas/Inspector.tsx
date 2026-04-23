import { useMemo } from 'react';
import { catalog } from '$domain/catalog';
import type { EdgeSpec, NodeSpec } from '$domain/types';
import { useGraphStore } from '$stores/graph';
import { useSimStore } from '$stores/sim';
import { useUiStore } from '$stores/ui';
import { useToastStore } from '$lib/toasts';
import { kindColor, renderPaletteIcon, shortLabel } from '$lib/iconRegistry';

export function Inspector() {
  const selectedId = useUiStore((s) => s.selectedNodeId);
  const selectedGroupId = useUiStore((s) => s.selectedGroupId);
  const nodesMap = useGraphStore((s) => s.graph.nodes);
  const edgesMap = useGraphStore((s) => s.graph.edges);
  const groupsMap = useGraphStore((s) => s.graph.groups);
  const updateNode = useGraphStore((s) => s.updateNode);
  const removeNode = useGraphStore((s) => s.removeNode);
  const connectFn = useGraphStore((s) => s.connect);
  const removeEdgeFn = useGraphStore((s) => s.removeEdge);
  const metrics = useSimStore((s) => s.metrics);
  const connectFromId = useUiStore((s) => s.connectFromId);
  const setConnectFrom = useUiStore((s) => s.setConnectFrom);
  const clearConnectFrom = useUiStore((s) => s.clearConnectFrom);
  const pushToast = useToastStore((s) => s.push);

  const group = selectedGroupId ? groupsMap[selectedGroupId] : null;
  if (group) return <GroupInspector groupId={group.id} />;

  const node = selectedId ? nodesMap[selectedId] : null;

  if (!node) return <EmptyInspector />;

  const def = catalog[node.kind];
  const edges = Object.values(edgesMap);
  const incoming = edges.filter((e) => e.to === node.id);
  const outgoing = edges.filter((e) => e.from === node.id);
  const load = metrics[node.id]?.loadPct ?? 0;
  const rps = Math.round((node.capacity * node.instances * load) / 1000) * 1000;
  const outgoingIds = new Set(outgoing.map((e) => e.to));
  const candidates = Object.values(nodesMap).filter((n) => n.id !== node.id && !outgoingIds.has(n.id));
  const isPointClickArmed = connectFromId === node.id;

  return (
    <div className="inspector">
      <InspectorHead node={node} onDelete={() => removeNode(node.id)} />

      <div className="section">
        <h5>Live Metrics</h5>
        <Gauge name="Load" value={load * 100} display={`${Math.round(load * 100)}%`} />
        <Gauge name="RPS" value={Math.min(100, rps / 150)} display={`${rps}`} />
        <Gauge
          name="p99"
          value={Math.min(100, 30 + load * 60)}
          display={`${Math.round(30 + load * 220)}ms`}
        />
      </div>

      <div className="section">
        <h5>Identity</h5>
        <div className="field">
          <span>Name</span>
          <input
            type="text"
            value={node.label}
            onChange={(e) => updateNode(node.id, { label: e.target.value })}
          />
        </div>
        <div className="field">
          <span>Kind</span>
          <span className="v" style={{ color: def.color }}>
            {def.label}
          </span>
        </div>
      </div>

      <div className="section">
        <h5>Resources</h5>
        <Slider
          name="CPU"
          min={1}
          max={64}
          value={node.cpu ?? 8}
          onChange={(v) => updateNode(node.id, { cpu: v })}
          unit="vCPU"
        />
        <Slider
          name="RAM"
          min={1}
          max={1024}
          value={node.ram ?? 16}
          onChange={(v) => updateNode(node.id, { ram: v })}
          unit="GB"
        />
        <Slider
          name="Inst"
          min={1}
          max={64}
          value={node.instances}
          onChange={(v) => updateNode(node.id, { instances: v })}
          unit="×"
          prefix
        />
        <Slider
          name="Cap"
          min={100}
          max={100000}
          value={node.capacity}
          onChange={(v) => updateNode(node.id, { capacity: v })}
          unit="rps"
          step={100}
        />
      </div>

      <div className="section">
        <h5>Add connection</h5>
        <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
          <button
            type="button"
            className={`btn sm ${isPointClickArmed ? 'primary' : ''}`}
            style={{ flex: 1 }}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (isPointClickArmed) {
                clearConnectFrom();
              } else {
                setConnectFrom(node.id);
                pushToast('Click target node…', 'ok');
              }
            }}
          >
            {isPointClickArmed ? '⏹ Cancel' : '+ Point & click'}
          </button>
        </div>
        <select
          value=""
          onChange={(e) => {
            const toId = e.target.value;
            if (!toId) return;
            try {
              connectFn({ from: node.id, to: toId });
              pushToast('Connected', 'ok');
            } catch (err) {
              pushToast((err as Error).message || 'Failed', 'err');
            }
          }}
          style={{
            width: '100%',
            background: 'white',
            border: '1px solid var(--line)',
            borderRadius: 6,
            padding: '6px 8px',
            fontFamily: 'var(--mono)',
            fontSize: 11,
            color: 'var(--text)',
          }}
        >
          <option value="">Connect to…</option>
          {candidates.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <div className="section">
        <h5>Connections · {incoming.length + outgoing.length}</h5>
        {[
          ...incoming.map((e) => ({ e, dir: 'in' as const })),
          ...outgoing.map((e) => ({ e, dir: 'out' as const })),
        ].map(({ e, dir }) => {
          const other = nodesMap[dir === 'in' ? e.from : e.to];
          if (!other) return null;
          return (
            <div
              key={e.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 8px',
                border: '1px solid var(--line)',
                borderRadius: 6,
                marginBottom: 4,
                fontSize: 11,
              }}
            >
              <span style={{ color: dir === 'in' ? 'var(--data)' : 'var(--neon)' }}>
                {dir === 'in' ? '←' : '→'}
              </span>
              <span style={{ flex: 1, color: 'var(--text)' }}>{other.label}</span>
              <span style={{ color: 'var(--text-3)', fontSize: 10 }}>{e.protocol}</span>
              <span style={{ color: 'var(--text-2)', fontSize: 10 }}>{e.latencyMs}ms</span>
              <button
                className="btn icon sm"
                title="Remove connection"
                onClick={() => {
                  removeEdgeFn(e.id);
                  pushToast('Removed connection', 'warn');
                }}
                style={{
                  color: 'var(--err)',
                  border: '1px solid rgba(239,68,68,0.3)',
                  padding: 2,
                  width: 20,
                  height: 20,
                }}
              >
                <svg width="10" height="10" viewBox="0 0 12 12">
                  <path d="M3 3l6 6M9 3L3 9" stroke="currentColor" strokeWidth="1.3" />
                </svg>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function InspectorHead({ node, onDelete }: { node: NodeSpec; onDelete: () => void }) {
  const iconHtml = useMemo(() => renderPaletteIcon(node.kind), [node.kind]);
  const def = catalog[node.kind];
  return (
    <div className="head">
      <div className="ic" dangerouslySetInnerHTML={{ __html: iconHtml }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="title" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {node.label}
        </div>
        <div className="sub" style={{ color: kindColor(node.kind) }}>
          {def.label} · {shortLabel(node.kind)}
        </div>
      </div>
      <button
        className="btn icon sm"
        onClick={onDelete}
        title="Delete"
        style={{ color: 'var(--err)', border: '1px solid rgba(239,68,68,0.3)' }}
      >
        <svg width="12" height="12" viewBox="0 0 12 12">
          <path d="M3 3l6 6M9 3L3 9" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      </button>
    </div>
  );
}

function EmptyInspector() {
  return (
    <div className="inspector">
      <div className="head">
        <div>
          <div className="title">Inspector</div>
          <div className="sub">Nothing selected</div>
        </div>
      </div>
      <div className="section">
        <h5>Quick Actions</h5>
        <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
          <button className="btn ghost" style={{ width: '100%', textAlign: 'left' }}>
            ⌕ Find bottlenecks
          </button>
          <button className="btn ghost" style={{ width: '100%', textAlign: 'left' }}>
            ◎ Auto-layout iso grid
          </button>
          <button className="btn ghost" style={{ width: '100%', textAlign: 'left' }}>
            ⎘ Duplicate service cluster
          </button>
        </div>
      </div>
      <div className="section">
        <h5>Keyboard</h5>
        <Field k="Pan" v="drag bg" />
        <Field k="Zoom" v="wheel" />
        <Field k="Simulate" v="space" />
        <Field k="Delete" v="⌫ / del" />
      </div>
    </div>
  );
}

function Gauge({ name, value, display }: { name: string; value: number; display: string }) {
  return (
    <div className="gauge">
      <span className="name">{name}</span>
      <div className="bar">
        <div className="fill" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
      <span className="val">{display}</span>
    </div>
  );
}

function Slider({
  name,
  min,
  max,
  value,
  onChange,
  unit,
  prefix,
  step = 1,
}: {
  name: string;
  min: number;
  max: number;
  value: number;
  onChange: (v: number) => void;
  unit: string;
  prefix?: boolean;
  step?: number;
}) {
  return (
    <div className="slider-row">
      <span className="name">{name}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
      />
      <span className="val">
        {prefix ? unit : ''}
        {value}
        {!prefix ? unit : ''}
      </span>
    </div>
  );
}

function Field({ k, v }: { k: string; v: string }) {
  return (
    <div className="field">
      <span>{k}</span>
      <span className="v">{v}</span>
    </div>
  );
}

function GroupInspector({ groupId }: { groupId: string }) {
  const group = useGraphStore((s) => s.graph.groups[groupId]);
  const nodesMap = useGraphStore((s) => s.graph.nodes);
  const renameGroup = useGraphStore((s) => s.renameGroup);
  const toggleGroup = useGraphStore((s) => s.toggleGroup);
  const removeGroup = useGraphStore((s) => s.removeGroup);
  const clearSelection = useUiStore((s) => s.clearSelection);
  const pushToast = useToastStore((s) => s.push);

  if (!group) return <EmptyInspector />;

  return (
    <div className="inspector">
      <div className="head">
        <div
          className="ic"
          style={{
            width: 32,
            height: 32,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, rgba(59,130,246,0.18), rgba(6,182,212,0.18))',
            borderRadius: 8,
            fontFamily: 'var(--mono)',
            fontSize: 12,
            fontWeight: 700,
            color: 'var(--neon)',
          }}
        >
          ×{group.memberIds.length}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="title">{group.label}</div>
          <div className="sub">Group · {group.collapsed ? 'collapsed' : 'expanded'}</div>
        </div>
        <button
          className="btn icon sm"
          onClick={() => {
            removeGroup(group.id);
            clearSelection();
            pushToast('Ungrouped', 'ok');
          }}
          title="Ungroup"
          style={{ color: 'var(--err)', border: '1px solid rgba(239,68,68,0.3)' }}
        >
          <svg width="12" height="12" viewBox="0 0 12 12">
            <path d="M3 3l6 6M9 3L3 9" stroke="currentColor" strokeWidth="1.3" />
          </svg>
        </button>
      </div>

      <div className="section">
        <h5>Identity</h5>
        <div className="field">
          <span>Label</span>
          <input type="text" value={group.label} onChange={(e) => renameGroup(group.id, e.target.value)} />
        </div>
      </div>

      <div className="section">
        <h5>Controls</h5>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn sm" style={{ flex: 1 }} onClick={() => toggleGroup(group.id)}>
            {group.collapsed ? 'Expand' : 'Collapse'}
          </button>
          <button
            className="btn sm ghost"
            style={{ flex: 1 }}
            onClick={() => {
              removeGroup(group.id);
              clearSelection();
              pushToast('Ungrouped', 'ok');
            }}
          >
            Ungroup
          </button>
        </div>
      </div>

      <div className="section">
        <h5>Members · {group.memberIds.length}</h5>
        {group.memberIds.map((mid) => {
          const n = nodesMap[mid];
          if (!n) return null;
          return (
            <div
              key={mid}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 8px',
                border: '1px solid var(--line)',
                borderRadius: 6,
                marginBottom: 4,
                fontSize: 11,
              }}
            >
              <span style={{ flex: 1 }}>{n.label}</span>
              <span style={{ color: 'var(--text-3)', fontSize: 10 }}>{catalog[n.kind].label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export type { EdgeSpec };

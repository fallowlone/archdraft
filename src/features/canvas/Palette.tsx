import { memo, useMemo, useState } from 'react';
import { catalog, categoriesOrder } from '$domain/catalog';
import type { NodeKind } from '$domain/types';
import { renderPaletteIcon } from '$lib/iconRegistry';

const LABEL_BY_CAT = {
  infra: 'Network',
  data: 'Data',
  frontend: 'Frontend',
  backend: 'Backend',
} as const;

export function Palette() {
  const [q, setQ] = useState('');

  const grouped = useMemo(() => {
    const groups: Record<string, NodeKind[]> = {};
    for (const [k, v] of Object.entries(catalog) as [NodeKind, (typeof catalog)[NodeKind]][]) {
      if (q && !v.label.toLowerCase().includes(q.toLowerCase())) continue;
      (groups[v.category] ||= []).push(k);
    }
    return groups;
  }, [q]);

  const total = Object.keys(catalog).length;

  return (
    <div className="palette">
      <div style={{ padding: '4px 14px 14px', borderBottom: '1px solid var(--line)', marginBottom: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ fontSize: 9, color: 'var(--text-3)', letterSpacing: '0.14em' }}>LIBRARY</div>
          <div style={{ flex: 1, height: 1, background: 'var(--line)' }} />
          <span style={{ fontSize: 9, color: 'var(--text-3)' }}>{total}</span>
        </div>
        <input
          placeholder="search components…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{
            width: '100%',
            marginTop: 10,
            background: 'white',
            border: '1px solid var(--line)',
            borderRadius: 6,
            padding: '6px 10px',
            color: 'var(--text)',
            fontSize: 11,
            fontFamily: 'var(--mono)',
          }}
        />
      </div>

      {categoriesOrder.map((cat) => {
        const types = grouped[cat];
        if (!types || types.length === 0) return null;
        return (
          <div className="group" key={cat}>
            <h4>{LABEL_BY_CAT[cat]}</h4>
            <div className="items">
              {types.map((t) => (
                <PaletteItem key={t} kind={t} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const PaletteItem = memo(function PaletteItem({ kind }: { kind: NodeKind }) {
  const svg = useMemo(() => renderPaletteIcon(kind), [kind]);
  return (
    <div
      className="comp"
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('compType', kind);
        e.dataTransfer.effectAllowed = 'copy';
      }}
    >
      <div className="icon" dangerouslySetInnerHTML={{ __html: svg }} />
      <div className="name">{catalog[kind].label}</div>
    </div>
  );
});

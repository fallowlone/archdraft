import { memo, useCallback, useRef } from 'react';
import type { GroupSpec } from '$domain/types';
import { project, unproject } from './iso2d';
import { useGraphStore } from '$stores/graph';
import { useUiStore } from '$stores/ui';

interface Props {
  group: GroupSpec;
  selected: boolean;
  hovered: boolean;
}

export const GroupNode = memo(function GroupNode({ group, selected, hovered }: Props) {
  const p = project(group.pos.x, group.pos.y);
  const baseX = p.sx - 60;
  const baseY = p.sy - 60;

  const dragRef = useRef<{ mx: number; my: number; gx: number; gy: number } | null>(null);
  const rafRef = useRef<number | null>(null);
  const pendingPos = useRef<{ x: number; y: number } | null>(null);

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      useUiStore.getState().selectGroup(group.id);
      const zoom = useUiStore.getState().camera.zoom;
      dragRef.current = { mx: e.clientX, my: e.clientY, gx: group.pos.x, gy: group.pos.y };

      const flush = () => {
        rafRef.current = null;
        const pos = pendingPos.current;
        if (pos) useGraphStore.getState().moveGroup(group.id, pos);
      };

      const onMove = (ev: MouseEvent) => {
        const d = dragRef.current;
        if (!d) return;
        const dx = (ev.clientX - d.mx) / zoom;
        const dy = (ev.clientY - d.my) / zoom;
        const { x, y } = unproject(dx, dy);
        pendingPos.current = { x: d.gx + x, y: d.gy + y };
        if (rafRef.current == null) rafRef.current = requestAnimationFrame(flush);
      };
      const onUp = () => {
        if (rafRef.current != null) {
          cancelAnimationFrame(rafRef.current);
          flush();
        }
        dragRef.current = null;
        pendingPos.current = null;
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [group.id, group.pos.x, group.pos.y],
  );

  const onDblClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      useGraphStore.getState().toggleGroup(group.id);
    },
    [group.id],
  );

  const onMouseEnter = useCallback(() => useUiStore.getState().setHovered(group.id), [group.id]);
  const onMouseLeave = useCallback(() => useUiStore.getState().setHovered(null), []);

  const count = group.memberIds.length;

  return (
    <div
      className={`group-node ${hovered ? 'hover' : ''} ${selected ? 'selected' : ''}`}
      data-group-id={group.id}
      style={{ position: 'absolute', left: baseX, top: baseY, width: 120, height: 100 }}
      onMouseDown={onMouseDown}
      onDoubleClick={onDblClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      title="Double-click to expand"
    >
      <svg viewBox="0 0 120 100" width="120" height="100" style={{ overflow: 'visible' }}>
        <ellipse cx="60" cy="82" rx="40" ry="8" fill="rgba(15,23,42,0.2)" />
        <path
          d="M18,58 L60,38 L102,58 L60,78 Z"
          fill="rgba(59,130,246,0.22)"
          stroke="var(--neon)"
          strokeWidth="1.2"
        />
        <path
          d="M18,48 L60,28 L102,48 L60,68 Z"
          fill="rgba(59,130,246,0.45)"
          stroke="var(--neon)"
          strokeWidth="1.2"
        />
        <path d="M18,38 L60,18 L102,38 L60,58 Z" fill="white" stroke="var(--neon)" strokeWidth="1.4" />
        <text
          x="60"
          y="42"
          textAnchor="middle"
          fontFamily="JetBrains Mono"
          fontSize="13"
          fontWeight="700"
          fill="var(--neon)"
        >
          ×{count}
        </text>
      </svg>
      <div className="label">
        <span className="t">{group.label}</span>
      </div>
    </div>
  );
});

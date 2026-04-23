import { memo, useCallback, useRef } from 'react';
import type { NodeSpec, Port } from '$domain/types';
import { Node2D5 } from './Node2D5';
import { PortHandles } from './PortHandles';
import { project, unproject } from './iso2d';
import { useGraphStore } from '$stores/graph';
import { useUiStore } from '$stores/ui';

export type ConnectStatus = 'idle' | 'valid' | 'invalid';

interface Props {
  node: NodeSpec;
  selected: boolean;
  hovered: boolean;
  overloaded: boolean;
  load: number;
  simRunning: boolean;
  show3DBars: boolean;
  connectStatus: ConnectStatus;
  showPorts: boolean;
  onPortMouseDown: (nodeId: string, port: Port, e: React.MouseEvent) => void;
  onNodeMouseUp?: (nodeId: string) => void;
  onNodeClick?: (nodeId: string, e: React.MouseEvent) => void;
}

export const SceneNode = memo(function SceneNode({
  node,
  selected,
  hovered,
  overloaded,
  load,
  simRunning,
  show3DBars,
  connectStatus,
  showPorts,
  onPortMouseDown,
  onNodeMouseUp,
  onNodeClick,
}: Props) {
  const p = project(node.pos.x, node.pos.y);
  const baseX = p.sx - 55;
  const baseY = p.sy - 60;

  const dragRef = useRef<{ mx: number; my: number; nx: number; ny: number } | null>(null);
  const moveRafRef = useRef<number | null>(null);
  const pendingPos = useRef<{ x: number; y: number } | null>(null);

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      // Port handles call stopPropagation themselves; if we got here, the press is on the body
      e.stopPropagation();
      // Shift-click: don't drag, let Scene.onNodeClick handle multi-select toggle
      if (e.shiftKey) return;
      useUiStore.getState().selectNode(node.id);
      const camera = useUiStore.getState().camera;
      dragRef.current = { mx: e.clientX, my: e.clientY, nx: node.pos.x, ny: node.pos.y };
      const startZoom = camera.zoom;

      const flush = () => {
        moveRafRef.current = null;
        const pos = pendingPos.current;
        if (pos) useGraphStore.getState().moveNode(node.id, pos);
      };

      const onMove = (ev: MouseEvent) => {
        const d = dragRef.current;
        if (!d) return;
        const dx = (ev.clientX - d.mx) / startZoom;
        const dy = (ev.clientY - d.my) / startZoom;
        const { x, y } = unproject(dx, dy);
        pendingPos.current = { x: d.nx + x, y: d.ny + y };
        if (moveRafRef.current == null) moveRafRef.current = requestAnimationFrame(flush);
      };
      const onUp = () => {
        if (moveRafRef.current != null) {
          cancelAnimationFrame(moveRafRef.current);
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
    [node.id, node.pos.x, node.pos.y],
  );

  const barColor =
    load > 0.85
      ? 'linear-gradient(to top, #ef4444, #f97316)'
      : load > 0.65
        ? 'linear-gradient(to top, #f59e0b, #f97316)'
        : 'linear-gradient(to top, #10b981, #06b6d4)';

  const classes = [
    'node-2d5',
    hovered && 'hover',
    selected && 'selected',
    overloaded && 'overloaded',
    connectStatus === 'valid' && 'connect-target-valid',
    connectStatus === 'invalid' && 'connect-target-invalid',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={classes}
      data-node-id={node.id}
      style={{ position: 'absolute', left: baseX, top: baseY, width: 110, height: 90 }}
      onMouseEnter={() => useUiStore.getState().setHovered(node.id)}
      onMouseLeave={() => useUiStore.getState().setHovered(null)}
      onMouseDown={onMouseDown}
      onMouseUp={() => onNodeMouseUp?.(node.id)}
      onClick={(e) => onNodeClick?.(node.id, e)}
      onDoubleClick={(e) => {
        e.stopPropagation();
        useUiStore.getState().openDetail(node.id);
      }}
    >
      {simRunning && load > 0.2 && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 65,
            transform: 'translate(-50%, -50%)',
            width: 70,
            height: 20,
            borderRadius: '50%',
            border: `1px solid ${overloaded ? '#ef4444' : load > 0.7 ? '#f59e0b' : 'var(--neon)'}`,
            opacity: 0.6,
            animation: `pulseRing ${Math.max(0.4, 1.4 - load)}s infinite`,
          }}
        />
      )}

      <div className="body">
        <Node2D5 kind={node.kind} selected={selected} overloaded={overloaded} load={load} />
      </div>

      {show3DBars && load > 0.05 && (
        <div className="load-bar">
          <div className="col" style={{ height: 4 + load * 50, background: barColor }} />
        </div>
      )}

      {overloaded && <div className="err-badge">!</div>}

      <PortHandles visible={showPorts} onPortMouseDown={(port, e) => onPortMouseDown(node.id, port, e)} />

      <div className="label">
        <span className="t">{node.label}</span>
        <span className="sub">×{node.instances}</span>
      </div>
    </div>
  );
});

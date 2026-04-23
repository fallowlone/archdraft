import { memo } from 'react';
import type { Port } from '$domain/types';
import { project, portOffset } from './iso2d';
import { edgeBezierD } from '$render/edgePath';

interface Props {
  fromWorld: { x: number; y: number };
  fromPort: Port;
  cursor: { sx: number; sy: number };
}

/**
 * Temporary dashed bezier from the source port to the current cursor (scene space).
 * Rendered inside the <svg> scene layer (same coord system as edges).
 */
export const ConnectOverlay = memo(function ConnectOverlay({ fromWorld, fromPort, cursor }: Props) {
  const p = project(fromWorld.x, fromWorld.y);
  const off = portOffset(fromPort);
  const a = { sx: p.sx + off.dx, sy: p.sy + off.dy - 20 };
  const b = { sx: cursor.sx, sy: cursor.sy };
  const mx = (a.sx + b.sx) / 2;
  const my = (a.sy + b.sy) / 2 - Math.abs(b.sx - a.sx) * 0.08 - 12;
  // Use quadratic (matches Scene edge style) for visual consistency
  void edgeBezierD;
  const d = `M ${a.sx} ${a.sy} Q ${mx} ${my}, ${b.sx} ${b.sy}`;
  return (
    <g pointerEvents="none">
      <path
        d={d}
        fill="none"
        stroke="var(--neon)"
        strokeWidth={1.8}
        strokeDasharray="4 3"
        style={{ filter: 'drop-shadow(0 0 4px var(--neon))' }}
      />
      <circle cx={b.sx} cy={b.sy} r={4} fill="var(--neon)" opacity={0.9} />
    </g>
  );
});

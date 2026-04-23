import { worldToScreen, type IsoConfig } from './iso';
import type { EdgeSpec, Graph, Port } from '$domain/types';

const PORT_OFFSET: Record<Port, { dx: number; dy: number }> = {
  N: { dx: 0, dy: -40 },
  E: { dx: 55, dy: 0 },
  S: { dx: 0, dy: 40 },
  W: { dx: -55, dy: 0 },
};

export function edgeEndpoints(g: Graph, e: EdgeSpec, cfg: IsoConfig = {}) {
  const from = g.nodes[e.from];
  const to = g.nodes[e.to];
  if (!from || !to) return null;
  const a = worldToScreen(from.pos, cfg);
  const b = worldToScreen(to.pos, cfg);
  const pa = PORT_OFFSET[e.fromPort];
  const pb = PORT_OFFSET[e.toPort];
  return {
    a: { sx: a.sx + pa.dx, sy: a.sy + pa.dy },
    b: { sx: b.sx + pb.dx, sy: b.sy + pb.dy },
  };
}

export function edgeBezierD(a: { sx: number; sy: number }, b: { sx: number; sy: number }): string {
  const dx = b.sx - a.sx;
  const curvature = 0.35;
  const c1x = a.sx + dx * curvature;
  const c1y = a.sy;
  const c2x = b.sx - dx * curvature;
  const c2y = b.sy;
  return `M ${a.sx} ${a.sy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${b.sx} ${b.sy}`;
}

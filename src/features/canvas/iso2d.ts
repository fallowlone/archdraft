import type { Port } from '$domain/types';

/**
 * 2:1 iso projection used by the design prototype. Matches sysdes canvas.jsx.
 * World (x, y) → screen (sx, sy).
 */
export function project(x: number, y: number): { sx: number; sy: number } {
  return { sx: (x - y) * 0.866, sy: (x + y) * 0.5 };
}

export function unproject(sx: number, sy: number): { x: number; y: number } {
  const x = sx / 0.866 / 2 + sy;
  const y = -sx / 0.866 / 2 + sy;
  return { x, y };
}

/**
 * Port offset in scene space (same center as node's projected position).
 * Mirrors $render/edgePath PORT_OFFSET so canvas rendering agrees with domain edge endpoints.
 */
export function portOffset(port: Port): { dx: number; dy: number } {
  switch (port) {
    case 'N':
      return { dx: 0, dy: -40 };
    case 'E':
      return { dx: 55, dy: 0 };
    case 'S':
      return { dx: 0, dy: 40 };
    case 'W':
      return { dx: -55, dy: 0 };
  }
}

/** Which port is closest to the given scene-space point, relative to a node at (nsx, nsy). */
export function closestPort(nsx: number, nsy: number, px: number, py: number): Port {
  const ports: Port[] = ['N', 'E', 'S', 'W'];
  let best: Port = 'E';
  let bestDist = Infinity;
  for (const p of ports) {
    const off = portOffset(p);
    const dx = nsx + off.dx - px;
    const dy = nsy + off.dy - py;
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

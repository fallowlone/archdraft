import type { NodeSpec } from '$domain/types';
import { project } from './iso2d';

const NODE_TARGET_SELECTORS = '.node-2d5, .edge-path, .group-node, .group-frame';

export function isBackgroundTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest(NODE_TARGET_SELECTORS)) return false;
  return true;
}

export interface SceneBox {
  sxMin: number;
  syMin: number;
  sxMax: number;
  syMax: number;
}

export function nodesInsideBox(nodes: NodeSpec[], box: SceneBox): string[] {
  const sxMin = Math.min(box.sxMin, box.sxMax);
  const sxMax = Math.max(box.sxMin, box.sxMax);
  const syMin = Math.min(box.syMin, box.syMax);
  const syMax = Math.max(box.syMin, box.syMax);
  const ids: string[] = [];
  for (const n of nodes) {
    const { sx, sy } = project(n.pos.x, n.pos.y);
    if (sx >= sxMin && sx <= sxMax && sy >= syMin && sy <= syMax) ids.push(n.id);
  }
  return ids;
}

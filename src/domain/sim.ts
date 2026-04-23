import type { Graph, NodeMetrics, NodeStatus } from './types';

interface SimOpts {
  multiplier: number;
  maxPasses?: number;
  epsilon?: number;
}

export interface SimResult {
  metrics: Record<string, NodeMetrics>;
  overloadedEdges: Set<string>;
}

export function simulate(g: Graph, opts: SimOpts): SimResult {
  const maxPasses = opts.maxPasses ?? 10;
  const epsilon = opts.epsilon ?? 0.01;

  const incomingByNode: Record<string, string[]> = {};
  const outgoingByNode: Record<string, string[]> = {};
  for (const e of Object.values(g.edges)) {
    (incomingByNode[e.to] ??= []).push(e.id);
    (outgoingByNode[e.from] ??= []).push(e.id);
  }

  const loads: Record<string, number> = {};
  for (const nid of Object.keys(g.nodes)) loads[nid] = 0;

  const overflowInject: Record<string, number> = {};
  for (const eid of Object.keys(g.edges)) overflowInject[eid] = 0;

  const prevLoadPct: Record<string, number> = {};
  const cascadeFrom: Record<string, string> = {};

  for (let pass = 0; pass < maxPasses; pass++) {
    let maxDelta = 0;
    for (const n of Object.values(g.nodes)) {
      let incoming = 0;
      for (const eid of incomingByNode[n.id] ?? []) {
        const e = g.edges[eid]!;
        incoming += (e.rps * opts.multiplier) + (overflowInject[eid] ?? 0);
      }
      loads[n.id] = incoming;
      const effectiveCapacity = Math.max(1, n.capacity * n.instances);
      const loadPct = incoming / effectiveCapacity;
      const delta = Math.abs(loadPct - (prevLoadPct[n.id] ?? -1));
      if (delta > maxDelta) maxDelta = delta;
      prevLoadPct[n.id] = loadPct;

      if (loadPct > 1.1) {
        const overflow = incoming - effectiveCapacity;
        const outs = outgoingByNode[n.id] ?? [];
        if (outs.length > 0) {
          const share = (overflow * 0.8) / outs.length;
          for (const oid of outs) {
            overflowInject[oid] = share;
            const edge = g.edges[oid]!;
            const prevCascade = cascadeFrom[edge.to];
            const prevLoad = prevLoadPct[edge.to] ?? 0;
            if (prevLoad > 1.1 && !prevCascade) cascadeFrom[edge.to] = n.id;
          }
        }
      }
    }
    if (pass > 0 && maxDelta < epsilon) break;
  }

  const metrics: Record<string, NodeMetrics> = {};
  const overloadedEdges = new Set<string>();
  for (const n of Object.values(g.nodes)) {
    const effectiveCapacity = Math.max(1, n.capacity * n.instances);
    const loadPct = (loads[n.id] ?? 0) / effectiveCapacity;
    const status: NodeStatus =
      loadPct < 0.7 ? 'ok' :
      loadPct < 0.9 ? 'warn' :
      loadPct < 1.1 ? 'over' : 'fail';
    const rec: NodeMetrics = { loadPct, status };
    const cascadeId = cascadeFrom[n.id];
    if (cascadeId) rec.cascadeFromId = cascadeId;
    metrics[n.id] = rec;
  }
  for (const [eid, inj] of Object.entries(overflowInject)) {
    if (inj > 0) overloadedEdges.add(eid);
  }

  return { metrics, overloadedEdges };
}

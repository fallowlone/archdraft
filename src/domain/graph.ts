import { newId } from './ids';
import { catalog } from './catalog';
import type { EdgeSpec, Graph, NodeKind, NodeSpec, Port, Protocol } from './types';

export function createGraph(init: { id?: string; name: string }): Graph {
  const now = Date.now();
  return {
    id: init.id ?? newId('g'),
    name: init.name,
    createdAt: now,
    updatedAt: now,
    nodes: {},
    edges: {},
    groups: {},
    viewport: { zoom: 1, pan: { x: 0, y: 0 } },
  };
}

interface AddNodeInput {
  kind: NodeKind;
  pos: { x: number; y: number };
  label?: string;
  instances?: number;
}

export function addNode(g: Graph, input: AddNodeInput): { graph: Graph; id: string } {
  const defaults = catalog[input.kind];
  const id = newId('n');
  const node: NodeSpec = {
    id,
    kind: input.kind,
    label: input.label ?? defaults.label,
    pos: input.pos,
    instances: input.instances ?? 1,
    capacity: defaults.capacity,
    cpu: defaults.cpu,
    ram: defaults.ram,
  };
  const graph = touch({ ...g, nodes: { ...g.nodes, [id]: node } });
  return { graph, id };
}

export function removeNode(g: Graph, id: string): Graph {
  const target = g.nodes[id];
  if (!target) return g;
  const nodes = { ...g.nodes };
  delete nodes[id];
  const edges: Record<string, EdgeSpec> = {};
  for (const [eid, e] of Object.entries(g.edges)) {
    if (e.from !== id && e.to !== id) edges[eid] = e;
  }
  let groups = g.groups;
  if (target.parentGroupId && groups[target.parentGroupId]) {
    const gr = groups[target.parentGroupId]!;
    const remaining = gr.memberIds.filter((m) => m !== id);
    groups = { ...groups };
    if (remaining.length < 2) {
      // dissolve group that would have < 2 members
      for (const survivor of remaining) {
        const n = nodes[survivor];
        if (!n) continue;
        const { parentGroupId: _omit, ...rest } = n;
        void _omit;
        nodes[survivor] = rest;
      }
      delete groups[gr.id];
    } else {
      groups[gr.id] = { ...gr, memberIds: remaining };
    }
  }
  return touch({ ...g, nodes, edges, groups });
}

export function moveNode(g: Graph, id: string, pos: { x: number; y: number }): Graph {
  const n = g.nodes[id];
  if (!n) return g;
  return touch({ ...g, nodes: { ...g.nodes, [id]: { ...n, pos } } });
}

export function updateNode(g: Graph, id: string, patch: Partial<Omit<NodeSpec, 'id' | 'kind'>>): Graph {
  const n = g.nodes[id];
  if (!n) return g;
  return touch({ ...g, nodes: { ...g.nodes, [id]: { ...n, ...patch } } });
}

interface ConnectInput {
  from: string;
  to: string;
  fromPort?: Port;
  toPort?: Port;
  protocol?: Protocol;
  latencyMs?: number;
  rps?: number;
}

export function connect(g: Graph, input: ConnectInput): { graph: Graph; id: string } {
  if (input.from === input.to) throw new Error('self-loop not allowed');
  if (!g.nodes[input.from]) throw new Error(`from node missing: ${input.from}`);
  if (!g.nodes[input.to]) throw new Error(`to node missing: ${input.to}`);

  const existing = Object.values(g.edges).find((e) => e.from === input.from && e.to === input.to);
  if (existing) return { graph: g, id: existing.id };

  const id = newId('e');
  const edge: EdgeSpec = {
    id,
    from: input.from,
    to: input.to,
    fromPort: input.fromPort ?? 'E',
    toPort: input.toPort ?? 'W',
    protocol: input.protocol ?? 'http',
    latencyMs: input.latencyMs ?? 20,
    rps: input.rps ?? 100,
  };
  return { graph: touch({ ...g, edges: { ...g.edges, [id]: edge } }), id };
}

export function removeEdge(g: Graph, id: string): Graph {
  if (!g.edges[id]) return g;
  const edges = { ...g.edges };
  delete edges[id];
  return touch({ ...g, edges });
}

export function updateEdge(
  g: Graph,
  id: string,
  patch: Partial<Omit<EdgeSpec, 'id' | 'from' | 'to'>>,
): Graph {
  const e = g.edges[id];
  if (!e) return g;
  return touch({ ...g, edges: { ...g.edges, [id]: { ...e, ...patch } } });
}

function touch(g: Graph): Graph {
  return { ...g, updatedAt: Date.now() };
}

import { describe, it, expect } from 'vitest';
import {
  createGraph,
  addNode,
  removeNode,
  moveNode,
  updateNode,
  connect,
  removeEdge,
  updateEdge,
} from './graph';

describe('graph', () => {
  it('creates empty graph', () => {
    const g = createGraph({ name: 'Test' });
    expect(g.name).toBe('Test');
    expect(Object.keys(g.nodes).length).toBe(0);
    expect(Object.keys(g.edges).length).toBe(0);
  });

  it('adds a node and assigns unique id', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'server', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 10, y: 0 } });
    expect(a).not.toBe(b);
    expect(g2.nodes[a]).toBeDefined();
    expect(g2.nodes[b]).toBeDefined();
  });

  it('removes node and cascades edges', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const { graph: g3 } = connect(g2, { from: a, to: b });
    const g4 = removeNode(g3, a);
    expect(g4.nodes[a]).toBeUndefined();
    expect(Object.values(g4.edges).length).toBe(0);
  });

  it('rejects self-loop', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'server', pos: { x: 0, y: 0 } });
    expect(() => connect(g1, { from: a, to: a })).toThrow(/self-loop/);
  });

  it('rejects invalid node reference', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'server', pos: { x: 0, y: 0 } });
    expect(() => connect(g1, { from: a, to: 'missing' })).toThrow(/node/);
  });

  it('merges duplicate edge direction', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const { graph: g3, id: e1 } = connect(g2, { from: a, to: b });
    const { graph: g4, id: e2 } = connect(g3, { from: a, to: b });
    expect(e2).toBe(e1);
    expect(Object.keys(g4.edges).length).toBe(1);
  });

  it('moveNode updates pos only', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'server', pos: { x: 0, y: 0 } });
    const g2 = moveNode(g1, a, { x: 50, y: 30 });
    expect(g2.nodes[a]!.pos).toEqual({ x: 50, y: 30 });
  });

  it('updateNode patches fields', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'server', pos: { x: 0, y: 0 } });
    const g2 = updateNode(g1, a, { instances: 3, label: 'API' });
    expect(g2.nodes[a]!.instances).toBe(3);
    expect(g2.nodes[a]!.label).toBe('API');
  });

  it('updates edge and removes edge', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const { graph: g3, id: e } = connect(g2, { from: a, to: b });
    const g4 = updateEdge(g3, e, { rps: 500, protocol: 'grpc' });
    expect(g4.edges[e]!.rps).toBe(500);
    expect(g4.edges[e]!.protocol).toBe('grpc');
    const g5 = removeEdge(g4, e);
    expect(g5.edges[e]).toBeUndefined();
  });
});

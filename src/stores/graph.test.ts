import { beforeEach, describe, expect, it } from 'vitest';
import { useGraphStore } from './graph';
import { videoStreamingSeed } from '$lib/seed';

describe('useGraphStore', () => {
  beforeEach(() => {
    useGraphStore.getState().load(videoStreamingSeed());
  });

  it('load replaces graph and resets history', () => {
    const next = { ...useGraphStore.getState().graph, name: 'Test' };
    useGraphStore.getState().load(next);
    expect(useGraphStore.getState().graph.name).toBe('Test');
    expect(useGraphStore.getState().canUndo()).toBe(false);
  });

  it('addNode + undo restores previous graph', () => {
    const before = Object.keys(useGraphStore.getState().graph.nodes).length;
    const id = useGraphStore.getState().addNode({ kind: 'server', pos: { x: 10, y: 20 } });
    expect(useGraphStore.getState().graph.nodes[id]).toBeDefined();
    expect(Object.keys(useGraphStore.getState().graph.nodes)).toHaveLength(before + 1);
    useGraphStore.getState().undo();
    expect(Object.keys(useGraphStore.getState().graph.nodes)).toHaveLength(before);
  });

  it('removeNode also drops incident edges', () => {
    const g = useGraphStore.getState().graph;
    const nodeId = Object.keys(g.nodes)[0]!;
    const incidentBefore = Object.values(g.edges).some((e) => e.from === nodeId || e.to === nodeId);
    expect(incidentBefore).toBe(true);
    useGraphStore.getState().removeNode(nodeId);
    const after = useGraphStore.getState().graph;
    expect(after.nodes[nodeId]).toBeUndefined();
    expect(Object.values(after.edges).some((e) => e.from === nodeId || e.to === nodeId)).toBe(false);
  });

  it('connect returns an edge id and rejects self-loops', () => {
    const ids = Object.keys(useGraphStore.getState().graph.nodes);
    const a = ids[0]!;
    const b = ids[1]!;
    // find a pair not already connected
    const edges = Object.values(useGraphStore.getState().graph.edges);
    const connected = edges.some((e) => e.from === a && e.to === b);
    const target = connected
      ? (ids.find((x) => x !== a && x !== b && !edges.some((e) => e.from === a && e.to === x)) ?? b)
      : b;
    const id = useGraphStore.getState().connect({ from: a, to: target });
    expect(useGraphStore.getState().graph.edges[id]).toBeDefined();
    expect(() => useGraphStore.getState().connect({ from: a, to: a })).toThrow(/self-loop/);
  });
});

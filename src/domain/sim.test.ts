import { describe, it, expect } from 'vitest';
import { simulate } from './sim';
import { createGraph, addNode, connect, updateNode, updateEdge } from './graph';

describe('simulate', () => {
  it('computes ok status under capacity', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const { graph: g3, id: e } = connect(g2, { from: a, to: b });
    const g4 = updateEdge(g3, e, { rps: 100 });
    const { metrics } = simulate(g4, { multiplier: 1 });
    expect(metrics[b]!.status).toBe('ok');
    expect(metrics[b]!.loadPct).toBeCloseTo(100 / 3000, 3);
  });

  it('marks node over when load exceeds 0.9', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const { graph: g3, id: e } = connect(g2, { from: a, to: b });
    const g4 = updateEdge(g3, e, { rps: 2900 });
    const { metrics } = simulate(g4, { multiplier: 1 });
    expect(metrics[b]!.status).toBe('over');
  });

  it('marks fail above 1.1 and propagates cascade', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const { graph: g3, id: c } = addNode(g2, { kind: 'server', pos: { x: 2, y: 0 } });
    const { graph: g4, id: e1 } = connect(g3, { from: a, to: b });
    const { graph: g5 } = connect(g4, { from: b, to: c });
    const g6 = updateEdge(g5, e1, { rps: 10000 });
    const { metrics } = simulate(g6, { multiplier: 1 });
    expect(metrics[b]!.status).toBe('fail');
    expect(metrics[c]!.cascadeFromId).toBe(b);
  });

  it('applies multiplier', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const { graph: g3, id: e } = connect(g2, { from: a, to: b });
    const g4 = updateEdge(g3, e, { rps: 100 });
    const { metrics: m1 } = simulate(g4, { multiplier: 1 });
    const { metrics: m5 } = simulate(g4, { multiplier: 5 });
    expect(m5[b]!.loadPct).toBeCloseTo(m1[b]!.loadPct * 5, 3);
  });

  it('scales by instances', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const g3 = updateNode(g2, b, { instances: 3 });
    const { graph: g4, id: e } = connect(g3, { from: a, to: b });
    const g5 = updateEdge(g4, e, { rps: 300 });
    const { metrics } = simulate(g5, { multiplier: 1 });
    expect(metrics[b]!.loadPct).toBeCloseTo(300 / (3000 * 3), 3);
  });
});

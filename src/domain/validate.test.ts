import { describe, it, expect } from 'vitest';
import { validateStatic, validateRuntime } from './validate';
import { createGraph, addNode, connect, updateNode } from './graph';
import type { NodeMetrics } from './types';

describe('validateStatic', () => {
  it('flags unreachable non-client node', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1 } = addNode(g0, { kind: 'server', pos: { x: 0, y: 0 } });
    const issues = validateStatic(g1);
    expect(issues.some((i) => i.kind === 'unreachable')).toBe(true);
  });

  it('does not flag client as unreachable', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1 } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const issues = validateStatic(g1);
    expect(issues.some((i) => i.kind === 'unreachable')).toBe(false);
  });

  it('flags SPOF single-instance DB with multiple upstreams', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const { graph: g3, id: c } = addNode(g2, { kind: 'server', pos: { x: 1, y: 1 } });
    const { graph: g4, id: db } = addNode(g3, { kind: 'db_sql', pos: { x: 2, y: 0 } });
    const { graph: g5 } = connect(g4, { from: a, to: b });
    const { graph: g6 } = connect(g5, { from: a, to: c });
    const { graph: g7 } = connect(g6, { from: b, to: db });
    const { graph: g8 } = connect(g7, { from: c, to: db });
    const issues = validateStatic(g8);
    expect(issues.some((i) => i.kind === 'spof' && i.nodeId === db)).toBe(true);
  });

  it('does not flag SPOF when db has multiple instances', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const { graph: g3, id: c } = addNode(g2, { kind: 'server', pos: { x: 1, y: 1 } });
    const { graph: g4, id: db } = addNode(g3, { kind: 'db_sql', pos: { x: 2, y: 0 } });
    const g5 = updateNode(g4, db, { instances: 3 });
    const { graph: g6 } = connect(g5, { from: a, to: b });
    const { graph: g7 } = connect(g6, { from: a, to: c });
    const { graph: g8 } = connect(g7, { from: b, to: db });
    const { graph: g9 } = connect(g8, { from: c, to: db });
    const issues = validateStatic(g9);
    expect(issues.some((i) => i.kind === 'spof' && i.nodeId === db)).toBe(false);
  });

  it('flags missing auth between client and gateway', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: c } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: gw } = addNode(g1, { kind: 'gateway', pos: { x: 1, y: 0 } });
    const { graph: g3 } = connect(g2, { from: c, to: gw });
    const issues = validateStatic(g3);
    expect(issues.some((i) => i.kind === 'no-auth' && i.nodeId === gw)).toBe(true);
  });

  it('does not flag no-auth when auth sits between', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: c } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: a } = addNode(g1, { kind: 'auth', pos: { x: 1, y: 0 } });
    const { graph: g3, id: gw } = addNode(g2, { kind: 'gateway', pos: { x: 2, y: 0 } });
    const { graph: g4 } = connect(g3, { from: c, to: a });
    const { graph: g5 } = connect(g4, { from: a, to: gw });
    const issues = validateStatic(g5);
    expect(issues.some((i) => i.kind === 'no-auth')).toBe(false);
  });

  it('flags no-lb when instances>1 without LB upstream', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: c } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: s } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const g3 = updateNode(g2, s, { instances: 3 });
    const { graph: g4 } = connect(g3, { from: c, to: s });
    const issues = validateStatic(g4);
    expect(issues.some((i) => i.kind === 'no-lb' && i.nodeId === s)).toBe(true);
  });

  it('flags no-cdn when s3 feeds client directly', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: c } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: s } = addNode(g1, { kind: 's3', pos: { x: 1, y: 0 } });
    const { graph: g3 } = connect(g2, { from: c, to: s });
    const issues = validateStatic(g3);
    expect(issues.some((i) => i.kind === 'no-cdn')).toBe(true);
  });
});

describe('validateRuntime', () => {
  it('flags overload and cascade', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'server', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'db_sql', pos: { x: 1, y: 0 } });
    const { graph: g3 } = connect(g2, { from: a, to: b });
    const metrics: Record<string, NodeMetrics> = {
      [a]: { loadPct: 1.2, status: 'fail' },
      [b]: { loadPct: 1.3, status: 'fail', cascadeFromId: a },
    };
    const issues = validateRuntime(g3, metrics);
    expect(issues.some((i) => i.kind === 'overload' && i.nodeId === a)).toBe(true);
    expect(issues.some((i) => i.kind === 'cascade' && i.nodeId === b)).toBe(true);
  });
});

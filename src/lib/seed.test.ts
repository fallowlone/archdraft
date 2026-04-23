import { describe, expect, it } from 'vitest';
import { videoStreamingSeed } from './seed';
import { catalog } from '$domain/catalog';

describe('videoStreamingSeed', () => {
  const g = videoStreamingSeed();

  it('has 12 nodes and 14 edges (matches design scenario)', () => {
    expect(Object.keys(g.nodes)).toHaveLength(12);
    expect(Object.keys(g.edges)).toHaveLength(14);
  });

  it('every node kind is present in the domain catalog', () => {
    for (const n of Object.values(g.nodes)) {
      expect(catalog[n.kind], `unknown kind ${n.kind}`).toBeDefined();
      expect(n.capacity).toBeGreaterThan(0);
      expect(n.instances).toBeGreaterThan(0);
    }
  });

  it('every edge references existing nodes', () => {
    for (const e of Object.values(g.edges)) {
      expect(g.nodes[e.from], `missing from ${e.from}`).toBeDefined();
      expect(g.nodes[e.to], `missing to ${e.to}`).toBeDefined();
    }
  });

  it('produces a stable viewport', () => {
    expect(g.viewport.zoom).toBe(0.85);
  });
});

import { describe, it, expect } from 'vitest';
import { worldToScreen, screenToWorld } from './iso';

describe('iso projection', () => {
  it('origin maps to (0,0)', () => {
    const p = worldToScreen({ x: 0, y: 0 });
    expect(p.sx).toBeCloseTo(0);
    expect(p.sy).toBeCloseTo(0);
  });

  it('round-trips', () => {
    const orig = { x: 123, y: -56 };
    const s = worldToScreen(orig);
    const w = screenToWorld(s);
    expect(w.x).toBeCloseTo(orig.x);
    expect(w.y).toBeCloseTo(orig.y);
  });

  it('z shifts sy upward', () => {
    const a = worldToScreen({ x: 0, y: 0, z: 0 });
    const b = worldToScreen({ x: 0, y: 0, z: 10 });
    expect(b.sy).toBeLessThan(a.sy);
  });
});

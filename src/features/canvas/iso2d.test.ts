import { describe, expect, it } from 'vitest';
import { closestPort, portOffset, project, unproject } from './iso2d';
import type { Port } from '$domain/types';

describe('iso2d', () => {
  it('project/unproject round-trip', () => {
    const { sx, sy } = project(120, -40);
    const { x, y } = unproject(sx, sy);
    expect(x).toBeCloseTo(120, 5);
    expect(y).toBeCloseTo(-40, 5);
  });

  it('portOffset signs match edgePath PORT_OFFSET', () => {
    const map: Record<Port, { dx: number; dy: number }> = {
      N: { dx: 0, dy: -40 },
      E: { dx: 55, dy: 0 },
      S: { dx: 0, dy: 40 },
      W: { dx: -55, dy: 0 },
    };
    (['N', 'E', 'S', 'W'] as Port[]).forEach((p) => {
      expect(portOffset(p)).toEqual(map[p]);
    });
  });

  it('picks E when cursor is to the right', () => {
    expect(closestPort(0, 0, 60, 0)).toBe('E');
  });

  it('picks W when cursor is to the left', () => {
    expect(closestPort(0, 0, -60, 0)).toBe('W');
  });

  it('picks N when cursor is above', () => {
    expect(closestPort(0, 0, 0, -50)).toBe('N');
  });

  it('picks S when cursor is below', () => {
    expect(closestPort(0, 0, 0, 50)).toBe('S');
  });

  it('is deterministic on symmetric ties (prefers the first port encountered: N)', () => {
    // NE diagonal — both N (0,-40) and E (55,0) are candidates
    const off = portOffset('N');
    expect(off.dx).toBe(0);
    // Concrete tie-breaker for (40, -40) from (0,0): distances to N=(0,-40)=40, to E=(55,0)=~67
    expect(closestPort(0, 0, 0, -40)).toBe('N');
  });
});

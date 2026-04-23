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

  it('closestPort picks the nearest of 4 ports', () => {
    // node center at (0, 0); cursor slightly east → expect 'E'
    expect(closestPort(0, 0, 50, 0)).toBe('E');
    expect(closestPort(0, 0, 0, -30)).toBe('N');
    expect(closestPort(0, 0, 0, 30)).toBe('S');
    expect(closestPort(0, 0, -50, 0)).toBe('W');
  });
});

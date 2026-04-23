import { describe, expect, it } from 'vitest';
import { ICON_CATALOG, kindColor, renderNode2D5, renderPaletteIcon, shortLabel } from './iconRegistry';
import type { NodeKind } from '$domain/types';
import { catalog } from '$domain/catalog';

describe('iconRegistry', () => {
  it('covers every NodeKind in the domain catalog', () => {
    for (const kind of Object.keys(catalog) as NodeKind[]) {
      expect(ICON_CATALOG[kind], `missing ${kind}`).toBeDefined();
    }
  });

  it('renderPaletteIcon returns a 40x40 svg', () => {
    const svg = renderPaletteIcon('db_sql');
    expect(svg).toMatch(/<svg[^>]*viewBox="0 0 40 40"/);
    expect(svg).toMatch(/^\s*<svg/);
    expect(svg).toMatch(/<\/svg>\s*$/);
  });

  it('renderNode2D5 includes iso plinth and short label', () => {
    const svg = renderNode2D5('db_sql', { load: 0.5 });
    expect(svg).toContain('SQL');
    expect(svg).toMatch(/<ellipse cx="50" cy="64"/);
  });

  it('renderNode2D5 omits sheen when load is low', () => {
    const svg = renderNode2D5('db_sql', { load: 0.05 });
    expect(svg).not.toMatch(/<ellipse cx="50" cy="12"/);
  });

  it('renderNode2D5 draws sheen when load exceeds 0.15', () => {
    const svg = renderNode2D5('db_sql', { load: 0.8 });
    expect(svg).toMatch(/<ellipse cx="50" cy="12"/);
  });

  it('shortLabel and kindColor agree with ICON_CATALOG', () => {
    expect(shortLabel('redis')).toBe(ICON_CATALOG.redis.short);
    expect(kindColor('redis')).toBe(ICON_CATALOG.redis.color);
  });
});

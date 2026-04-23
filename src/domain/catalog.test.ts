import { describe, it, expect } from 'vitest';
import { catalog, categoriesOrder } from './catalog';

describe('catalog', () => {
  it('covers every NodeKind with defaults', () => {
    const kinds = [
      'client',
      'cdn',
      'lb',
      'gateway',
      'auth',
      'server',
      'microservice',
      'cache',
      'redis',
      'queue',
      'db_sql',
      'db_nosql',
      's3',
      'monitor',
      'nextjs',
      'react',
      'vue',
      'angular',
      'nodejs',
      'go',
      'python',
    ] as const;
    for (const k of kinds) {
      expect(catalog[k]).toBeDefined();
      expect(catalog[k].capacity).toBeGreaterThan(0);
      expect(catalog[k].label.length).toBeGreaterThan(0);
      expect(['infra', 'data', 'frontend', 'backend']).toContain(catalog[k].category);
    }
  });

  it('lists categories in stable order', () => {
    expect(categoriesOrder).toEqual(['infra', 'data', 'frontend', 'backend']);
  });
});

import { describe, it, expect } from 'vitest';
import { createIndexedDbRepo } from './indexeddb';
import { createGraph, addNode } from '$domain/graph';

let testCounter = 0;

function getTestDbName() {
  return `archdraft-test-${testCounter++}`;
}

describe('indexeddb repo', () => {
  it('saves, lists, loads', async () => {
    const repo = await createIndexedDbRepo(getTestDbName());
    const g = createGraph({ name: 'A' });
    await repo.save(g);
    const list = await repo.list();
    expect(list).toHaveLength(1);
    expect(list[0]!.name).toBe('A');
    const loaded = await repo.load(g.id);
    expect(loaded.id).toBe(g.id);
  });

  it('deletes', async () => {
    const repo = await createIndexedDbRepo(getTestDbName());
    const g = createGraph({ name: 'A' });
    await repo.save(g);
    await repo.delete(g.id);
    expect(await repo.list()).toHaveLength(0);
  });

  it('duplicates', async () => {
    const repo = await createIndexedDbRepo(getTestDbName());
    const g0 = createGraph({ name: 'Src' });
    const { graph } = addNode(g0, { kind: 'server', pos: { x: 0, y: 0 } });
    await repo.save(graph);
    const newId = await repo.duplicate(graph.id, 'Copy');
    const copy = await repo.load(newId);
    expect(copy.id).toBe(newId);
    expect(copy.name).toBe('Copy');
    expect(Object.keys(copy.nodes)).toHaveLength(1);
  });

  it('roundtrips meta key-value', async () => {
    const repo = await createIndexedDbRepo(getTestDbName());
    await repo.setMeta('lastOpened', 'abc');
    expect(await repo.getMeta<string>('lastOpened')).toBe('abc');
  });
});

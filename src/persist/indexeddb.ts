import { openDB, type IDBPDatabase, deleteDB } from 'idb';
import type { Graph } from '$domain/types';
import { newId } from '$domain/ids';
import type { GraphMeta, Repo } from './repo';

interface Schema {
  graphs: {
    key: string;
    value: Graph;
    indexes: { 'by-updatedAt': number };
  };
  meta: {
    key: string;
    value: unknown;
  };
}

const VERSION = 1;

export async function createIndexedDbRepo(name = 'archdraft'): Promise<Repo> {
  const db: IDBPDatabase<Schema> = await openDB<Schema>(name, VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('graphs')) {
        const s = db.createObjectStore('graphs', { keyPath: 'id' });
        s.createIndex('by-updatedAt', 'updatedAt');
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta');
      }
    },
  });

  return {
    async list() {
      const all = await db.getAllFromIndex('graphs', 'by-updatedAt');
      const meta: GraphMeta[] = all
        .map((g) => ({
          id: g.id,
          name: g.name,
          createdAt: g.createdAt,
          updatedAt: g.updatedAt,
          nodeCount: Object.keys(g.nodes).length,
          edgeCount: Object.keys(g.edges).length,
        }))
        .sort((a, b) => b.updatedAt - a.updatedAt);
      return meta;
    },
    async load(id) {
      const g = await db.get('graphs', id);
      if (!g) throw new Error(`graph not found: ${id}`);
      return g;
    },
    async save(g) {
      await db.put('graphs', g);
    },
    async delete(id) {
      await db.delete('graphs', id);
    },
    async duplicate(id, newName) {
      const src = await db.get('graphs', id);
      if (!src) throw new Error(`graph not found: ${id}`);
      const now = Date.now();
      const copy: Graph = {
        ...structuredClone(src),
        id: newId('g'),
        name: newName ?? `${src.name} copy`,
        createdAt: now,
        updatedAt: now,
      };
      await db.put('graphs', copy);
      return copy.id;
    },
    async getMeta<T = unknown>(key: string): Promise<T | undefined> {
      return (await db.get('meta', key)) as T | undefined;
    },
    async setMeta<T>(key: string, value: T) {
      await db.put('meta', value as unknown, key);
    },
  };
}

import type { Graph } from '$domain/types';

export interface GraphMeta {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  nodeCount: number;
  edgeCount: number;
}

export interface Repo {
  list(): Promise<GraphMeta[]>;
  load(id: string): Promise<Graph>;
  save(g: Graph): Promise<void>;
  delete(id: string): Promise<void>;
  duplicate(id: string, newName?: string): Promise<string>;
  getMeta<T = unknown>(key: string): Promise<T | undefined>;
  setMeta<T>(key: string, value: T): Promise<void>;
}

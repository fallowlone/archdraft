import { createGraph, addNode as addNodeFn, removeNode as removeNodeFn, moveNode as moveNodeFn, updateNode as updateNodeFn, connect as connectFn, removeEdge as removeEdgeFn, updateEdge as updateEdgeFn } from '$domain/graph';
import { createHistory } from '$domain/history';
import type { EdgeSpec, Graph, NodeKind, NodeSpec, Port } from '$domain/types';

class GraphStore {
  graph = $state<Graph>(createGraph({ name: 'Untitled' }));
  private history = createHistory<Graph>({ capacity: 50 });

  load(g: Graph) {
    this.graph = g;
    this.history.clear();
    this.history.push(g);
  }

  private apply(next: Graph) {
    this.graph = next;
    this.history.push(next);
  }

  addNode(input: { kind: NodeKind; pos: { x: number; y: number }; label?: string }): string {
    const { graph, id } = addNodeFn(this.graph, input);
    this.apply(graph);
    return id;
  }
  removeNode(id: string) { this.apply(removeNodeFn(this.graph, id)); }
  moveNode(id: string, pos: { x: number; y: number }) { this.apply(moveNodeFn(this.graph, id, pos)); }
  updateNode(id: string, patch: Partial<Omit<NodeSpec, 'id' | 'kind'>>) { this.apply(updateNodeFn(this.graph, id, patch)); }

  connect(input: { from: string; to: string; fromPort?: Port; toPort?: Port }): string {
    const { graph, id } = connectFn(this.graph, input);
    this.apply(graph);
    return id;
  }
  removeEdge(id: string) { this.apply(removeEdgeFn(this.graph, id)); }
  updateEdge(id: string, patch: Partial<Omit<EdgeSpec, 'id' | 'from' | 'to'>>) { this.apply(updateEdgeFn(this.graph, id, patch)); }

  setViewport(v: Graph['viewport']) { this.apply({ ...this.graph, viewport: v }); }

  undo() { const p = this.history.undo(); if (p) this.graph = p; }
  redo() { const n = this.history.redo(); if (n) this.graph = n; }
  canUndo() { return this.history.canUndo(); }
  canRedo() { return this.history.canRedo(); }
}

export const graphStore = new GraphStore();

import { create } from 'zustand';
import {
  addNode as addNodeFn,
  connect as connectFn,
  createGraph,
  moveNode as moveNodeFn,
  removeEdge as removeEdgeFn,
  removeNode as removeNodeFn,
  updateEdge as updateEdgeFn,
  updateNode as updateNodeFn,
} from '$domain/graph';
import {
  createGroup as createGroupFn,
  moveGroup as moveGroupFn,
  removeGroup as removeGroupFn,
  renameGroup as renameGroupFn,
  toggleGroup as toggleGroupFn,
} from '$domain/group';
import { createHistory, type History } from '$domain/history';
import type { EdgeSpec, Graph, NodeKind, NodeSpec, Port, Protocol } from '$domain/types';

interface AddNodeInput {
  kind: NodeKind;
  pos: { x: number; y: number };
  label?: string;
}
interface ConnectInput {
  from: string;
  to: string;
  fromPort?: Port;
  toPort?: Port;
  protocol?: Protocol;
  rps?: number;
  latencyMs?: number;
}

interface GraphState {
  graph: Graph;
  _history: History<Graph>;
  load: (g: Graph) => void;
  addNode: (input: AddNodeInput) => string;
  removeNode: (id: string) => void;
  moveNode: (id: string, pos: { x: number; y: number }) => void;
  updateNode: (id: string, patch: Partial<Omit<NodeSpec, 'id' | 'kind'>>) => void;
  connect: (input: ConnectInput) => string;
  removeEdge: (id: string) => void;
  updateEdge: (id: string, patch: Partial<Omit<EdgeSpec, 'id' | 'from' | 'to'>>) => void;
  setViewport: (v: Graph['viewport']) => void;
  createGroup: (memberIds: string[], label?: string) => string;
  removeGroup: (id: string) => void;
  toggleGroup: (id: string) => void;
  renameGroup: (id: string, label: string) => void;
  moveGroup: (id: string, pos: { x: number; y: number }) => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
}

const initial = createGraph({ name: 'Untitled' });
const history = createHistory<Graph>({ capacity: 50 });
history.push(initial);

export const useGraphStore = create<GraphState>((set, get) => {
  const apply = (next: Graph) => {
    history.push(next);
    set({ graph: next });
  };
  return {
    graph: initial,
    _history: history,
    load(g) {
      // Backfill fields added after older saves were persisted.
      const normalized: Graph = { ...g, groups: g.groups ?? {} };
      history.clear();
      history.push(normalized);
      set({ graph: normalized });
    },
    addNode(input) {
      const { graph, id } = addNodeFn(get().graph, input);
      apply(graph);
      return id;
    },
    removeNode(id) {
      apply(removeNodeFn(get().graph, id));
    },
    moveNode(id, pos) {
      apply(moveNodeFn(get().graph, id, pos));
    },
    updateNode(id, patch) {
      apply(updateNodeFn(get().graph, id, patch));
    },
    connect(input) {
      const { graph, id } = connectFn(get().graph, input);
      apply(graph);
      return id;
    },
    removeEdge(id) {
      apply(removeEdgeFn(get().graph, id));
    },
    updateEdge(id, patch) {
      apply(updateEdgeFn(get().graph, id, patch));
    },
    setViewport(viewport) {
      set({ graph: { ...get().graph, viewport } });
    },
    createGroup(memberIds, label) {
      const { graph, id } = createGroupFn(get().graph, { memberIds, ...(label !== undefined && { label }) });
      apply(graph);
      return id;
    },
    removeGroup(id) {
      apply(removeGroupFn(get().graph, id));
    },
    toggleGroup(id) {
      apply(toggleGroupFn(get().graph, id));
    },
    renameGroup(id, label) {
      apply(renameGroupFn(get().graph, id, label));
    },
    moveGroup(id, pos) {
      apply(moveGroupFn(get().graph, id, pos));
    },
    undo() {
      const p = history.undo();
      if (p) set({ graph: p });
    },
    redo() {
      const n = history.redo();
      if (n) set({ graph: n });
    },
    canUndo() {
      return history.canUndo();
    },
    canRedo() {
      return history.canRedo();
    },
  };
});

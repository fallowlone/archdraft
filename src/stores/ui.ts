import { create } from 'zustand';

export type Screen = 'studio' | 'canvas' | 'simulate' | 'report' | 'detail';
export type Tool = 'select' | 'pan' | 'connect';

interface UiState {
  screen: Screen;
  tool: Tool;
  selectedNodeId: string | null;
  selectedNodeIds: string[];
  selectedEdgeId: string | null;
  selectedGroupId: string | null;
  detailNodeId: string | null;
  hoveredNodeId: string | null;
  camera: { x: number; y: number; zoom: number };
  showHeat: boolean;
  show3DBars: boolean;
  connectFromId: string | null;

  goto: (s: Screen) => void;
  setTool: (t: Tool) => void;
  selectNode: (id: string | null) => void;
  selectEdge: (id: string | null) => void;
  selectGroup: (id: string | null) => void;
  toggleNodeInSelection: (id: string) => void;
  setSelectedNodeIds: (ids: string[]) => void;
  clearSelection: () => void;
  setHovered: (id: string | null) => void;
  setCamera: (c: Partial<{ x: number; y: number; zoom: number }>) => void;
  setZoom: (z: number) => void;
  setPan: (p: { x: number; y: number }) => void;
  toggleHeat: () => void;
  toggle3DBars: () => void;
  setConnectFrom: (id: string | null) => void;
  clearConnectFrom: () => void;
  openDetail: (nodeId: string) => void;
  closeDetail: () => void;
}

export const useUiStore = create<UiState>((set, get) => ({
  screen: 'studio',
  tool: 'select',
  selectedNodeId: null,
  selectedNodeIds: [],
  selectedEdgeId: null,
  selectedGroupId: null,
  detailNodeId: null,
  hoveredNodeId: null,
  camera: { x: 0, y: 0, zoom: 0.85 },
  showHeat: false,
  show3DBars: true,
  connectFromId: null,

  goto(s) {
    set({ screen: s });
  },
  setTool(t) {
    set({ tool: t });
  },
  selectNode(id) {
    set({
      selectedNodeId: id,
      selectedNodeIds: id ? [id] : [],
      selectedEdgeId: null,
      selectedGroupId: null,
    });
  },
  selectEdge(id) {
    set({
      selectedEdgeId: id,
      selectedNodeId: null,
      selectedNodeIds: [],
      selectedGroupId: null,
    });
  },
  selectGroup(id) {
    set({
      selectedGroupId: id,
      selectedNodeId: null,
      selectedNodeIds: [],
      selectedEdgeId: null,
    });
  },
  toggleNodeInSelection(id) {
    const cur = get().selectedNodeIds;
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    set({
      selectedNodeIds: next,
      selectedNodeId: next[next.length - 1] ?? null,
      selectedEdgeId: null,
      selectedGroupId: null,
    });
  },
  setSelectedNodeIds(ids) {
    set({
      selectedNodeIds: ids,
      selectedNodeId: null,
      selectedEdgeId: null,
      selectedGroupId: null,
    });
  },
  clearSelection() {
    set({
      selectedNodeId: null,
      selectedNodeIds: [],
      selectedEdgeId: null,
      selectedGroupId: null,
    });
  },
  setHovered(id) {
    set({ hoveredNodeId: id });
  },
  setCamera(patch) {
    const cur = get().camera;
    const next = { ...cur, ...patch };
    next.zoom = Math.max(0.25, Math.min(3, next.zoom));
    set({ camera: next });
  },
  setZoom(z) {
    get().setCamera({ zoom: z });
  },
  setPan(p) {
    get().setCamera({ x: p.x, y: p.y });
  },
  toggleHeat() {
    set({ showHeat: !get().showHeat });
  },
  toggle3DBars() {
    set({ show3DBars: !get().show3DBars });
  },
  setConnectFrom(id) {
    set({ connectFromId: id });
  },
  clearConnectFrom() {
    set({ connectFromId: null });
  },
  openDetail(nodeId) {
    set({ detailNodeId: nodeId, screen: 'detail' });
  },
  closeDetail() {
    set({ detailNodeId: null, screen: 'canvas' });
  },
}));

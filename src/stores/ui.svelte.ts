export type Screen = 'studio' | 'canvas' | 'simulate' | 'report';
export type Tool = 'select' | 'pan' | 'connect';

class UiStore {
  screen = $state<Screen>('studio');
  tool = $state<Tool>('select');
  selectedNodeId = $state<string | null>(null);
  selectedEdgeId = $state<string | null>(null);
  hoveredNodeId = $state<string | null>(null);
  zoom = $state(1);
  pan = $state({ x: 0, y: 0 });

  goto(s: Screen) { this.screen = s; }
  selectNode(id: string | null) { this.selectedNodeId = id; this.selectedEdgeId = null; }
  selectEdge(id: string | null) { this.selectedEdgeId = id; this.selectedNodeId = null; }
  clearSelection() { this.selectedNodeId = null; this.selectedEdgeId = null; }

  setZoom(z: number) { this.zoom = Math.max(0.25, Math.min(3, z)); }
  setPan(p: { x: number; y: number }) { this.pan = p; }
}

export const uiStore = new UiStore();

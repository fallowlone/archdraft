import { beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from './ui';

describe('useUiStore.setSelectedNodeIds', () => {
  beforeEach(() => {
    useUiStore.getState().clearSelection();
  });

  it('replaces selectedNodeIds with given ids', () => {
    useUiStore.getState().setSelectedNodeIds(['a', 'b', 'c']);
    expect(useUiStore.getState().selectedNodeIds).toEqual(['a', 'b', 'c']);
  });

  it('clears selectedNodeId, selectedEdgeId, selectedGroupId when called', () => {
    useUiStore.setState({ selectedNodeId: 'x', selectedEdgeId: 'e1', selectedGroupId: 'g1' });
    useUiStore.getState().setSelectedNodeIds(['a', 'b']);
    const s = useUiStore.getState();
    expect(s.selectedNodeId).toBeNull();
    expect(s.selectedEdgeId).toBeNull();
    expect(s.selectedGroupId).toBeNull();
  });

  it('clears everything when given empty array', () => {
    useUiStore.setState({ selectedNodeId: 'x', selectedNodeIds: ['x', 'y'] });
    useUiStore.getState().setSelectedNodeIds([]);
    const s = useUiStore.getState();
    expect(s.selectedNodeIds).toEqual([]);
    expect(s.selectedNodeId).toBeNull();
  });
});

describe('useUiStore connect flow', () => {
  beforeEach(() => {
    useUiStore.setState({
      screen: 'studio',
      tool: 'select',
      selectedNodeId: null,
      selectedEdgeId: null,
      hoveredNodeId: null,
      camera: { x: 0, y: 0, zoom: 0.85 },
      showHeat: false,
      show3DBars: true,
      connectFromId: null,
    });
  });

  it('setConnectFrom sets id and clearConnectFrom nulls it', () => {
    expect(useUiStore.getState().connectFromId).toBe(null);
    useUiStore.getState().setConnectFrom('n9');
    expect(useUiStore.getState().connectFromId).toBe('n9');
    useUiStore.getState().clearConnectFrom();
    expect(useUiStore.getState().connectFromId).toBe(null);
  });

  it('selectNode clears edge selection', () => {
    useUiStore.getState().selectEdge('e1');
    useUiStore.getState().selectNode('n1');
    expect(useUiStore.getState().selectedEdgeId).toBe(null);
    expect(useUiStore.getState().selectedNodeId).toBe('n1');
  });

  it('selectEdge clears node selection', () => {
    useUiStore.getState().selectNode('n1');
    useUiStore.getState().selectEdge('e1');
    expect(useUiStore.getState().selectedNodeId).toBe(null);
    expect(useUiStore.getState().selectedEdgeId).toBe('e1');
  });
});

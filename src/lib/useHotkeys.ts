import { useEffect } from 'react';
import { useGraphStore } from '$stores/graph';
import { useSimStore } from '$stores/sim';
import { useUiStore } from '$stores/ui';
import { useToastStore } from '$lib/toasts';

export function useHotkeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && t.matches('input, textarea, select')) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key === 'z' && !e.shiftKey) {
        useGraphStore.getState().undo();
        e.preventDefault();
        return;
      }
      if (mod && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        useGraphStore.getState().redo();
        e.preventDefault();
        return;
      }
      if (e.code === 'Space') {
        useSimStore.getState().toggle();
        e.preventDefault();
        return;
      }
      if (e.key === 'Escape') {
        const ui = useUiStore.getState();
        if (ui.connectFromId) ui.clearConnectFrom();
        else ui.clearSelection();
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const ui = useUiStore.getState();
        if (ui.selectedGroupId) {
          useGraphStore.getState().removeGroup(ui.selectedGroupId);
          ui.clearSelection();
        } else if (ui.selectedNodeIds.length > 1) {
          const ids = [...ui.selectedNodeIds];
          for (const id of ids) useGraphStore.getState().removeNode(id);
          ui.clearSelection();
        } else if (ui.selectedNodeId) {
          useGraphStore.getState().removeNode(ui.selectedNodeId);
          ui.clearSelection();
        } else if (ui.selectedEdgeId) {
          useGraphStore.getState().removeEdge(ui.selectedEdgeId);
          ui.clearSelection();
        }
        return;
      }
      if ((e.key === 'g' || e.key === 'G') && !mod) {
        const ui = useUiStore.getState();
        if (ui.selectedNodeIds.length >= 2) {
          try {
            useGraphStore.getState().createGroup(ui.selectedNodeIds);
            useToastStore.getState().push('Grouped', 'ok');
          } catch (err) {
            useToastStore.getState().push((err as Error).message || 'Failed', 'err');
          }
        }
        return;
      }
      if ((e.key === 'u' || e.key === 'U') && !mod) {
        const ui = useUiStore.getState();
        if (ui.selectedGroupId) {
          useGraphStore.getState().removeGroup(ui.selectedGroupId);
          useToastStore.getState().push('Ungrouped', 'ok');
        }
        return;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

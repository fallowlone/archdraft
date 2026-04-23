import { memo, useMemo } from 'react';
import { useGraphStore } from '$stores/graph';
import { useUiStore } from '$stores/ui';
import { useToastStore } from '$lib/toasts';
import { project } from './iso2d';

export const SelectionActionBar = memo(function SelectionActionBar() {
  const selectedNodeIds = useUiStore((s) => s.selectedNodeIds);
  const nodesMap = useGraphStore((s) => s.graph.nodes);
  const camera = useUiStore((s) => s.camera);
  const clearSelection = useUiStore((s) => s.clearSelection);
  const createGroup = useGraphStore((s) => s.createGroup);
  const removeNode = useGraphStore((s) => s.removeNode);
  const pushToast = useToastStore((s) => s.push);

  const anchor = useMemo(() => {
    if (selectedNodeIds.length < 2) return null;
    let minSx = Infinity;
    let minSy = Infinity;
    let maxSx = -Infinity;
    for (const id of selectedNodeIds) {
      const n = nodesMap[id];
      if (!n) continue;
      const p = project(n.pos.x, n.pos.y);
      minSx = Math.min(minSx, p.sx);
      maxSx = Math.max(maxSx, p.sx);
      minSy = Math.min(minSy, p.sy);
    }
    if (!isFinite(minSx)) return null;
    // Scene origin is at 50% / 50% of .canvas-wrap, transformed by camera.
    // Client position = wrap_center + (scene_point * zoom) + camera_offset.
    // Component itself lives inside .canvas-wrap, not .scene, so we convert to pixel offset.
    const wrap = document.querySelector('.canvas-wrap') as HTMLElement | null;
    if (!wrap) return null;
    const rect = wrap.getBoundingClientRect();
    const midSx = (minSx + maxSx) / 2;
    const topSy = minSy - 60; // lift above node top
    const leftPx = rect.width / 2 + midSx * camera.zoom + camera.x;
    const topPx = rect.height / 2 + topSy * camera.zoom + camera.y - 44;
    return { leftPx, topPx };
  }, [selectedNodeIds, nodesMap, camera.x, camera.y, camera.zoom]);

  if (!anchor || selectedNodeIds.length < 2) return null;

  const finishSelectionAction = () => {
    clearSelection();
    if (useUiStore.getState().connectFromId) {
      useUiStore.getState().clearConnectFrom();
    }
  };

  const doGroup = () => {
    try {
      createGroup(selectedNodeIds);
      pushToast('Grouped', 'ok');
      finishSelectionAction();
    } catch (err) {
      pushToast((err as Error).message || 'Failed', 'err');
    }
  };

  const doDelete = () => {
    const n = selectedNodeIds.length;
    for (const id of selectedNodeIds) removeNode(id);
    finishSelectionAction();
    pushToast(`Removed ${n} nodes`, 'ok');
  };

  return (
    <div
      className="selection-action-bar"
      style={{ left: anchor.leftPx, top: anchor.topPx }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <button onClick={doGroup} title="Group selected (G)">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 3h5v5H3zM8 8h5v5H8z" />
          </g>
        </svg>
        <span>Group</span>
      </button>
      <div className="sep" />
      <button onClick={doDelete} title="Delete selected">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 5h10M6 5V3h4v2M5 5l1 8h4l1-8" />
          </g>
        </svg>
        <span>Delete</span>
      </button>
    </div>
  );
});

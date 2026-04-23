<script lang="ts">
  import { graphStore } from '$stores/graph.svelte';
  import { simStore } from '$stores/sim.svelte';
  import { uiStore } from '$stores/ui.svelte';
  import EdgeLayer from '$render/EdgeLayer.svelte';
  import NodeLayer from '$render/NodeLayer.svelte';
  import ParticleLayer from '$render/ParticleLayer.svelte';
  import FloorGrid from '$render/FloorGrid.svelte';
  import ConnectOverlay from './ConnectOverlay.svelte';
  import Palette from './Palette.svelte';
  import Inspector from './Inspector.svelte';
  import Toolbar from './Toolbar.svelte';
  import { screenToWorld, worldToScreen } from '$render/iso';
  import type { NodeKind, Port } from '$domain/types';

  let sceneEl: HTMLDivElement;

  type Dragging =
    | { kind: 'node'; id: string; startX: number; startY: number; origX: number; origY: number }
    | { kind: 'pan'; startX: number; startY: number; origPan: { x: number; y: number } }
    | { kind: 'connect'; fromId: string; fromPort: Port; anchorSx: number; anchorSy: number; cursorSx: number; cursorSy: number }
    | null;

  let dragging = $state<Dragging>(null);

  function sceneClientToWorld(cx: number, cy: number) {
    const r = sceneEl.getBoundingClientRect();
    const sx = (cx - r.left - r.width / 2 - uiStore.pan.x) / uiStore.zoom;
    const sy = (cy - r.top - r.height / 2 - uiStore.pan.y) / uiStore.zoom;
    return screenToWorld({ sx, sy });
  }

  function onSceneDrop(e: DragEvent) {
    e.preventDefault();
    const kind = e.dataTransfer?.getData('application/x-archdraft-kind') as NodeKind | undefined;
    if (!kind) return;
    const w = sceneClientToWorld(e.clientX, e.clientY);
    const id = graphStore.addNode({ kind, pos: { x: w.x, y: w.y } });
    uiStore.selectNode(id);
  }

  function onScenePointerDown(e: PointerEvent) {
    if (e.target !== e.currentTarget && !(e.target as HTMLElement).classList.contains('bg')) return;
    uiStore.clearSelection();
    dragging = { kind: 'pan', startX: e.clientX, startY: e.clientY, origPan: { ...uiStore.pan } };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function onNodePointerDown(id: string, e: PointerEvent) {
    uiStore.selectNode(id);
    const n = graphStore.graph.nodes[id];
    if (!n) return;
    dragging = { kind: 'node', id, startX: e.clientX, startY: e.clientY, origX: n.pos.x, origY: n.pos.y };
    sceneEl.setPointerCapture(e.pointerId);
  }

  function onPortStart(id: string, port: Port, e: PointerEvent) {
    const n = graphStore.graph.nodes[id];
    if (!n) return;
    const s = worldToScreen(n.pos);
    dragging = { kind: 'connect', fromId: id, fromPort: port, anchorSx: s.sx, anchorSy: s.sy, cursorSx: s.sx, cursorSy: s.sy };
    sceneEl.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: PointerEvent) {
    if (!dragging) return;
    const r = sceneEl.getBoundingClientRect();
    if (dragging.kind === 'node') {
      const w0 = sceneClientToWorld(dragging.startX, dragging.startY);
      const w = sceneClientToWorld(e.clientX, e.clientY);
      graphStore.moveNode(dragging.id, { x: dragging.origX + (w.x - w0.x), y: dragging.origY + (w.y - w0.y) });
    } else if (dragging.kind === 'pan') {
      uiStore.setPan({ x: dragging.origPan.x + (e.clientX - dragging.startX), y: dragging.origPan.y + (e.clientY - dragging.startY) });
    } else if (dragging.kind === 'connect') {
      dragging = { ...dragging, cursorSx: (e.clientX - r.left - r.width / 2 - uiStore.pan.x) / uiStore.zoom, cursorSy: (e.clientY - r.top - r.height / 2 - uiStore.pan.y) / uiStore.zoom };
    }
  }

  function onPointerUp(e: PointerEvent) {
    if (!dragging) return;
    if (dragging.kind === 'connect') {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const nodeEl = el?.closest('[data-node-id]') as HTMLElement | null;
      const target = nodeEl?.dataset.nodeId;
      if (target && target !== dragging.fromId) {
        try {
          graphStore.connect({ from: dragging.fromId, to: target, fromPort: dragging.fromPort });
        } catch (err) { /* ignore */ }
      }
    }
    dragging = null;
  }

  function onWheel(e: WheelEvent) {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    uiStore.setZoom(uiStore.zoom * factor);
  }
</script>

<div class="editor">
  <aside class="left"><Palette /></aside>

  <section class="canvas-col">
    <Toolbar />
    <div
      class="scene-wrap"
      bind:this={sceneEl}
      ondragover={(e) => e.preventDefault()}
      ondrop={onSceneDrop}
      onpointerdown={onScenePointerDown}
      onpointermove={onPointerMove}
      onpointerup={onPointerUp}
      onpointercancel={onPointerUp}
      onwheel={onWheel}
    >
      <div class="scene" style={`transform: translate(${uiStore.pan.x}px, ${uiStore.pan.y}px) scale(${uiStore.zoom})`}>
        <div class="bg"></div>
        <FloorGrid />
        <EdgeLayer graph={graphStore.graph} metrics={simStore.metrics} selectedId={uiStore.selectedEdgeId} onEdgeClick={(id) => uiStore.selectEdge(id)} />
        <NodeLayer graph={graphStore.graph} metrics={simStore.metrics} selectedId={uiStore.selectedNodeId} hoveredId={uiStore.hoveredNodeId} onNodePointerDown={onNodePointerDown} onNodeHover={(id) => (uiStore.hoveredNodeId = id)} onPortStart={onPortStart} />
        <ParticleLayer graph={graphStore.graph} metrics={simStore.metrics} multiplier={simStore.multiplier} running={simStore.running} />
        {#if dragging?.kind === 'connect'}
          <ConnectOverlay from={{ sx: dragging.anchorSx, sy: dragging.anchorSy }} to={{ sx: dragging.cursorSx, sy: dragging.cursorSy }} />
        {/if}
      </div>
    </div>
  </section>

  <aside class="right"><Inspector /></aside>
</div>

<style>
  .editor {
    display: grid; grid-template-columns: 240px 1fr 280px;
    gap: 12px; height: 100%; padding: 12px;
  }
  .canvas-col { display: grid; grid-template-rows: auto 1fr; gap: 12px; min-height: 0; }
  .scene-wrap {
    position: relative; width: 100%; height: 100%;
    overflow: hidden; border-radius: var(--radius-lg);
    background: var(--bg-1); border: 1px solid var(--border);
    cursor: grab; touch-action: none;
  }
  .scene { position: absolute; inset: 0; transform-origin: center; }
  .bg { position: absolute; inset: 0; }
</style>

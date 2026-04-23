<script lang="ts">
  import { worldToScreen } from './iso';
  import NodeShape from './NodeShape.svelte';
  import PortHandles from './PortHandles.svelte';
  import type { Graph, NodeMetrics, Port } from '$domain/types';

  type Props = {
    graph: Graph;
    metrics?: Record<string, NodeMetrics>;
    selectedId?: string | null;
    hoveredId?: string | null;
    onNodePointerDown?: (id: string, e: PointerEvent) => void;
    onNodeHover?: (id: string | null) => void;
    onPortStart?: (id: string, port: Port, e: PointerEvent) => void;
  };
  let { graph, metrics = {}, selectedId, hoveredId, onNodePointerDown, onNodeHover, onPortStart }: Props = $props();
</script>

<div class="layer nodes">
  {#each Object.values(graph.nodes) as n (n.id)}
    {@const pos = worldToScreen(n.pos)}
    <div
      class="node-wrap"
      data-node-id={n.id}
      style={`transform: translate3d(${pos.sx}px, ${pos.sy}px, 0)`}
      onpointerdown={(e) => onNodePointerDown?.(n.id, e)}
      onpointerenter={() => onNodeHover?.(n.id)}
      onpointerleave={() => onNodeHover?.(null)}
      role="button" tabindex="0" aria-label={n.label}
    >
      <NodeShape kind={n.kind} label={n.label} status={metrics[n.id]?.status ?? 'ok'} selected={selectedId === n.id} hovered={hoveredId === n.id} />
      {#if hoveredId === n.id || selectedId === n.id}
        <PortHandles onstart={(p, e) => onPortStart?.(n.id, p, e)} />
      {/if}
    </div>
  {/each}
</div>

<style>
  .layer { position: absolute; inset: 0; pointer-events: none; }
  .node-wrap {
    position: absolute; left: 50%; top: 50%;
    width: 110px; height: 110px;
    margin-left: -55px; margin-top: -55px;
    pointer-events: auto;
    cursor: grab;
  }
  .node-wrap:active { cursor: grabbing; }
</style>

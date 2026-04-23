<script lang="ts">
  import { edgeBezierD, edgeEndpoints } from './edgePath';
  import type { EdgeSpec, Graph, NodeMetrics } from '$domain/types';

  type Props = {
    graph: Graph;
    metrics?: Record<string, NodeMetrics>;
    selectedId?: string | null;
    onEdgeClick?: (id: string) => void;
  };
  let { graph, metrics = {}, selectedId, onEdgeClick }: Props = $props();
  let viewBoxSize = 4000;

  function statusClass(e: EdgeSpec): string {
    const ms = metrics[e.to];
    if (!ms) return 't-ok';
    return `t-${ms.status}`;
  }
</script>

<svg class="layer edges" viewBox={`${-viewBoxSize / 2} ${-viewBoxSize / 2} ${viewBoxSize} ${viewBoxSize}`} preserveAspectRatio="xMidYMid meet">
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill="currentColor" />
    </marker>
  </defs>
  {#each Object.values(graph.edges) as e (e.id)}
    {@const ends = edgeEndpoints(graph, e)}
    {#if ends}
      <g class={`edge ${statusClass(e)}`} class:selected={selectedId === e.id}>
        <path
          d={edgeBezierD(ends.a, ends.b)}
          class="edge-path"
          marker-end="url(#arrow)"
          onclick={() => onEdgeClick?.(e.id)}
        />
      </g>
    {/if}
  {/each}
</svg>

<style>
  .layer { position: absolute; left: 50%; top: 50%; width: 4000px; height: 4000px; transform: translate(-50%, -50%); pointer-events: none; }
  .edge { pointer-events: auto; }
  .edge-path {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-dasharray: 4 6;
    animation: flow 1s linear infinite;
    cursor: pointer;
    transition: stroke-width 160ms var(--ease);
  }
  .edge:hover .edge-path { stroke-width: 3; }
  .edge.selected .edge-path { stroke-width: 3.5; stroke-dasharray: 0; }
  @keyframes flow { to { stroke-dashoffset: -10; } }
  .t-ok   { color: var(--primary); }
  .t-warn { color: var(--warn); }
  .t-over { color: var(--over); }
  .t-fail { color: var(--fail); }
</style>

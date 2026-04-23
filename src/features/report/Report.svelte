<script lang="ts">
  import { graphStore } from '$stores/graph.svelte';
  import { simStore } from '$stores/sim.svelte';
  import { uiStore } from '$stores/ui.svelte';
  import { validateStatic, validateRuntime } from '$domain/validate';
  import EdgeLayer from '$render/EdgeLayer.svelte';
  import NodeLayer from '$render/NodeLayer.svelte';
  import FloorGrid from '$render/FloorGrid.svelte';
  import Panel from '$ui/Panel.svelte';
  import Badge from '$ui/Badge.svelte';
  import Button from '$ui/Button.svelte';
  import { downloadGraph } from '$persist/export-import';

  let issues = $derived([
    ...validateStatic(graphStore.graph),
    ...validateRuntime(graphStore.graph, simStore.metrics),
  ]);

  function sevTone(s: 'info' | 'warn' | 'error') {
    return s === 'error' ? 'fail' : s === 'warn' ? 'warn' : 'ok';
  }
</script>

<div class="wrap">
  <header class="bar panel">
    <Button variant="ghost" onclick={() => uiStore.goto('canvas')}>◀ Canvas</Button>
    <strong>Report · {graphStore.graph.name}</strong>
    <Button variant="ghost" onclick={() => downloadGraph(graphStore.graph)}>Export JSON</Button>
  </header>

  <section class="scene-wrap">
    <div class="scene" style={`transform: translate(${uiStore.pan.x}px, ${uiStore.pan.y}px) scale(${uiStore.zoom})`}>
      <FloorGrid />
      <EdgeLayer graph={graphStore.graph} metrics={simStore.metrics} />
      <NodeLayer graph={graphStore.graph} metrics={simStore.metrics} selectedId={uiStore.selectedNodeId} />
    </div>
  </section>

  <aside class="issues panel">
    <Panel title={`Issues (${issues.length})`}>
      {#if issues.length === 0}
        <p class="ok">No issues detected.</p>
      {:else}
        <ul>
          {#each issues as i (i.id)}
            <li onclick={() => i.nodeId && uiStore.selectNode(i.nodeId)} role="button" tabindex="0">
              <Badge tone={sevTone(i.severity)}>{i.severity}</Badge>
              <span class="kind">{i.kind}</span>
              <span>{i.message}</span>
            </li>
          {/each}
        </ul>
      {/if}
    </Panel>
  </aside>
</div>

<style>
  .wrap { display: grid; grid-template-columns: 1fr 340px; grid-template-rows: auto 1fr; gap: 12px; height: 100%; padding: 12px; }
  .bar { grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center; padding: 8px 14px; }
  .scene-wrap { position: relative; overflow: hidden; border-radius: var(--radius-lg); background: var(--bg-1); border: 1px solid var(--border); }
  .scene { position: absolute; inset: 0; transform-origin: center; }
  .issues { padding: 12px; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  li { display: grid; grid-template-columns: auto auto 1fr; gap: 8px; align-items: center; padding: 8px; border-radius: var(--radius-md); background: var(--bg-1); border: 1px solid var(--border); cursor: pointer; font-size: 12px; }
  li:hover { border-color: var(--primary); }
  .kind { font-family: var(--font-ui); color: var(--text-2); }
  .ok { color: var(--primary); }
</style>

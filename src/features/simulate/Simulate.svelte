<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { graphStore } from '$stores/graph.svelte';
  import { simStore } from '$stores/sim.svelte';
  import { uiStore } from '$stores/ui.svelte';
  import EdgeLayer from '$render/EdgeLayer.svelte';
  import NodeLayer from '$render/NodeLayer.svelte';
  import ParticleLayer from '$render/ParticleLayer.svelte';
  import FloorGrid from '$render/FloorGrid.svelte';
  import Panel from '$ui/Panel.svelte';
  import Slider from '$ui/Slider.svelte';
  import Button from '$ui/Button.svelte';

  onMount(() => {
    simStore.start();
    simStore.computeOnce();
  });
  onDestroy(() => simStore.stop());
</script>

<div class="wrap">
  <header class="bar panel">
    <Button variant="ghost" onclick={() => uiStore.goto('canvas')}>◀ Canvas</Button>
    <strong>Simulate · {graphStore.graph.name}</strong>
    <Button variant="ghost" onclick={() => simStore.toggle()}>{simStore.running ? 'Pause' : 'Play'}</Button>
  </header>

  <section class="scene-wrap">
    <div class="scene" style={`transform: translate(${uiStore.pan.x}px, ${uiStore.pan.y}px) scale(${uiStore.zoom})`}>
      <FloorGrid />
      <EdgeLayer graph={graphStore.graph} metrics={simStore.metrics} />
      <NodeLayer graph={graphStore.graph} metrics={simStore.metrics} />
      <ParticleLayer graph={graphStore.graph} metrics={simStore.metrics} multiplier={simStore.multiplier} running={simStore.running} />
    </div>
  </section>

  <aside class="controls panel">
    <Panel title="Traffic">
      <Slider label="Global multiplier" value={simStore.multiplier} min={0} max={10} step={0.1} onchange={(v) => simStore.setMultiplier(v)} />
      <Slider label="Speed" value={simStore.speed} min={0.25} max={4} step={0.25} onchange={(v) => simStore.setSpeed(v)} />
    </Panel>
    <Panel title="Overview">
      <ul class="stats">
        {#each Object.values(graphStore.graph.nodes) as n (n.id)}
          {@const m = simStore.metrics[n.id]}
          <li class={`row s-${m?.status ?? 'ok'}`}>
            <span>{n.label}</span>
            <span>{m ? `${Math.round(m.loadPct * 100)}%` : '—'}</span>
          </li>
        {/each}
      </ul>
    </Panel>
  </aside>
</div>

<style>
  .wrap { display: grid; grid-template-columns: 1fr 280px; grid-template-rows: auto 1fr; gap: 12px; height: 100%; padding: 12px; }
  .bar { grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center; padding: 8px 14px; }
  .scene-wrap { position: relative; overflow: hidden; border-radius: var(--radius-lg); background: var(--bg-1); border: 1px solid var(--border); }
  .scene { position: absolute; inset: 0; transform-origin: center; }
  .controls { display: flex; flex-direction: column; gap: 12px; padding: 12px; }
  .stats { list-style: none; margin: 0; padding: 0; font-family: var(--font-ui); font-size: 12px; max-height: 360px; overflow: auto; }
  .row { display: flex; justify-content: space-between; padding: 4px 6px; border-radius: 4px; }
  .row.s-warn { background: rgba(245, 158, 11, 0.08); color: var(--warn); }
  .row.s-over { background: rgba(251, 113, 133, 0.08); color: var(--over); }
  .row.s-fail { background: rgba(244, 63, 94, 0.1); color: var(--fail); }
</style>

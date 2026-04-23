<script lang="ts">
  import { graphStore } from '$stores/graph.svelte';
  import { simStore } from '$stores/sim.svelte';
  import { uiStore } from '$stores/ui.svelte';
  import { downloadGraph, importGraph } from '$persist/export-import';
  import IconButton from '$ui/IconButton.svelte';
  import Button from '$ui/Button.svelte';

  let fileInput: HTMLInputElement;

  async function onImportPick(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    const g = await importGraph(f);
    graphStore.load(g);
  }
</script>

<header class="toolbar panel">
  <div class="group">
    <Button variant="ghost" onclick={() => uiStore.goto('studio')}>◀ Studio</Button>
    <strong class="name">{graphStore.graph.name}</strong>
  </div>

  <div class="group">
    <IconButton title="Undo" onclick={() => graphStore.undo()}>⤺</IconButton>
    <IconButton title="Redo" onclick={() => graphStore.redo()}>⤻</IconButton>
  </div>

  <div class="group">
    <IconButton title="Simulate" onclick={() => uiStore.goto('simulate')}>▶</IconButton>
    <IconButton title="Report" onclick={() => uiStore.goto('report')}>⚑</IconButton>
  </div>

  <div class="group">
    <IconButton title="Zoom out" onclick={() => uiStore.setZoom(uiStore.zoom * 0.9)}>−</IconButton>
    <span class="zoom">{Math.round(uiStore.zoom * 100)}%</span>
    <IconButton title="Zoom in" onclick={() => uiStore.setZoom(uiStore.zoom * 1.1)}>+</IconButton>
  </div>

  <div class="group">
    <Button variant="ghost" onclick={() => downloadGraph(graphStore.graph)}>Export</Button>
    <Button variant="ghost" onclick={() => fileInput.click()}>Import</Button>
    <input type="file" accept="application/json" bind:this={fileInput} oninput={onImportPick} hidden />
  </div>
</header>

<style>
  .toolbar { display: flex; align-items: center; gap: 16px; padding: 8px 14px; border-radius: 0 0 var(--radius-lg) var(--radius-lg); }
  .group { display: flex; align-items: center; gap: 6px; }
  .name { font-family: var(--font-display); font-weight: 500; }
  .zoom { font-family: var(--font-ui); font-size: 12px; color: var(--text-2); min-width: 3em; text-align: center; }
</style>

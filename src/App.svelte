<script lang="ts">
  import { onMount } from 'svelte';
  import { uiStore } from '$stores/ui.svelte';
  import { graphStore } from '$stores/graph.svelte';
  import { tweaksStore } from '$stores/tweaks.svelte';
  import { createIndexedDbRepo } from '$persist/indexeddb';
  import type { Repo } from '$persist/repo';
  import Studio from '$features/studio/Studio.svelte';
  import Canvas from '$features/canvas/Canvas.svelte';
  import Simulate from '$features/simulate/Simulate.svelte';
  import Report from '$features/report/Report.svelte';

  let repo = $state<Repo | null>(null);
  let saveTimer: number | null = null;

  onMount(() => {
    let cleanup: (() => void) | null = null;
    (async () => {
      repo = await createIndexedDbRepo();
      tweaksStore.apply();
      window.addEventListener('beforeunload', flush);
      cleanup = () => window.removeEventListener('beforeunload', flush);
    })();
    return () => cleanup?.();
  });

  $effect(() => {
    const g = graphStore.graph;
    if (!repo || uiStore.screen === 'studio') return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      repo?.save(g).catch((err) => console.error('save failed', err));
    }, 500);
  });

  $effect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { graphStore.undo(); e.preventDefault(); }
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { graphStore.redo(); e.preventDefault(); }
      else if (e.key === 'Escape') uiStore.clearSelection();
      else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (uiStore.selectedNodeId) { graphStore.removeNode(uiStore.selectedNodeId); uiStore.clearSelection(); }
        else if (uiStore.selectedEdgeId) { graphStore.removeEdge(uiStore.selectedEdgeId); uiStore.clearSelection(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function flush() {
    if (repo && uiStore.screen !== 'studio') void repo.save(graphStore.graph);
  }
</script>

<main class="app">
  {#if uiStore.screen === 'studio'}
    <Studio />
  {:else if uiStore.screen === 'canvas'}
    <Canvas />
  {:else if uiStore.screen === 'simulate'}
    <Simulate />
  {:else if uiStore.screen === 'report'}
    <Report />
  {/if}
</main>

<style>
  .app { height: 100vh; display: flex; flex-direction: column; }
</style>

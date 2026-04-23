<script lang="ts">
  import { catalog, categoriesOrder } from '$domain/catalog';
  import type { NodeCategory, NodeKind } from '$domain/types';
  import NodeIcon from '$render/NodeIcon.svelte';
  import Panel from '$ui/Panel.svelte';
  import Tabs from '$ui/Tabs.svelte';

  let active = $state<NodeCategory>('infra');

  function grouped(cat: NodeCategory) {
    return (Object.entries(catalog) as [NodeKind, (typeof catalog)[NodeKind]][])
      .filter(([, e]) => e.category === cat);
  }

  function onDragStart(kind: NodeKind, e: DragEvent) {
    e.dataTransfer?.setData('application/x-archdraft-kind', kind);
    e.dataTransfer!.effectAllowed = 'copy';
  }
</script>

<Panel title="Components">
  <Tabs tabs={categoriesOrder.map((c) => ({ id: c, label: c }))} bind:active />
  <div class="grid">
    {#each grouped(active) as [k, e] (k)}
      <div class="item" draggable="true" ondragstart={(ev) => onDragStart(k, ev)} style="--c: {e.color}">
        <NodeIcon kind={k} size={22} />
        <span>{e.label}</span>
      </div>
    {/each}
  </div>
</Panel>

<style>
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .item {
    display: flex; align-items: center; gap: 8px;
    padding: 8px; border-radius: var(--radius-md);
    background: var(--bg-1); border: 1px solid var(--border);
    color: var(--c); cursor: grab;
    font-family: var(--font-ui); font-size: 11px;
    transition: transform 180ms var(--spring);
  }
  .item:hover { transform: translateY(-2px); }
  .item:active { cursor: grabbing; }
  .item span { color: var(--text-1); }
</style>

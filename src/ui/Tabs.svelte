<script lang="ts">
  type Props<T extends string> = {
    tabs: { id: T; label: string }[];
    active: T;
    onchange?: (id: T) => void;
  };
  let { tabs, active = $bindable(), onchange }: Props<string> = $props();
</script>

<nav class="tabs">
  {#each tabs as t (t.id)}
    <button
      class:active={active === t.id}
      onclick={() => { active = t.id; onchange?.(t.id); }}
    >{t.label}</button>
  {/each}
</nav>

<style>
  .tabs { display: flex; gap: 4px; padding: 4px; background: var(--bg-0); border-radius: var(--radius-md); }
  button {
    padding: 6px 12px; border: 0; background: transparent; border-radius: var(--radius-sm);
    font-family: var(--font-ui); font-size: 12px; cursor: pointer; color: var(--text-2);
  }
  button.active { background: var(--bg-1); color: var(--primary); box-shadow: var(--shadow-sm); }
</style>

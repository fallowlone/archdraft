<script lang="ts">
  type Props = { title?: string; children?: any };
  let { title, children }: Props = $props();
</script>

<section class="panel p-panel">
  {#if title}<header>{title}</header>{/if}
  <div class="body">{@render children?.()}</div>
</section>

<style>
  .p-panel { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  header { font-family: var(--font-display); font-weight: 600; font-size: 12px; letter-spacing: 0.04em; text-transform: uppercase; color: var(--text-2); }
  .body { display: flex; flex-direction: column; gap: 8px; }
</style>

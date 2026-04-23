<script lang="ts">
  import type { GraphMeta } from '$persist/repo';
  type Props = { meta: GraphMeta; onopen?: () => void; ondelete?: () => void };
  let { meta, onopen, ondelete }: Props = $props();
  const date = new Date(meta.updatedAt).toLocaleString();
</script>

<article class="card panel" onclick={onopen} role="button" tabindex="0"
  onkeydown={(e) => e.key === 'Enter' && onopen?.()}>
  <header>
    <h3>{meta.name}</h3>
    <button class="del" onclick={(e) => { e.stopPropagation(); ondelete?.(); }} aria-label="delete">×</button>
  </header>
  <div class="meta">
    <span>{meta.nodeCount} nodes</span>
    <span>·</span>
    <span>{meta.edgeCount} edges</span>
  </div>
  <footer>{date}</footer>
</article>

<style>
  .card {
    padding: 18px; display: flex; flex-direction: column; gap: 10px;
    cursor: pointer; transition: transform 200ms var(--spring), box-shadow 200ms var(--ease);
  }
  .card:hover { transform: translateY(-3px); box-shadow: var(--shadow-lg); }
  header { display: flex; justify-content: space-between; align-items: flex-start; }
  h3 { margin: 0; font-family: var(--font-display); font-size: 16px; color: var(--text-1); }
  .meta { display: flex; gap: 6px; color: var(--text-2); font-family: var(--font-ui); font-size: 12px; }
  footer { color: var(--text-muted); font-family: var(--font-ui); font-size: 11px; }
  .del { background: transparent; border: 0; color: var(--text-muted); font-size: 20px; cursor: pointer; line-height: 1; padding: 0 4px; }
  .del:hover { color: var(--rose); }
</style>

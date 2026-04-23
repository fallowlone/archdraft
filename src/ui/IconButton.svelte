<script lang="ts">
  type Props = { title?: string; active?: boolean; onclick?: (e: MouseEvent) => void; children?: any };
  let { title, active = false, onclick, children }: Props = $props();
</script>

<button class="icon-btn" class:active {title} {onclick}>
  {@render children?.()}
</button>

<style>
  .icon-btn {
    width: 34px; height: 34px;
    display: inline-grid; place-items: center;
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    background: var(--bg-1);
    color: var(--text-2);
    cursor: pointer;
    transition: background 180ms var(--ease), color 180ms var(--ease), transform 180ms var(--spring);
  }
  .icon-btn:hover { color: var(--primary); transform: translateY(-1px); }
  .icon-btn.active { color: var(--primary); border-color: var(--primary); }
</style>

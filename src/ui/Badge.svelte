<script lang="ts">
  type Props = { tone?: 'ok' | 'warn' | 'over' | 'fail' | 'neutral'; children?: any };
  let { tone = 'neutral', children }: Props = $props();
</script>

<span class={`badge t-${tone}`}>{@render children?.()}</span>

<style>
  .badge {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 2px 8px; border-radius: 999px;
    font-family: var(--font-ui); font-size: 11px; font-weight: 600;
  }
  .t-neutral { background: var(--bg-0); color: var(--text-2); }
  .t-ok      { background: rgba(59, 130, 246, 0.12); color: var(--ok); }
  .t-warn    { background: rgba(245, 158, 11, 0.14); color: var(--warn); }
  .t-over    { background: rgba(251, 113, 133, 0.16); color: var(--over); }
  .t-fail    { background: rgba(244, 63, 94, 0.16); color: var(--fail); }
</style>

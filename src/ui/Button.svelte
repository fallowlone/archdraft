<script lang="ts">
  type Variant = 'primary' | 'ghost' | 'danger';
  type Props = { variant?: Variant; disabled?: boolean; onclick?: (e: MouseEvent) => void; children?: any };
  let { variant = 'primary', disabled = false, onclick, children }: Props = $props();
</script>

<button class={`btn ${variant}`} {disabled} {onclick}>
  {@render children?.()}
</button>

<style>
  .btn {
    padding: 8px 14px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border);
    background: var(--bg-1);
    color: var(--text-1);
    font-family: var(--font-ui);
    font-weight: 500;
    cursor: pointer;
    transition: transform 180ms var(--spring), box-shadow 180ms var(--ease);
  }
  .btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: var(--shadow-md); }
  .btn:active:not(:disabled) { transform: translateY(0); }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn.primary { background: var(--primary); color: white; border-color: transparent; }
  .btn.primary:hover:not(:disabled) { background: var(--primary-hover); }
  .btn.danger { background: var(--rose); color: white; border-color: transparent; }
</style>

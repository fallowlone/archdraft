<script lang="ts">
  type Props = {
    value: number; min?: number; max?: number; step?: number; label?: string;
    onchange?: (v: number) => void;
  };
  let { value = $bindable(), min = 0, max = 100, step = 1, label, onchange }: Props = $props();
  function handle(e: Event) {
    const v = Number((e.target as HTMLInputElement).value);
    value = v;
    onchange?.(v);
  }
</script>

<label class="slider">
  {#if label}<span class="lbl">{label}</span>{/if}
  <input type="range" {min} {max} {step} {value} oninput={handle} />
  <span class="val">{value}</span>
</label>

<style>
  .slider { display: grid; grid-template-columns: 1fr auto; gap: 4px; }
  .lbl { grid-column: 1 / -1; font-size: 12px; color: var(--text-2); }
  input { width: 100%; accent-color: var(--primary); }
  .val { font-family: var(--font-ui); font-size: 12px; color: var(--text-2); }
</style>

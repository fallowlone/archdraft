<script lang="ts">
  import type { Port } from '$domain/types';
  type Props = { onstart?: (port: Port, e: PointerEvent) => void };
  let { onstart }: Props = $props();
  const ports: Port[] = ['N', 'E', 'S', 'W'];
</script>

<div class="ports">
  {#each ports as p (p)}
    <button
      class={`port ${p.toLowerCase()}`}
      aria-label={`port ${p}`}
      onpointerdown={(e) => { e.stopPropagation(); onstart?.(p, e); }}
    ></button>
  {/each}
</div>

<style>
  .ports { position: absolute; inset: 0; pointer-events: none; }
  .port {
    position: absolute; width: 14px; height: 14px;
    border-radius: 999px;
    background: white; border: 2px solid var(--primary);
    pointer-events: auto; cursor: crosshair;
    padding: 0;
  }
  .n { top: 8px; left: 50%; transform: translateX(-50%); }
  .e { right: 0; top: 50%; transform: translateY(-50%); }
  .s { bottom: 8px; left: 50%; transform: translateX(-50%); }
  .w { left: 0; top: 50%; transform: translateY(-50%); }
</style>

<script lang="ts">
  type Props = { size?: number; step?: number };
  let { size = 2000, step = 50 }: Props = $props();
  const lines = Math.floor(size / step);
</script>

<svg class="grid" viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} xmlns="http://www.w3.org/2000/svg">
  <g opacity="0.5">
    {#each Array(lines + 1) as _, i (i)}
      {@const k = -size / 2 + i * step}
      <line x1={k} y1={-size / 2} x2={k} y2={size / 2} stroke="var(--border)" stroke-width="1" />
      <line x1={-size / 2} y1={k} x2={size / 2} y2={k} stroke="var(--border)" stroke-width="1" />
    {/each}
  </g>
</svg>

<style>
  .grid {
    position: absolute; left: 50%; top: 50%;
    transform: translate(-50%, -50%) rotate(45deg) scaleY(0.6);
    pointer-events: none;
  }
</style>

<script lang="ts">
  import { edgeBezierD } from '$render/edgePath';
  type Props = { from: { sx: number; sy: number } | null; to: { sx: number; sy: number } | null };
  let { from, to }: Props = $props();
</script>

{#if from && to}
  <svg class="connect" viewBox="-2000 -2000 4000 4000" preserveAspectRatio="xMidYMid meet">
    <path d={edgeBezierD(from, to)} stroke="var(--primary)" stroke-width="2.5" stroke-dasharray="4 4" fill="none" />
  </svg>
{/if}

<style>
  .connect { position: absolute; left: 50%; top: 50%; width: 4000px; height: 4000px; transform: translate(-50%, -50%); pointer-events: none; }
</style>

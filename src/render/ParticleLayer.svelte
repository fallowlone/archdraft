<script lang="ts">
  import { onMount } from 'svelte';
  import { edgeEndpoints } from './edgePath';
  import type { Graph, NodeMetrics } from '$domain/types';

  type Props = {
    graph: Graph;
    metrics?: Record<string, NodeMetrics>;
    multiplier?: number;
    running: boolean;
  };
  let { graph, metrics = {}, multiplier = 1, running }: Props = $props();

  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let raf: number | null = null;
  let dims = { w: 0, h: 0, dpr: 1 };

  interface P { eid: string; t: number; speed: number; status: 'ok' | 'warn' | 'over' | 'fail' }
  let particles: P[] = [];

  onMount(() => {
    ctx = canvas!.getContext('2d');
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas!);
    loop(performance.now());
    return () => {
      ro.disconnect();
      if (raf != null) cancelAnimationFrame(raf);
    };
  });

  function resize() {
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    dims = { w: r.width, h: r.height, dpr: window.devicePixelRatio || 1 };
    canvas.width = dims.w * dims.dpr;
    canvas.height = dims.h * dims.dpr;
    ctx?.scale(dims.dpr, dims.dpr);
  }

  let lastSpawnAt = $state<Record<string, number>>({});

  function loop(now: number) {
    if (!ctx) { raf = requestAnimationFrame(loop); return; }
    ctx.clearRect(0, 0, dims.w, dims.h);
    if (running) spawnAndTick(now);
    draw();
    raf = requestAnimationFrame(loop);
  }

  function spawnAndTick(now: number) {
    for (const e of Object.values(graph.edges)) {
      const density = Math.max(0, e.rps * multiplier);
      if (density <= 0) continue;
      const interval = Math.max(16, 1000 / (density / 50));
      const last = lastSpawnAt[e.id] ?? 0;
      if (now - last >= interval) {
        lastSpawnAt[e.id] = now;
        const status = metrics[e.to]?.status ?? 'ok';
        particles.push({ eid: e.id, t: 0, speed: 1 / Math.max(400, e.latencyMs * 12), status });
      }
    }
    particles = particles.filter((p) => {
      p.t += p.speed * 16;
      return p.t < 1;
    });
  }

  function draw() {
    if (!ctx) return;
    ctx.save();
    ctx.translate(dims.w / 2, dims.h / 2);
    for (const p of particles) {
      const e = graph.edges[p.eid];
      if (!e) continue;
      const ends = edgeEndpoints(graph, e);
      if (!ends) continue;
      const { a, b } = ends;
      const x = a.sx + (b.sx - a.sx) * p.t;
      const y = a.sy + (b.sy - a.sy) * p.t;
      const color =
        p.status === 'fail' ? 'rgba(244,63,94,0.9)'
        : p.status === 'over' ? 'rgba(251,113,133,0.9)'
        : p.status === 'warn' ? 'rgba(245,158,11,0.9)'
        : 'rgba(59,130,246,0.9)';
      const grad = ctx.createRadialGradient(x, y, 0, x, y, 6);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
</script>

<canvas bind:this={canvas} class="layer particles"></canvas>

<style>
  .layer { position: absolute; inset: 0; pointer-events: none; }
</style>

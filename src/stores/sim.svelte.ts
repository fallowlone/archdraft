import { simulate, type SimResult } from '$domain/sim';
import { graphStore } from './graph.svelte';
import type { NodeMetrics } from '$domain/types';

class SimStore {
  running = $state(false);
  speed = $state(1);
  multiplier = $state(1);
  tick = $state(0);
  metrics = $state<Record<string, NodeMetrics>>({});
  overloadedEdges = $state<Set<string>>(new Set());

  private rafId: number | null = null;
  private lastTickAt = 0;

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTickAt = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      const interval = (1000 / 60) / this.speed;
      if (now - this.lastTickAt >= interval) {
        this.doTick();
        this.lastTickAt = now;
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.rafId != null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  toggle() { this.running ? this.stop() : this.start(); }

  setSpeed(v: number) { this.speed = Math.max(0.25, Math.min(4, v)); }
  setMultiplier(v: number) { this.multiplier = Math.max(0, v); this.computeOnce(); }

  computeOnce() {
    const r: SimResult = simulate(graphStore.graph, { multiplier: this.multiplier });
    this.metrics = r.metrics;
    this.overloadedEdges = r.overloadedEdges;
  }

  private doTick() {
    this.tick++;
    this.computeOnce();
  }
}

export const simStore = new SimStore();

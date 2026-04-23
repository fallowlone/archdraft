import { create } from 'zustand';
import { simulate, type SimResult } from '$domain/sim';
import type { NodeMetrics } from '$domain/types';
import { useGraphStore } from './graph';

interface SimState {
  running: boolean;
  speed: number;
  multiplier: number;
  tick: number;
  metrics: Record<string, NodeMetrics>;
  overloadedEdges: Set<string>;

  start: () => void;
  stop: () => void;
  toggle: () => void;
  setSpeed: (v: number) => void;
  setMultiplier: (v: number) => void;
  computeOnce: () => void;
}

// Module-level RAF bookkeeping — not in store state so the ~60Hz tick doesn't
// trigger downstream subscriber re-renders (only the public metrics/tick/running do).
let rafId: number | null = null;
let lastTickAt = 0;

function scheduleTick(get: () => SimState, set: (p: Partial<SimState>) => void) {
  const loop = (now: number) => {
    const state = get();
    if (!state.running) {
      rafId = null;
      return;
    }
    const interval = 1000 / 60 / state.speed;
    if (now - lastTickAt >= interval) {
      const g = useGraphStore.getState().graph;
      const r: SimResult = simulate(g, { multiplier: state.multiplier });
      lastTickAt = now;
      set({
        tick: state.tick + 1,
        metrics: r.metrics,
        overloadedEdges: r.overloadedEdges,
      });
    }
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);
}

export const useSimStore = create<SimState>((set, get) => ({
  running: false,
  speed: 1,
  multiplier: 1,
  tick: 0,
  metrics: {},
  overloadedEdges: new Set(),

  start() {
    if (get().running) return;
    set({ running: true });
    lastTickAt = performance.now();
    scheduleTick(get, (p) => set(p));
  },
  stop() {
    if (rafId != null) cancelAnimationFrame(rafId);
    rafId = null;
    set({ running: false });
  },
  toggle() {
    if (get().running) get().stop();
    else get().start();
  },
  setSpeed(v) {
    set({ speed: Math.max(0.25, Math.min(4, v)) });
  },
  setMultiplier(v) {
    set({ multiplier: Math.max(0, v) });
    get().computeOnce();
  },
  computeOnce() {
    const g = useGraphStore.getState().graph;
    const r = simulate(g, { multiplier: get().multiplier });
    set({ metrics: r.metrics, overloadedEdges: r.overloadedEdges });
  },
}));

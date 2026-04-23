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
  _rafId: number | null;
  _lastTickAt: number;

  start: () => void;
  stop: () => void;
  toggle: () => void;
  setSpeed: (v: number) => void;
  setMultiplier: (v: number) => void;
  computeOnce: () => void;
}

export const useSimStore = create<SimState>((set, get) => ({
  running: false,
  speed: 1,
  multiplier: 1,
  tick: 0,
  metrics: {},
  overloadedEdges: new Set(),
  _rafId: null,
  _lastTickAt: 0,

  start() {
    if (get().running) return;
    set({ running: true, _lastTickAt: performance.now() });
    const loop = (now: number) => {
      const state = get();
      if (!state.running) return;
      const interval = 1000 / 60 / state.speed;
      if (now - state._lastTickAt >= interval) {
        const g = useGraphStore.getState().graph;
        const r: SimResult = simulate(g, { multiplier: state.multiplier });
        set({
          tick: state.tick + 1,
          metrics: r.metrics,
          overloadedEdges: r.overloadedEdges,
          _lastTickAt: now,
        });
      }
      set({ _rafId: requestAnimationFrame(loop) });
    };
    set({ _rafId: requestAnimationFrame(loop) });
  },
  stop() {
    const id = get()._rafId;
    if (id != null) cancelAnimationFrame(id);
    set({ running: false, _rafId: null });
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

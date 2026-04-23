import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AccentName = 'blue' | 'cyan' | 'purple' | 'pink';
export type TrafficStyle = 'dots' | 'comets' | 'waves';
export type GridStyle = 'iso' | 'square' | 'none';

interface TweaksState {
  accent: AccentName;
  isoAngle: number;
  density: number;
  trafficStyle: TrafficStyle;
  grid: GridStyle;
  scanlines: boolean;
  shake: boolean;
  open: boolean;

  set: <K extends keyof Omit<TweaksState, 'set' | 'toggleOpen'>>(k: K, v: TweaksState[K]) => void;
  toggleOpen: () => void;
}

export const ACCENT_MAP: Record<AccentName, { neon: string; neonDim: string }> = {
  blue: { neon: '#3b82f6', neonDim: '#60a5fa' },
  cyan: { neon: '#06b6d4', neonDim: '#0891b2' },
  purple: { neon: '#8b5cf6', neonDim: '#a78bfa' },
  pink: { neon: '#ec4899', neonDim: '#f472b6' },
};

export const useTweaksStore = create<TweaksState>()(
  persist(
    (set, get) => ({
      accent: 'blue',
      isoAngle: 30,
      density: 100,
      trafficStyle: 'dots',
      grid: 'iso',
      scanlines: true,
      shake: true,
      open: false,
      set(k, v) {
        set({ [k]: v } as Partial<TweaksState>);
      },
      toggleOpen() {
        set({ open: !get().open });
      },
    }),
    {
      name: 'archdraft.tweaks',
      partialize: (s) => ({
        accent: s.accent,
        isoAngle: s.isoAngle,
        density: s.density,
        trafficStyle: s.trafficStyle,
        grid: s.grid,
        scanlines: s.scanlines,
        shake: s.shake,
      }),
    },
  ),
);

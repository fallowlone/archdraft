import { beforeEach, describe, expect, it } from 'vitest';
import { useTweaksStore } from './tweaks';

describe('useTweaksStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useTweaksStore.setState({
      accent: 'blue',
      isoAngle: 30,
      density: 100,
      trafficStyle: 'dots',
      grid: 'iso',
      scanlines: true,
      shake: true,
      open: false,
    });
  });

  it('set updates a single key', () => {
    useTweaksStore.getState().set('accent', 'purple');
    expect(useTweaksStore.getState().accent).toBe('purple');
  });

  it('toggleOpen flips open flag', () => {
    expect(useTweaksStore.getState().open).toBe(false);
    useTweaksStore.getState().toggleOpen();
    expect(useTweaksStore.getState().open).toBe(true);
  });

  it('persists only visual prefs (not open flag) to localStorage', () => {
    useTweaksStore.getState().set('accent', 'cyan');
    useTweaksStore.getState().toggleOpen();
    const raw = window.localStorage.getItem('archdraft.tweaks');
    expect(raw).toBeTruthy();
    const state = JSON.parse(raw!).state;
    expect(state.accent).toBe('cyan');
    expect(state.open).toBeUndefined();
  });
});

export type AccentName = 'blue' | 'cyan' | 'purple' | 'pink';

const ACCENT_MAP: Record<AccentName, string> = {
  blue: '#3b82f6',
  cyan: '#06b6d4',
  purple: '#8b5cf6',
  pink: '#ec4899',
};

class TweaksStore {
  accent = $state<AccentName>('blue');
  isoAngle = $state(30);
  density = $state(100);
  trafficStyle = $state<'dots' | 'dashes'>('dots');
  grid = $state<'iso' | 'none'>('iso');
  scanlines = $state(false);
  shake = $state(true);

  get accentColor(): string { return ACCENT_MAP[this.accent]; }

  apply() {
    const root = document.documentElement;
    root.style.setProperty('--primary', this.accentColor);
    root.style.setProperty('--iso-angle', `${this.isoAngle}deg`);
  }
}

export const tweaksStore = new TweaksStore();

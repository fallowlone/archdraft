export interface WorldPt {
  x: number;
  y: number;
  z?: number;
}
export interface ScreenPt {
  sx: number;
  sy: number;
}

const DEFAULT_ANGLE = Math.PI / 6;
const DEFAULT_Y_SCALE = 0.6;

export interface IsoConfig {
  angle?: number;
  yScale?: number;
}

export function worldToScreen(p: WorldPt, cfg: IsoConfig = {}): ScreenPt {
  const a = cfg.angle ?? DEFAULT_ANGLE;
  const ys = cfg.yScale ?? DEFAULT_Y_SCALE;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return {
    sx: (p.x - p.y) * c,
    sy: (p.x + p.y) * s * ys - (p.z ?? 0),
  };
}

export function screenToWorld(p: ScreenPt, cfg: IsoConfig = {}): WorldPt {
  const a = cfg.angle ?? DEFAULT_ANGLE;
  const ys = cfg.yScale ?? DEFAULT_Y_SCALE;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const A = p.sx / c;
  const B = p.sy / (s * ys);
  return { x: (A + B) / 2, y: (B - A) / 2 };
}

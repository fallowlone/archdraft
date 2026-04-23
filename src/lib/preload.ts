/**
 * Lazy-chunk prefetcher. Each entry corresponds to a React.lazy import in App.tsx.
 * Invoke preload on nav hover/focus so the chunk is warmed before the user commits
 * to a screen switch. Idempotent — subsequent calls resolve immediately.
 */

type Preloader = () => Promise<unknown>;

const preloaders: Record<string, Preloader> = {
  studio: () => import('$features/studio/Studio'),
  canvas: () => import('$features/canvas/CanvasScreen'),
  simulate: () => import('$features/canvas/CanvasScreen'),
  report: () => import('$features/report/Report'),
  detail: () => import('$features/detail/DetailView'),
};

const done = new Set<string>();

export function preloadScreen(key: keyof typeof preloaders | string): void {
  if (done.has(key)) return;
  const fn = preloaders[key];
  if (!fn) return;
  done.add(key);
  fn().catch(() => done.delete(key));
}

import { lazy, Suspense, useEffect, useMemo, useRef } from 'react';
import { useUiStore } from '$stores/ui';
import { useGraphStore } from '$stores/graph';
import { useSimStore } from '$stores/sim';
import { ACCENT_MAP, useTweaksStore } from '$stores/tweaks';
import { createIndexedDbRepo } from '$persist/indexeddb';
import type { Repo } from '$persist/repo';
import { videoStreamingSeed } from '$lib/seed';
import { Topbar } from '$features/shell/Topbar';
import { TweaksPanel } from '$features/tweaks/TweaksPanel';
import { TweaksFab } from '$features/tweaks/TweaksFab';
import { ToastHost } from '$ui/ToastHost';
import { useHotkeys } from '$lib/useHotkeys';

const Studio = lazy(() => import('$features/studio/Studio').then((m) => ({ default: m.Studio })));
const CanvasScreen = lazy(() =>
  import('$features/canvas/CanvasScreen').then((m) => ({ default: m.CanvasScreen })),
);
const Report = lazy(() => import('$features/report/Report').then((m) => ({ default: m.Report })));
const DetailView = lazy(() => import('$features/detail/DetailView').then((m) => ({ default: m.DetailView })));

export function App() {
  const screen = useUiStore((s) => s.screen);
  const goto = useUiStore((s) => s.goto);
  const accent = useTweaksStore((s) => s.accent);
  const scanlines = useTweaksStore((s) => s.scanlines);
  const graph = useGraphStore((s) => s.graph);
  const load = useGraphStore((s) => s.load);
  const computeOnce = useSimStore((s) => s.computeOnce);

  const repoRef = useRef<Repo | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  // Seed + repo init
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const repo = await createIndexedDbRepo();
        repoRef.current = repo;
        const list = await repo.list();
        if (cancelled) return;
        if (list.length === 0) {
          const seed = videoStreamingSeed();
          await repo.save(seed);
          load(seed);
        } else {
          const meta = list.sort((a, b) => b.updatedAt - a.updatedAt)[0];
          if (meta) {
            const g = await repo.load(meta.id);
            load(g);
          }
        }
        computeOnce();
      } catch (err) {
        console.error('repo init failed', err);
        load(videoStreamingSeed());
        computeOnce();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [load, computeOnce]);

  // Debounced autosave
  useEffect(() => {
    if (!repoRef.current) return;
    if (screen === 'studio') return;
    if (saveTimerRef.current != null) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      repoRef.current?.save(graph).catch((err) => console.error('save failed', err));
    }, 500);
    return () => {
      if (saveTimerRef.current != null) clearTimeout(saveTimerRef.current);
    };
  }, [graph, screen]);

  // Accent palette → CSS vars
  useEffect(() => {
    const c = ACCENT_MAP[accent];
    const root = document.documentElement;
    root.style.setProperty('--neon', c.neon);
    root.style.setProperty('--neon-dim', c.neonDim);
    root.style.setProperty('--line', c.neon + '20');
    root.style.setProperty('--line-2', c.neon + '48');
  }, [accent]);

  useEffect(() => {
    document.body.classList.toggle('scanlines', scanlines);
  }, [scanlines]);

  // Recompute metrics whenever graph changes (cheap, single pass)
  useEffect(() => {
    computeOnce();
  }, [graph, computeOnce]);

  useHotkeys();

  const screenEl = useMemo(() => {
    switch (screen) {
      case 'studio':
        return <Studio />;
      case 'canvas':
      case 'simulate':
        return <CanvasScreen sim={screen === 'simulate'} />;
      case 'report':
        return <Report onBack={() => goto('studio')} onOpenCanvas={() => goto('canvas')} />;
      case 'detail':
        return <DetailView />;
    }
  }, [screen, goto]);

  return (
    <>
      <div className="app">
        <Topbar />
        <div className="screen active">
          <Suspense fallback={null}>{screenEl}</Suspense>
        </div>
      </div>
      <TweaksPanel />
      <TweaksFab />
      <ToastHost />
    </>
  );
}

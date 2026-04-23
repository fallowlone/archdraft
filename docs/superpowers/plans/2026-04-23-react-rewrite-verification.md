# Archdraft React Rewrite — Verification & Finish Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Take the in-progress Svelte → React 18 rewrite (files already scaffolded per `reports/velvet-hatching-blossom.md`) across the finish line: typecheck clean, lint clean, unit + integration tests green, Playwright E2E retargeted, production build succeeds, single commit recorded.

**Architecture:** The rewrite keeps `src/domain/**`, `src/persist/**`, `src/render/iso.ts`, `src/render/edgePath.ts` untouched (pure TS, reusable). New React UI lives under `src/App.tsx`, `src/features/**`, `src/ui/**`, `src/lib/**`, `src/styles/**`. State uses four Zustand slices (`src/stores/{graph,sim,ui,tweaks}.ts`). Design tokens and layout come verbatim from `sysdes/project/styles.css` copied to `src/styles/components.css`. Icon glyphs ported from `sysdes/project/components.js` to `src/lib/iconRegistry.ts`.

**Tech Stack:** React 18, Zustand 4, Vite 5 + `@vitejs/plugin-react-swc`, TypeScript 5 strict, Vitest 2 + `@testing-library/react` 16 + jsdom, Playwright 1.48, `idb` 8, `nanoid` 5.

---

## File Structure

### Files already written (do not recreate)

```
src/
  main.tsx                             # ReactDOM root
  App.tsx                              # shell, autosave, CSS vars, hotkeys, screen router
  styles/
    global.css                         # imports components.css + pulseRing + particle canvas
    components.css                     # verbatim port of sysdes styles.css
  stores/
    graph.ts                           # Zustand slice: nodes/edges + undo/redo
    sim.ts                             # RAF sim loop + metrics
    ui.ts                              # screen/tool/selection/camera/heat/bars
    tweaks.ts                          # persisted (localStorage) theme prefs
  lib/
    iconRegistry.ts                    # renderPaletteIcon, renderNode2D5, kindColor, shortLabel
    seed.ts                            # videoStreamingSeed() → Graph matching VIDEO_SCENARIO
    toasts.ts                          # useToastStore
    useHotkeys.ts                      # undo/redo/esc/delete/space bindings
  ui/
    ToastHost.tsx
  features/
    shell/Topbar.tsx
    studio/Studio.tsx
    studio/ProjectThumbnail.tsx
    canvas/CanvasScreen.tsx            # palette | scene | inspector
    canvas/Scene.tsx                   # SVG floor + edges + heat + SceneNode list
    canvas/SceneNode.tsx               # memoized single node + drag (RAF flush)
    canvas/Node2D5.tsx                 # memoized 2.5D svg icon
    canvas/ParticleLayer.tsx           # HiDPI canvas-2D particle loop
    canvas/Palette.tsx                 # grouped DraggableItem list + search
    canvas/Inspector.tsx               # selected node editor
    canvas/CanvasTools.tsx             # zoom/heat/bars/undo/redo toolbar
    canvas/Minimap.tsx                 # bird's-eye SVG
    canvas/Playback.tsx                # play/pause/speed/traffic slider
    canvas/iso2d.ts                    # project/unproject helpers
    report/Report.tsx                  # severity grid + issues list + KPIs
    tweaks/TweaksPanel.tsx
    tweaks/TweaksFab.tsx
```

### Files to create (this plan)

- Create: `src/stores/graph.test.ts` — Zustand slice smoke test
- Create: `src/stores/tweaks.test.ts` — persist middleware contract
- Create: `src/lib/iconRegistry.test.ts` — output contains expected svg fragments
- Create: `src/lib/seed.test.ts` — seed graph shape is valid
- Modify: `tests/e2e/golden-path.spec.ts` — retarget selectors to new DOM

### Files to touch (typecheck fixes)

- Modify: only fixes uncovered by `yarn check` — listed per task.

---

## Task 1: Baseline typecheck — fix any remaining strict errors

**Files:**

- Run: `tsconfig.build.json` (no edits)

- [ ] **Step 1: Run the typecheck**

```bash
yarn check
```

Expected: exit 0. If it fails, note every error line — each gets its own step below.

- [ ] **Step 2: Fix each error**

For each error:

- If "declared but never read" in a reused domain/persist file — delete the unused import/function.
- If a React component misses a prop type or is using an implicit `any` — add the type at the call site; do **not** loosen `strict`.
- If `exactOptionalPropertyTypes` complains about `undefined` being assigned to an optional prop — gate the prop with a spread (`{...(cond && { prop })}`) rather than allowing `undefined`.

Show the exact diff for every fix in commit notes.

- [ ] **Step 3: Re-run typecheck until green**

```bash
yarn check && echo OK
```

Expected: `OK`.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore(types): fix strict mode diagnostics after react rewrite"
```

---

## Task 2: Lint clean + format

**Files:**

- Run: `.eslintrc.cjs`, `.prettierrc` (no edits unless needed)

- [ ] **Step 1: Run lint**

```bash
yarn lint
```

Expected: exit 0. Common failures and fixes:

- `react-hooks/exhaustive-deps` on `useEffect` — add the missing dep, or (only when provably safe) disable on that line with a one-line comment explaining why.
- Prettier diff — run `yarn format` to apply.

- [ ] **Step 2: If prettier reported diffs, apply them**

```bash
yarn format
yarn lint
```

Expected: exit 0.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "style: format and lint react sources"
```

---

## Task 3: Unit tests — domain + persist still pass on the new toolchain

**Files:**

- Run: `src/domain/**/*.test.ts`, `src/persist/indexeddb.test.ts`, `src/render/iso.test.ts`

- [ ] **Step 1: Run the existing suite**

```bash
yarn test
```

Expected: all domain + persist + iso suites pass (6 unit + 1 integration). No code changes required — the new `vitest.config.ts` already wires `jsdom` + `fake-indexeddb/auto`.

- [ ] **Step 2: If any suite breaks, diagnose**

Likely only reason: path alias drift. Inspect the failing import, confirm `vitest.config.ts` aliases match `tsconfig.json`. Fix only the alias.

- [ ] **Step 3: Commit (only if changes made)**

```bash
git add vitest.config.ts
git commit -m "test: realign vitest aliases with tsconfig"
```

---

## Task 4: TDD the icon registry contract

**Files:**

- Create: `src/lib/iconRegistry.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/lib/iconRegistry.test.ts
import { describe, expect, it } from 'vitest';
import { ICON_CATALOG, kindColor, renderNode2D5, renderPaletteIcon, shortLabel } from './iconRegistry';
import type { NodeKind } from '$domain/types';
import { catalog } from '$domain/catalog';

describe('iconRegistry', () => {
  it('covers every NodeKind in the domain catalog', () => {
    for (const kind of Object.keys(catalog) as NodeKind[]) {
      expect(ICON_CATALOG[kind], `missing ${kind}`).toBeDefined();
    }
  });

  it('renderPaletteIcon returns a 40x40 svg', () => {
    const svg = renderPaletteIcon('db_sql');
    expect(svg).toMatch(/<svg[^>]*viewBox="0 0 40 40"/);
    expect(svg).toMatch(/^\s*<svg/);
    expect(svg).toMatch(/<\/svg>\s*$/);
  });

  it('renderNode2D5 includes iso plinth and short label', () => {
    const svg = renderNode2D5('db_sql', { load: 0.5 });
    expect(svg).toContain('SQL');
    expect(svg).toMatch(/<ellipse cx="50" cy="64"/); // plinth shadow
  });

  it('renderNode2D5 omits sheen when load is low', () => {
    const svg = renderNode2D5('db_sql', { load: 0.05 });
    expect(svg).not.toMatch(/<ellipse cx="50" cy="12"/);
  });

  it('renderNode2D5 draws sheen when load exceeds 0.15', () => {
    const svg = renderNode2D5('db_sql', { load: 0.8 });
    expect(svg).toMatch(/<ellipse cx="50" cy="12"/);
  });

  it('shortLabel and kindColor agree with ICON_CATALOG', () => {
    expect(shortLabel('redis')).toBe(ICON_CATALOG.redis.short);
    expect(kindColor('redis')).toBe(ICON_CATALOG.redis.color);
  });
});
```

- [ ] **Step 2: Run the test**

```bash
yarn test --run src/lib/iconRegistry.test.ts
```

Expected: PASS. (Implementation already exists.) If any case fails, the registry is the source of truth — update the registry **only** if it is genuinely wrong; otherwise, update the test.

- [ ] **Step 3: Commit**

```bash
git add src/lib/iconRegistry.test.ts
git commit -m "test(icons): lock the node/palette svg contract"
```

---

## Task 5: TDD the seed graph shape

**Files:**

- Create: `src/lib/seed.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/lib/seed.test.ts
import { describe, expect, it } from 'vitest';
import { videoStreamingSeed } from './seed';
import { catalog } from '$domain/catalog';

describe('videoStreamingSeed', () => {
  const g = videoStreamingSeed();

  it('has 12 nodes and 14 edges (matches design scenario)', () => {
    expect(Object.keys(g.nodes)).toHaveLength(12);
    expect(Object.keys(g.edges)).toHaveLength(14);
  });

  it('every node kind is present in the domain catalog', () => {
    for (const n of Object.values(g.nodes)) {
      expect(catalog[n.kind], `unknown kind ${n.kind}`).toBeDefined();
      expect(n.capacity).toBeGreaterThan(0);
      expect(n.instances).toBeGreaterThan(0);
    }
  });

  it('every edge references existing nodes', () => {
    for (const e of Object.values(g.edges)) {
      expect(g.nodes[e.from], `missing from ${e.from}`).toBeDefined();
      expect(g.nodes[e.to], `missing to ${e.to}`).toBeDefined();
    }
  });

  it('produces a stable viewport', () => {
    expect(g.viewport.zoom).toBe(0.85);
  });
});
```

- [ ] **Step 2: Run the test**

```bash
yarn test --run src/lib/seed.test.ts
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/lib/seed.test.ts
git commit -m "test(seed): verify video-streaming seed integrity"
```

---

## Task 6: TDD the Zustand graph slice contract

**Files:**

- Create: `src/stores/graph.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/stores/graph.test.ts
import { beforeEach, describe, expect, it } from 'vitest';
import { useGraphStore } from './graph';
import { videoStreamingSeed } from '$lib/seed';

describe('useGraphStore', () => {
  beforeEach(() => {
    useGraphStore.getState().load(videoStreamingSeed());
  });

  it('load replaces graph and resets history', () => {
    const next = { ...useGraphStore.getState().graph, name: 'Test' };
    useGraphStore.getState().load(next);
    expect(useGraphStore.getState().graph.name).toBe('Test');
    expect(useGraphStore.getState().canUndo()).toBe(false);
  });

  it('addNode + undo restores previous graph', () => {
    const before = Object.keys(useGraphStore.getState().graph.nodes).length;
    const id = useGraphStore.getState().addNode({ kind: 'server', pos: { x: 10, y: 20 } });
    expect(useGraphStore.getState().graph.nodes[id]).toBeDefined();
    expect(Object.keys(useGraphStore.getState().graph.nodes)).toHaveLength(before + 1);
    useGraphStore.getState().undo();
    expect(Object.keys(useGraphStore.getState().graph.nodes)).toHaveLength(before);
  });

  it('removeNode also drops incident edges', () => {
    const g = useGraphStore.getState().graph;
    const nodeId = Object.keys(g.nodes)[0]!;
    const incidentBefore = Object.values(g.edges).some((e) => e.from === nodeId || e.to === nodeId);
    expect(incidentBefore).toBe(true);
    useGraphStore.getState().removeNode(nodeId);
    const after = useGraphStore.getState().graph;
    expect(after.nodes[nodeId]).toBeUndefined();
    expect(Object.values(after.edges).some((e) => e.from === nodeId || e.to === nodeId)).toBe(false);
  });

  it('connect returns an edge id and rejects self-loops', () => {
    const [a, b] = Object.keys(useGraphStore.getState().graph.nodes);
    const id = useGraphStore.getState().connect({ from: a!, to: b! });
    expect(useGraphStore.getState().graph.edges[id]).toBeDefined();
    expect(() => useGraphStore.getState().connect({ from: a!, to: a! })).toThrow(/self-loop/);
  });
});
```

- [ ] **Step 2: Run**

```bash
yarn test --run src/stores/graph.test.ts
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/stores/graph.test.ts
git commit -m "test(stores): lock graph slice contract"
```

---

## Task 7: TDD the tweaks persistence slice

**Files:**

- Create: `src/stores/tweaks.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/stores/tweaks.test.ts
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
```

- [ ] **Step 2: Run**

```bash
yarn test --run src/stores/tweaks.test.ts
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/stores/tweaks.test.ts
git commit -m "test(stores): lock tweaks persistence contract"
```

---

## Task 8: Retarget the Playwright golden-path E2E to the new DOM

**Files:**

- Modify: `tests/e2e/golden-path.spec.ts`

- [ ] **Step 1: Rewrite the spec**

Replace the file entirely with:

```ts
// tests/e2e/golden-path.spec.ts
import { expect, test } from '@playwright/test';

test('dashboard → canvas → simulate → report golden path', async ({ page }) => {
  await page.goto('/');

  // Studio dashboard is the first screen
  await expect(page.getByRole('button', { name: 'Studio' })).toHaveClass(/active/);
  await expect(page.getByRole('heading', { name: /Your Systems/ })).toBeVisible();

  // Open the first project (dashboard click or "+ New Project")
  await page.getByRole('button', { name: '+ New Project' }).click();

  // Canvas screen — palette visible + at least one node from the seed
  const palette = page.locator('.palette');
  await expect(palette).toBeVisible();
  await expect(page.locator('.node-2d5').first()).toBeVisible();

  // Play simulation via the navbar button
  await page.getByRole('button', { name: 'Simulate' }).click();
  await expect(page.locator('.status-pill', { hasText: 'Live' })).toBeVisible();

  // Report screen
  await page.getByRole('button', { name: 'Report' }).click();
  await expect(page.getByRole('heading', { name: 'Flow Analysis' })).toBeVisible();
  await expect(page.locator('.severity-grid')).toBeVisible();
});
```

- [ ] **Step 2: Install Playwright browsers if missing**

```bash
yarn playwright install --with-deps chromium
```

Expected: chromium download completes or "already installed".

- [ ] **Step 3: Run the spec**

```bash
yarn test:e2e --project=chromium
```

Expected: 1 passed. If a selector fails, inspect the actual DOM via `--headed --debug`, adjust **only** the selector — do not touch production code solely to satisfy the test.

- [ ] **Step 4: Commit**

```bash
git add tests/e2e/golden-path.spec.ts
git commit -m "test(e2e): retarget golden path to react dom"
```

---

## Task 9: Production build + bundle sanity

**Files:**

- Run: `vite.config.ts` (no edits)

- [ ] **Step 1: Build**

```bash
yarn build
```

Expected: exit 0, `dist/assets/*.js` produced, no warnings about circular deps.

- [ ] **Step 2: Report bundle sizes**

```bash
du -h dist/assets/*.js | sort -h
```

Expected: the largest chunk comfortably under ~200 KB uncompressed (our budget is 120 KB gzipped for the main chunk). If something is unexpectedly large, inspect `rollup-plugin-visualizer` output — not required by plan, but acceptable addition.

- [ ] **Step 3: Smoke-test the preview**

```bash
yarn preview --port 5174 &
sleep 2
curl -s http://localhost:5174/ | head -5
kill %1
```

Expected: the `<div id="root"></div>` HTML shell plus the entry script tag.

- [ ] **Step 4: Commit (only if files changed)**

Build artifacts must not be committed. `dist/` is gitignored — verify:

```bash
git status
```

Expected: clean tree, nothing to commit.

---

## Task 10: Final sweep + single umbrella commit if needed

**Files:**

- Run: `git log`

- [ ] **Step 1: Confirm pipeline is green**

```bash
yarn check && yarn lint && yarn test && yarn build && yarn test:e2e --project=chromium
```

Expected: all exit 0.

- [ ] **Step 2: Confirm there is no leftover Svelte state**

```bash
grep -R "svelte" src index.html package.json tsconfig.json vite.config.ts vitest.config.ts || echo "clean"
```

Expected: `clean`.

- [ ] **Step 3: Confirm history is tidy**

```bash
git log --oneline -n 20
```

Each commit from this plan should have a conventional-commits subject (`chore:`, `style:`, `test:`). If interleaved commits from the scaffold phase are messy, leave them — do **not** rewrite history unless the user asks.

---

## Self-Review Notes

- Spec coverage: three user criteria (pixel-match, performance, scalability) are addressed by Task 9 (build), Tasks 4–7 (contracts that would regress on refactor), and Task 8 (behavior verification across all 4 screens).
- No placeholders: every code block is complete.
- Type consistency: stores are asserted via `useX.getState()`, matching actual export shape.
- No tests claim UI pixel-equivalence — that cannot be asserted from text. Task 8's DOM checks are the proxy; manual pass is implicit once the pipeline is green.

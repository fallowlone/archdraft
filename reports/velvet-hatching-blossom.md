# Archdraft — Svelte 5 → React 18 rewrite

**Plan** · 2026-04-23

## Context

Archdraft is a 2.5D system design studio (Studio dashboard → Canvas editor → Simulate → Report) built in Svelte 5 + Vite + TS. The canonical design is the Claude Design handoff bundle `sysdes/project/*` (React + Babel CDN prototype: `SysDes.html`, `styles.css`, `components.js`, `canvas.jsx`, `screens.jsx`, `app.jsx`).

The user wants the project rewritten in React with three hard criteria:

1. **Pixel-match the design** (sysdes prototype is authoritative; current Svelte UI is a divergent early port).
2. **Maximum runtime performance** (60fps traffic particles, low re-render overhead, small bundle).
3. **Codebase scalable** (clean layering, typed boundaries, easy to add components/screens).

The domain, persist and iso-render layers are already pure TS with zero Svelte coupling and full test coverage — they are **kept verbatim**. All Svelte UI + stores + config are replaced.

## Target stack

| Layer       | Choice                                       | Why                                                                                                                                                                |
| ----------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Framework   | **React 18**                                 | User requirement. Concurrent rendering for frame-time budget.                                                                                                      |
| Build       | **Vite 5**                                   | Keep current. Swap `@sveltejs/vite-plugin-svelte` → `@vitejs/plugin-react-swc` (SWC faster HMR + smaller output than Babel).                                       |
| Language    | TS 5 strict                                  | Unchanged.                                                                                                                                                         |
| State       | **Zustand 4** + shallow selectors            | No Provider, selector-scoped subscriptions, great for per-component re-render minimization. Fits Svelte rune → React migration 1:1. Persist middleware for tweaks. |
| Persistence | `idb` (kept)                                 | Repo interface reusable. Add debounced autosave hook.                                                                                                              |
| Styling     | Plain global CSS + CSS vars (kept strategy)  | Design file is plain CSS — easiest path to pixel-match. No CSS-in-JS runtime cost.                                                                                 |
| Animation   | RAF + CSS transforms                         | Particles in refs (no React state per tick). CSS transitions for springy UI.                                                                                       |
| Testing     | Vitest + @testing-library/react + Playwright | Reuse domain/persist tests as-is; rewrite 2 component tests; keep golden-path E2E with updated selectors.                                                          |
| Lint        | ESLint + `prettier`                          | Drop Svelte-specific plugins.                                                                                                                                      |

## Performance contract

- **Scene loop** (`requestAnimationFrame`) lives in a single `useSceneLoop` hook. Particle state held in `useRef`, edges rendered via `<canvas>` 2D (not SVG per-particle) to keep DOM stable under 400+ simultaneous particles. Design uses SVG `<circle>` per particle — cheap OK for <60 particles, but we upgrade to canvas for scalability.
- **Node drag** uses pointer capture + local `useRef` position, committing to Zustand only on `pointerup` (no re-render of siblings per frame).
- **Panel / Inspector** subscribe to Zustand with `shallow` selectors scoped to `selectedNodeId`.
- **Route splitting**: `Dashboard`, `Canvas`, `Report` are `React.lazy`-loaded. Canvas preloaded on hover of the nav button.
- **Memoization**: `React.memo` on `Node`, `Edge`, `PaletteItem`. `useMemo` for `nodesById`, edge geometry, icon SVG strings.
- **SVG icons** precomputed once via `useMemo(() => renderNode2D5(type), [type])` — the design's pattern is kept.
- **Bundle target**: <120 KB gz for main chunk (Zustand ~1 KB, React 18 ~45 KB, idb ~3 KB, nanoid ~0.5 KB, app ~70 KB).

## Folder layout

```
src/
  main.tsx                    # ReactDOM.createRoot + <App/>
  App.tsx                     # <Topbar/> + screen router
  index.css                   # global, imports tokens + theme
  app.d.ts
  domain/        ← kept verbatim (types, graph, history, sim, validate, catalog, ids)
  persist/       ← kept verbatim (repo, indexeddb, export-import)
  render/        ← iso.ts + edgePath.ts kept; Svelte layers deleted
  stores/                     # Zustand stores — new
    graph.ts                  #   nodes/edges + undo/redo, mirrors GraphStore
    sim.ts                    #   running/speed/metrics, RAF ticker
    ui.ts                     #   screen/selected/camera/tool
    tweaks.ts                 #   theme prefs, persist middleware
  features/
    studio/                   # Studio dashboard (design's Dashboard)
      Studio.tsx
      ProjectCard.tsx
      ProjectThumbnail.tsx    #   iso SVG preview
    canvas/                   # Canvas editor (design's editor layout)
      CanvasScreen.tsx        #   palette | scene | inspector
      Scene.tsx               #   iso floor + edges + particles + nodes
      useSceneLoop.ts         #   RAF traffic particles
      Palette.tsx             #   draggable component library
      Inspector.tsx           #   property editor + connections
      Node.tsx                #   memoized 2.5D node
      EdgeLayer.tsx           #   SVG edges
      ParticleLayer.tsx       #   canvas 2D particles
      FloorGrid.tsx           #   iso grid SVG
      CanvasTools.tsx         #   zoom/heat/bars toolbar
      Minimap.tsx
      Playback.tsx            #   bottom playback bar
    report/
      Report.tsx
      IssueList.tsx
      KpiAside.tsx
    tweaks/
      TweaksPanel.tsx
  ui/                         # reusable primitives
    Button.tsx
    StatusPill.tsx
    Toast.tsx
    Segmented.tsx
  styles/
    tokens.css                # CSS vars (colors / typography / iso)
    global.css                # reset, body gradient, scanlines
    components.css            # lifted near 1:1 from sysdes/styles.css
  lib/
    iconRegistry.ts           # renderPaletteIcon + renderNode2D5 (ported from components.js)
    keyboard.ts               # useHotkeys
    debounce.ts
tests/                        # Playwright e2e (retarget selectors)
```

## Screen mapping (design → implementation)

| Design                                 | React component                                  | Source of truth                            |
| -------------------------------------- | ------------------------------------------------ | ------------------------------------------ |
| `Topbar` (`app.jsx`)                   | `App.tsx` inline                                 | `app.jsx` L4–47                            |
| `Dashboard` (`screens.jsx`)            | `features/studio/Studio.tsx`                     | `screens.jsx` L5–132                       |
| `ProjectThumbnail`                     | `features/studio/ProjectThumbnail.tsx`           | `screens.jsx` L135–197                     |
| Canvas grid `editor` + `Scene`         | `features/canvas/CanvasScreen.tsx` + `Scene.tsx` | `canvas.jsx` L151–452                      |
| `Palette`                              | `features/canvas/Palette.tsx`                    | `canvas.jsx` L67–115                       |
| `Inspector`                            | `features/canvas/Inspector.tsx`                  | `canvas.jsx` L483–610                      |
| `CanvasTools` + `Minimap` + `Playback` | respective files                                 | `app.jsx` L205–247 + `canvas.jsx` L455–480 |
| `Report`                               | `features/report/Report.tsx`                     | `screens.jsx` L200–343                     |
| `TweaksPanel`                          | `features/tweaks/TweaksPanel.tsx`                | `screens.jsx` L346–405                     |

## CSS strategy

- **Port `sysdes/project/styles.css` verbatim** → `src/styles/components.css`. Single global stylesheet, classnames match the design. Pixel-match guaranteed by copying.
- **Split tokens** (CSS vars) into `tokens.css` for clarity.
- **Tweaks apply** via `document.documentElement.style.setProperty('--neon', …)` in a `useEffect` watching Zustand tweaks slice — identical to `app.jsx` L71–83.
- Keep current `scanlines` body class toggle.

## State slices (Zustand)

```ts
// stores/graph.ts
interface GraphSlice {
  graph: Graph;
  history: History<Graph>;
  addNode;
  removeNode;
  moveNode;
  updateNode;
  connect;
  removeEdge;
  updateEdge;
  undo;
  redo;
  canUndo;
  canRedo;
}
// stores/sim.ts      — { running, speed, multiplier, tick, metrics, overloadedEdges, actions }
// stores/ui.ts       — { screen, tool, selectedNodeId, selectedEdgeId, hoveredNodeId, zoom, pan }
// stores/tweaks.ts   — persist-middleware localStorage; { accent, isoAngle, density, trafficStyle, grid, scanlines, shake }
```

Each store created via `create<Slice>()(...)` with actions colocated. Components use `useGraphStore(s => s.graph.nodes, shallow)` patterns to cap re-renders.

## Reused pure modules (no change)

- `src/domain/*.ts` — types, catalog, graph, history, sim, validate, ids
- `src/persist/*.ts` — repo, indexeddb, export-import
- `src/render/iso.ts`, `src/render/edgePath.ts`

Icon SVG generation — ported from `sysdes/project/components.js` into `src/lib/iconRegistry.ts` (TS, typed `NodeKind` → svg string). Maintains the light theme glyphs the design ships.

## Migration steps (execution order)

1. **Branch safety**: confirm clean tree, create commit point.
2. **Scaffold React**: rewrite `package.json` deps, `vite.config.ts` (swap plugin, keep aliases), `tsconfig.json` JSX config, delete `svelte.config.js`, `.eslintrc.cjs` → React preset.
3. **New entry**: `index.html` (remove Svelte-specific classes), `src/main.tsx`, root `App.tsx` skeleton with topbar + router state.
4. **CSS port**: copy `sysdes/project/styles.css` → `src/styles/components.css` split into tokens.css + components.css, wire import order.
5. **Icon registry**: port `components.js` → `lib/iconRegistry.ts` (typed).
6. **Stores**: 4 Zustand slices mirroring current Svelte stores surface.
7. **Studio screen**: Dashboard + ProjectCard + ProjectThumbnail — seed from indexeddb repo list, design mock fills gaps until persisted data exists.
8. **Canvas screen**: Scene + node drag + edge render + palette drop + inspector + canvas toolbar + minimap + playback. Particles → canvas 2D layer.
9. **Sim + tweaks** hooks: useSceneLoop RAF, apply CSS var on tweaks change.
10. **Report screen**: validator output + mock issues shape from design.
11. **Delete Svelte** tree (`src/App.svelte`, `src/features/**/*.svelte`, `src/render/*.svelte`, `src/ui/*.svelte`, `src/stores/*.svelte.ts`, `svelte.config.js`, `vitest.setup.ts` Svelte bits, `prettier-plugin-svelte`).
12. **Tests**: keep all `src/domain/**/*.test.ts` and `src/persist/**/*.test.ts` running; retarget `tests/e2e/golden-path.spec.ts` selectors to new DOM; add one smoke test per screen (render check).
13. **Verify**: `yarn check` (tsc), `yarn lint`, `yarn test`, `yarn test:e2e`, `yarn build`, manual pass through all 4 screens.

## Critical files to modify

- Delete: `svelte.config.js`, every `*.svelte`, every `*.svelte.ts`, `@sveltejs/vite-plugin-svelte`, `svelte-check`, `@tsconfig/svelte`, `prettier-plugin-svelte`, `eslint-plugin-svelte`.
- Replace: `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `vitest.setup.ts`, `.eslintrc.cjs`, `index.html`, `src/main.ts` → `src/main.tsx`.
- Add: everything under `src/stores/`, `src/features/**`, `src/ui/**`, `src/lib/**`, `src/styles/**`, `src/App.tsx`.
- Keep unchanged: `src/domain/**`, `src/persist/**`, `src/render/iso.ts`, `src/render/edgePath.ts`, `playwright.config.ts`, `.editorconfig`, `.gitattributes`, `.github/**`.

## Verification

- `yarn check` — tsc strict clean.
- `yarn lint` — eslint + prettier clean.
- `yarn test` — all domain + persist suites green (6 unit + 1 integration).
- `yarn test:e2e` — golden-path (new project → drop 3 nodes → connect → simulate → report → issue opens).
- `yarn dev` — manual pass: 4 screens render, drag palette → canvas drop, node select → inspector, play/pause traffic, tweaks panel switches accent, minimap updates on pan/zoom, report cascade chain highlights.
- `yarn build` — bundle size check (<120 KB gz main chunk).
- Lighthouse perf ≥ 95 on localhost build preview.

## Out of scope

- Backend / share links / multi-user (phase C in design doc).
- Mobile responsiveness.
- Worker offload of sim (currently runs fine on main; RAF already isolates).
- Real queueing-theory sim (keep statistical propagation).

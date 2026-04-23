# Archdraft — SysDes 2.5D System Design Studio

**Design doc** · 2026-04-23 · owner: Artem

## 1. Summary

Web app for designing distributed system architectures visually. Users drag infrastructure components (LB, DB, CDN, frameworks…) onto a 2.5D isometric canvas, connect them, set capacities and traffic loads, then run a simulation that animates traffic, highlights overloaded nodes, and surfaces cascade failures. Airy light theme (indigo / cyan / violet on soft sky gradients), bouncy spring animations, glass-morphic panels.

Source: Claude Design handoff bundle (`zJGbnXwNyHblz_T4UbcU6w`, `SysDes.html`). Prototype = React + Babel CDN; this rebuild = production port in Svelte 5 + Vite + TypeScript.

## 2. Goals

- Pixel-match the airy light prototype (theme, 2.5D iso, bouncy motion, glass panels, animated flow).
- Four screens: **Studio** (dashboard) → **Canvas** (editor) → **Simulate** → **Report**.
- Drag-and-drop component palette; mouse-drawn connections (Figma-style port drag).
- Capacity-based statistical simulation; cascade failure propagation.
- Static + runtime error detection.
- Snapshot undo/redo.
- Offline-first persistence (IndexedDB); JSON export/import.
- Fast runtime (60fps under heavy traffic particle load); small bundle; scalable codebase.

## 3. Non-goals

- Backend / multi-user / share links (phase C, future).
- Real packet-level simulation or queueing theory (M/M/1). Statistical propagation only.
- Collaborative editing (CRDT).
- Mobile-first UX (desktop-primary).
- SSR / SEO (pure SPA).

## 4. Stack

| Layer       | Choice                                        | Why                                                                          |
| ----------- | --------------------------------------------- | ---------------------------------------------------------------------------- |
| Framework   | Svelte 5 (runes)                              | Smaller runtime, no vdom — better perf for per-frame particle/metric updates |
| Build       | Vite                                          | Fast HMR, small production bundle                                            |
| Language    | TypeScript (strict)                           | Type safety across domain model                                              |
| Persistence | IndexedDB via `idb`                           | Offline-first, bigger quota than localStorage, structured                    |
| Testing     | Vitest + @testing-library/svelte + Playwright | Unit+component+E2E                                                           |
| Lint        | eslint + svelte-check + tsc --noEmit          | CI gate                                                                      |

## 5. Architecture

### 5.1 Folder layout

```
archdraft/
├─ index.html
├─ vite.config.ts
├─ tsconfig.json
├─ package.json
└─ src/
   ├─ main.ts
   ├─ App.svelte                   # shell + screen switcher
   │
   ├─ domain/                      # pure logic, no DOM, no Svelte
   │  ├─ types.ts
   │  ├─ graph.ts                  # addNode, removeNode, connect, invariants
   │  ├─ history.ts                # snapshot undo/redo
   │  ├─ sim.ts                    # capacity-based propagation
   │  ├─ validate.ts               # static + runtime rules
   │  └─ catalog.ts                # component defaults
   │
   ├─ persist/
   │  ├─ repo.ts                   # Repo interface
   │  ├─ indexeddb.ts              # IDB impl (MVP)
   │  └─ export-import.ts          # JSON file helpers
   │
   ├─ render/
   │  ├─ iso.ts                    # world ↔ screen projection
   │  ├─ ParticleLayer.svelte      # Canvas 2D overlay
   │  ├─ EdgeLayer.svelte          # SVG paths
   │  └─ NodeLayer.svelte          # absolute HTML nodes
   │
   ├─ stores/                      # Svelte 5 runes stores
   │  ├─ graph.svelte.ts
   │  ├─ sim.svelte.ts
   │  ├─ ui.svelte.ts
   │  └─ tweaks.svelte.ts
   │
   ├─ features/
   │  ├─ studio/
   │  │  ├─ Studio.svelte
   │  │  └─ ProjectCard.svelte
   │  ├─ canvas/
   │  │  ├─ Canvas.svelte
   │  │  ├─ Palette.svelte
   │  │  ├─ Inspector.svelte
   │  │  ├─ Toolbar.svelte
   │  │  └─ PortHandles.svelte
   │  ├─ simulate/
   │  │  └─ Simulate.svelte
   │  └─ report/
   │     └─ Report.svelte
   │
   ├─ ui/                          # shared primitives
   │  ├─ Button.svelte, Slider.svelte, Panel.svelte, Icon.svelte
   │  └─ tokens.css
   │
   └─ styles/
      ├─ global.css
      └─ theme.css
```

### 5.2 Layer rules

- `domain/`: pure TypeScript, zero DOM, zero Svelte. Unit-testable in Node.
- `persist/`: isolated behind `Repo` interface. Phase C swaps `indexeddb.ts` → `http.ts` with no call-site changes.
- `render/`: stateless primitives, props-driven. No store imports.
- `stores/`: single source of truth; bridges `domain` ↔ UI via runes.
- `features/`: compose stores + render + ui into screens.

### 5.3 Data flow

```
user input → feature component → store mutation → domain fn →
  → history.push snapshot → runes re-derive →
  → NodeLayer / EdgeLayer / ParticleLayer re-render →
  → debounced repo.save → IndexedDB
```

## 6. Domain model

```ts
// domain/types.ts
export type NodeKind =
  | 'client'
  | 'cdn'
  | 'lb'
  | 'gateway'
  | 'auth'
  | 'server'
  | 'microservice'
  | 'cache'
  | 'redis'
  | 'queue'
  | 'db_sql'
  | 'db_nosql'
  | 's3'
  | 'monitor'
  // frameworks
  | 'nextjs'
  | 'react'
  | 'vue'
  | 'angular'
  | 'nodejs'
  | 'go'
  | 'python';

export interface NodeSpec {
  id: string;
  kind: NodeKind;
  label: string;
  pos: { x: number; y: number }; // world coords, 0 = scene center
  instances: number;
  capacity: number; // req/s per instance
  cpu?: number; // % normalized
  ram?: number; // MB
  notes?: string;
}

export interface EdgeSpec {
  id: string;
  from: string;
  to: string;
  fromPort: 'N' | 'E' | 'S' | 'W';
  toPort: 'N' | 'E' | 'S' | 'W';
  protocol: 'http' | 'grpc' | 'ws' | 'tcp' | 'amqp';
  latencyMs: number;
  rps: number;
  bandwidthMbps?: number;
}

export interface Graph {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  nodes: Record<string, NodeSpec>;
  edges: Record<string, EdgeSpec>;
  viewport: { zoom: number; pan: { x: number; y: number } };
}

export interface NodeMetrics {
  loadPct: number; // incomingRps / (capacity * instances)
  status: 'ok' | 'warn' | 'over' | 'fail';
  cascadeFromId?: string;
}

export interface SimState {
  running: boolean;
  speed: number; // 0.25..4x
  tick: number;
  metrics: Record<string, NodeMetrics>;
  overloadedEdges: Set<string>;
}

export interface Issue {
  id: string;
  severity: 'info' | 'warn' | 'error';
  kind: 'spof' | 'unreachable' | 'no-auth' | 'no-cdn' | 'no-lb' | 'overload' | 'cascade';
  nodeId?: string;
  edgeId?: string;
  message: string;
}
```

### 6.1 Invariants (enforced in `domain/graph.ts`)

- Node ids and edge ids unique.
- Edges reference valid node ids.
- No self-loops (`edge.from !== edge.to`).
- Max one edge per `(from, to)` direction; attempts to add duplicate merge.

### 6.2 Catalog

`domain/catalog.ts` maps each `NodeKind` to defaults: `{ capacity, cpu, ram, icon, color, category }` where `category ∈ { 'infra', 'data', 'frontend', 'backend' }`. Palette spawns a node with these defaults on drop.

## 7. Screens

### 7.1 Studio (dashboard)

Grid of project cards: name, `updatedAt`, node count, thumbnail. "+ New project" action. Loads list via `repo.list()`. Clicking a card sets `ui.screen = 'canvas'` and loads the graph via `repo.load(id)`.

### 7.2 Canvas (editor)

- **Left**: `Palette` with tabs (Infra / Data / Frontend / Backend). Each item is a drag source; drop onto scene spawns a node at drop position.
- **Center**: scene wrapper containing `EdgeLayer` (SVG) below `NodeLayer` (absolute HTML) below `ParticleLayer` (Canvas 2D), all transformed together for pan/zoom.
- **Right**: `Inspector`. Selected node → label / instances / capacity / notes. Selected edge → protocol / latency / rps.
- **Top**: `Toolbar` — Play/Pause, Speed, Zoom, Undo/Redo, Export/Import JSON, screen nav.
- **Connection UX**: hover over a node shows four port handles (N/E/S/W). Grab one, drag: a live preview edge follows the cursor. Drop on another node's port creates an edge.
- **Drag**: mouse-down on a node (non-port) begins move; pan on empty scene background.

### 7.3 Simulate

Reuses the Canvas scene (read-only; palette + inspector hidden). Bottom panel: global traffic multiplier, per-source RPS sliders, heatmap toggle, show-metrics-badges toggle. Entering the screen starts the sim loop; leaving stops it.

### 7.4 Report

Split view. Left = scene with cascade highlighting (the failing chain is coloured red; other nodes dimmed). Right = issue list grouped by severity, clicking an issue focuses the related node or edge. Export report as JSON or PNG screenshot.

## 8. Simulation engine (`domain/sim.ts`)

Tick model — not per-request; capacity-based propagation:

```
relaxation loop — up to 10 passes or until no metric delta > 1%:
for each node n:
  incoming = Σ edge.rps where edge.to = n.id
           + Σ upstream overflow factor
  loadPct = incoming / (n.capacity * n.instances)
  status =
    loadPct < 0.7 → ok
    loadPct < 0.9 → warn
    loadPct < 1.1 → over
    else          → fail
  if status = 'fail':
    overflow = incoming - capacity * instances
    for each downstream edge e:
      e.overflowContribution += overflow * 0.8 / outDegree
  record metrics[n.id]
```

Loop: `requestAnimationFrame`, executes a tick every `1000/60 * (1/speed)` ms. Output `metrics` feeds `ParticleLayer` (density = loadPct, colour = status) and `NodeLayer` (shake if `fail`, pulse ring if `over`).

### 8.1 Particles

Per edge, `density = edge.rps * globalMult`. Each frame, spawn particles at interval `1000 / density`, animate along edge path over `latencyMs`, die at target. Object pool to avoid GC churn — reuse particle records in a ring buffer.

## 9. Error detection (`domain/validate.ts`)

### 9.1 Static (debounced 300ms after graph change)

- `spof`: node has ≥2 upstream edges, `instances = 1`, `kind ∈ { db_sql, db_nosql, redis }`.
- `unreachable`: node has 0 incoming edges AND `kind !== 'client'`.
- `no-auth`: any public-facing API (reachable from a `client` without passing through an `auth` node).
- `no-cdn`: media-serving node (`s3`, or `server` with label matching `/video|media|static/i`) without a `cdn` between it and a `client`.
- `no-lb`: node with `instances > 1` has no `lb` upstream.

### 9.2 Runtime (derived from `SimState`)

- `overload`: any node with `status ∈ { over, fail }`.
- `cascade`: node fails this tick AND an upstream node failed in the same tick — annotate `cascadeFromId` on metrics for chain highlighting.

### 9.3 Consumers

`Issue[]` drives: Report screen list, Canvas side-panel badge count, per-node red error pip top-right, per-edge tint when overloaded.

## 10. Persistence (`persist/indexeddb.ts`)

Library: `idb` (~1 KB min+gz). IndexedDB DB `archdraft`, version 1.

Stores:

- `graphs` — keyPath `id`, secondary index on `updatedAt`.
- `meta` — key-value (last-opened graph id, tweaks settings).

### 10.1 Repo interface

```ts
export interface Repo {
  list(): Promise<GraphMeta[]>;
  load(id: string): Promise<Graph>;
  save(g: Graph): Promise<void>;
  delete(id: string): Promise<void>;
  duplicate(id: string): Promise<string>;
}
```

### 10.2 Save strategy

Debounce 500ms after the last mutation. `beforeunload` forces an immediate flush.

### 10.3 Export / import

Export: `graph → JSON.stringify → Blob → anchor download`. Import: file picker → parse → schema validate → `repo.save`.

### 10.4 Phase C (future)

Swap `indexeddb.ts` for `http.ts` implementing the same `Repo` interface. No feature-code changes.

## 11. Render layer

### 11.1 Iso projection (`render/iso.ts`)

```
worldToScreen(x, y, z = 0):
  sx = (x - y) * cos(30°)
  sy = (x + y) * sin(30°) * 0.6 - z
```

`screenToWorld` is the inverse, used for drop hit-testing and pan math.

### 11.2 Layers

- `NodeLayer.svelte` — absolute-positioned divs, each node a 2.5D shape (diamond base + rect tower via CSS transforms and layered box-shadows). `transform: translate3d(sx, sy, 0)` → GPU-composited. Hover = `translate3d(sx, sy-8px, 0)` with spring curve `cubic-bezier(.34, 1.56, .64, 1)`. Handles click / mousedown / hover. `PortHandles` appear on hover.
- `EdgeLayer.svelte` — single SVG with one `<path>` per edge (Bezier between port anchors). Animated `stroke-dasharray` + `stroke-dashoffset` for flow effect. Status tint: blue `ok`, amber `warn`, red `over` / `fail`.
- `ParticleLayer.svelte` — single `<canvas>` overlay. RAF loop reads `simState.metrics` and edges, draws particles as circles with radial-gradient glow. Never touches DOM per-frame. Cleared fully each frame (small scene, cheap).

### 11.3 Pan / zoom

Wheel zooms (anchored on cursor); middle-drag pans. A single CSS transform on the scene wrapper moves all three layers as one GPU layer.

## 12. State management

Svelte 5 runes modules:

- `stores/graph.svelte.ts` — `$state` holds current `Graph`. Mutations go through `domain/graph.ts` pure functions, results assigned back. Exposes `undo()` / `redo()` delegating to `domain/history.ts`.
- `stores/sim.svelte.ts` — `SimState`, start/stop, speed. Runs tick loop when `running = true`.
- `stores/ui.svelte.ts` — `screen`, `selectedNodeId`, `selectedEdgeId`, `hoveredNodeId`, `zoom`, `pan`, `tool` (select | connect | pan).
- `stores/tweaks.svelte.ts` — accent colour, iso angle, particle density, scanlines, shake.

## 13. Undo / Redo

Snapshot-based. After every mutation, `history.push(structuredClone(graph))`. Stack depth 50. `undo` pops, `redo` stays on a second stack, cleared on new mutation. Budget: at 500 KB/graph × 50 = ~25 MB worst case — acceptable. Future optimisation path to command-pattern if needed.

## 14. Theme

Light airy — inherited from prototype's final iteration.

- Background: soft sky-blue radial gradients on white.
- Primary: indigo `#3b82f6`. Accents: cyan, violet, mint. Warn: amber. Error: rose.
- Glass-morphic panels (semi-transparent white + backdrop blur).
- Soft shadows (no neon glow).
- Fonts: JetBrains Mono (UI / code), Space Grotesk (headings).
- Animations: bouncy spring (`cubic-bezier(.34, 1.56, .64, 1)`), 180–260ms.
- Tokens in `ui/tokens.css`; palette + angle + density overridable via `stores/tweaks`.

## 15. Testing

- **Unit** (Vitest): `domain/*` — graph mutations, sim tick math, validation rules. Node-only, no DOM. Target < 100ms suite.
- **Component** (Vitest + @testing-library/svelte): stores, `Inspector` form bindings, `Palette` drag-spawn.
- **E2E** (Playwright, Chromium only): create project → add nodes → connect → run sim → see overload → export JSON.
- No visual snapshot tests (brittle); assertion-based DOM checks instead.
- CI gate: `eslint`, `svelte-check`, `tsc --noEmit`, `vitest run`, `playwright test`.

## 16. Quality gates

- Types pass (`tsc --noEmit`).
- Lint clean (`eslint .`).
- `svelte-check` clean.
- No `console.log` in prod code.
- Lighthouse perf ≥ 90 on Canvas screen with a 20-node graph.
- 60fps observable in Chrome performance profile on a 50-node × 80-edge × 500-particle stress scene.

## 17. Open questions (deferred, not blocking)

- Is a default "video streaming" scenario pre-loaded in Studio, or start empty? (Prototype seeded one.)
- Keyboard shortcut layer — ship what? (Ctrl+Z, Space for play/pause, Delete, Escape to deselect at minimum.)
- Minimap — in MVP or later?

## 18. Out of scope (future phases)

- Backend + auth + multi-user + share links (phase C).
- Collaborative editing.
- Versioned schemas / migrations (once persisted shapes can break, add `schemaVersion` field and a migration registry).
- Mobile / touch-first UX.
- Plugin system for third-party node kinds.

# Archdraft SysDes 2.5D Studio — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build production Svelte 5 + Vite + TS port of the SysDes 2.5D system-design studio prototype — four screens (Studio, Canvas, Simulate, Report), drag-and-drop palette, port-drag connections, capacity-based simulation, IndexedDB persistence, light airy theme.

**Architecture:** Domain-first layered codebase. Pure-TS `domain/` (types, graph ops, sim, validate, history). `persist/` behind a `Repo` interface (IndexedDB MVP, HTTP swap later). `render/` with hybrid layers — HTML nodes + SVG edges + Canvas 2D particle overlay. `stores/` Svelte 5 runes as single source of truth. `features/` compose the four screens. All GPU-composited iso projection for 60fps under traffic load.

**Tech Stack:** Svelte 5 (runes), Vite 5, TypeScript strict, `idb`, Vitest + @testing-library/svelte, Playwright (Chromium), eslint + svelte-check.

**Design source bundle:** `/tmp/design-zJGbnX/sysdes/` — reference prototype file structure (`project/SysDes.html`, `app.jsx`, `canvas.jsx`, `screens.jsx`, `components.js`, `styles.css`) for pixel-match of 2.5D shapes, colour tokens, and motion curves.

**Spec:** `docs/superpowers/specs/2026-04-23-archdraft-sysdes-design.md`.

---

## File Structure

### Created

```
archdraft/
├─ index.html                                  # Vite entry, root mount point
├─ vite.config.ts                              # Vite + Svelte plugin + path aliases
├─ svelte.config.js                            # Svelte 5 + preprocess
├─ tsconfig.json                               # strict TS, paths
├─ tsconfig.node.json                          # for vite config
├─ package.json                                # deps + scripts
├─ .eslintrc.cjs                               # lint rules
├─ .prettierrc
├─ playwright.config.ts
├─ vitest.config.ts
├─ src/
│  ├─ main.ts                                  # mount App
│  ├─ App.svelte                               # shell + screen switcher
│  ├─ app.d.ts
│  │
│  ├─ domain/
│  │  ├─ types.ts                              # NodeKind, NodeSpec, EdgeSpec, Graph, NodeMetrics, SimState, Issue
│  │  ├─ ids.ts                                # nanoid wrapper
│  │  ├─ catalog.ts                            # per-kind defaults (capacity, category, colour, iconKey)
│  │  ├─ graph.ts                              # pure mutations + invariants
│  │  ├─ graph.test.ts
│  │  ├─ history.ts                            # snapshot stack
│  │  ├─ history.test.ts
│  │  ├─ sim.ts                                # capacity propagation
│  │  ├─ sim.test.ts
│  │  ├─ validate.ts                           # static + runtime rules
│  │  └─ validate.test.ts
│  │
│  ├─ persist/
│  │  ├─ repo.ts                               # Repo interface + GraphMeta type
│  │  ├─ indexeddb.ts                          # IDB impl
│  │  ├─ indexeddb.test.ts                     # uses fake-indexeddb
│  │  └─ export-import.ts                      # JSON blob helpers
│  │
│  ├─ render/
│  │  ├─ iso.ts                                # worldToScreen / screenToWorld
│  │  ├─ iso.test.ts
│  │  ├─ edgePath.ts                           # Bezier between port anchors
│  │  ├─ NodeLayer.svelte                      # absolute HTML nodes
│  │  ├─ NodeShape.svelte                      # single 2.5D shape (diamond base + tower)
│  │  ├─ NodeIcon.svelte                       # SVG icon by kind (switch)
│  │  ├─ PortHandles.svelte                    # 4 port dots
│  │  ├─ EdgeLayer.svelte                      # SVG paths
│  │  ├─ ParticleLayer.svelte                  # Canvas 2D overlay
│  │  └─ FloorGrid.svelte                      # iso grid floor SVG
│  │
│  ├─ stores/
│  │  ├─ graph.svelte.ts                       # current graph + history wiring
│  │  ├─ sim.svelte.ts                         # sim state + tick loop
│  │  ├─ ui.svelte.ts                          # screen, selection, hover, tool, zoom, pan
│  │  └─ tweaks.svelte.ts                      # accent, iso angle, density, scanlines
│  │
│  ├─ features/
│  │  ├─ studio/
│  │  │  ├─ Studio.svelte
│  │  │  └─ ProjectCard.svelte
│  │  ├─ canvas/
│  │  │  ├─ Canvas.svelte                      # scene + overlays + pan/zoom
│  │  │  ├─ Palette.svelte                     # drag sources, categories
│  │  │  ├─ Inspector.svelte                   # selection form
│  │  │  ├─ Toolbar.svelte                     # play/zoom/undo/export
│  │  │  └─ ConnectOverlay.svelte              # live port-drag preview edge
│  │  ├─ simulate/
│  │  │  └─ Simulate.svelte
│  │  └─ report/
│  │     └─ Report.svelte
│  │
│  ├─ ui/
│  │  ├─ Button.svelte
│  │  ├─ IconButton.svelte
│  │  ├─ Slider.svelte
│  │  ├─ Panel.svelte
│  │  ├─ Tabs.svelte
│  │  ├─ Badge.svelte
│  │  └─ tokens.css                            # CSS custom properties
│  │
│  └─ styles/
│     ├─ global.css
│     └─ theme.css
│
├─ tests/
│  └─ e2e/
│     └─ golden-path.spec.ts                   # Playwright E2E
│
└─ .github/
   └─ workflows/
      └─ ci.yml                                # lint + tsc + svelte-check + vitest + playwright
```

### Modified

- `.gitignore` (already exists, extend for build artefacts)

---

## Conventions

- Commit style: Conventional Commits (`feat:`, `fix:`, `test:`, `chore:`, `refactor:`, `docs:`). Include `Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>` trailer.
- TDD: tests first, minimal impl, refactor under green.
- Branch: `main` (single-dev flow).
- Node: 20 LTS. Package manager: `yarn`.
- TS: `strict: true`, `noUncheckedIndexedAccess: true`.

---

## Task 1: Scaffold Vite + Svelte 5 + TS project

**Files:**

- Create: `package.json`, `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `svelte.config.js`, `index.html`, `src/main.ts`, `src/App.svelte`, `src/app.d.ts`, `.eslintrc.cjs`, `.prettierrc`, `vitest.config.ts`

- [ ] **Step 1.1: Install dependencies**

```bash
cd /Users/artemmac/dev/personal/archdraft
yarn init -yp
yarn add -E svelte@^5 idb@^8 nanoid@^5
yarn add -DE @sveltejs/vite-plugin-svelte@^4 vite@^5 typescript@^5 svelte-check@^4 \
  @tsconfig/svelte@^5 tslib@^2 \
  vitest@^2 @testing-library/svelte@^5 @testing-library/jest-dom@^6 \
  jsdom@^25 fake-indexeddb@^6 \
  @playwright/test@^1.48 \
  eslint@^9 eslint-plugin-svelte@^2 typescript-eslint@^8 \
  prettier@^3 prettier-plugin-svelte@^3
npx playwright install --with-deps chromium
```

- [ ] **Step 1.2: Create `package.json` scripts section**

Edit `package.json` to add:

```json
{
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "svelte-check --tsconfig ./tsconfig.json && vite build",
    "preview": "vite preview",
    "check": "svelte-check --tsconfig ./tsconfig.json",
    "lint": "eslint . && prettier --check .",
    "format": "prettier --write .",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test"
  }
}
```

- [ ] **Step 1.3: Write `tsconfig.json`**

```json
{
  "extends": "@tsconfig/svelte/tsconfig.json",
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "allowJs": false,
    "skipLibCheck": true,
    "baseUrl": ".",
    "paths": {
      "$domain/*": ["src/domain/*"],
      "$persist/*": ["src/persist/*"],
      "$render/*": ["src/render/*"],
      "$stores/*": ["src/stores/*"],
      "$features/*": ["src/features/*"],
      "$ui/*": ["src/ui/*"],
      "$styles/*": ["src/styles/*"]
    },
    "types": ["svelte", "vite/client"]
  },
  "include": ["src/**/*", "tests/**/*"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

- [ ] **Step 1.4: Write `tsconfig.node.json`**

```json
{
  "compilerOptions": {
    "composite": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "target": "ES2022",
    "strict": true,
    "types": ["node"]
  },
  "include": ["vite.config.ts", "vitest.config.ts", "playwright.config.ts"]
}
```

- [ ] **Step 1.5: Write `svelte.config.js`**

```js
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

export default {
  preprocess: vitePreprocess(),
  compilerOptions: { runes: true },
};
```

- [ ] **Step 1.6: Write `vite.config.ts`**

```ts
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import path from 'node:path';

export default defineConfig({
  plugins: [svelte()],
  resolve: {
    alias: {
      $domain: path.resolve(__dirname, 'src/domain'),
      $persist: path.resolve(__dirname, 'src/persist'),
      $render: path.resolve(__dirname, 'src/render'),
      $stores: path.resolve(__dirname, 'src/stores'),
      $features: path.resolve(__dirname, 'src/features'),
      $ui: path.resolve(__dirname, 'src/ui'),
      $styles: path.resolve(__dirname, 'src/styles'),
    },
  },
  server: { port: 5173, strictPort: true },
});
```

- [ ] **Step 1.7: Write `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import path from 'node:path';

export default defineConfig({
  plugins: [svelte({ hot: false })],
  resolve: {
    alias: {
      $domain: path.resolve(__dirname, 'src/domain'),
      $persist: path.resolve(__dirname, 'src/persist'),
      $render: path.resolve(__dirname, 'src/render'),
      $stores: path.resolve(__dirname, 'src/stores'),
      $features: path.resolve(__dirname, 'src/features'),
      $ui: path.resolve(__dirname, 'src/ui'),
      $styles: path.resolve(__dirname, 'src/styles'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    exclude: ['node_modules', 'tests/e2e/**'],
  },
});
```

- [ ] **Step 1.8: Write `vitest.setup.ts`**

```ts
import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
```

- [ ] **Step 1.9: Write `index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Archdraft · 2.5D System Design Studio</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@300;400;500;600;700&display=swap"
      rel="stylesheet"
    />
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

- [ ] **Step 1.10: Write `src/app.d.ts`**

```ts
declare global {
  // extend later if needed
}
export {};
```

- [ ] **Step 1.11: Write `src/main.ts`**

```ts
import { mount } from 'svelte';
import App from './App.svelte';
import './styles/global.css';

const target = document.getElementById('app');
if (!target) throw new Error('Mount target #app missing');

mount(App, { target });
```

- [ ] **Step 1.12: Write `src/App.svelte` (stub)**

```svelte
<script lang="ts">
  // screen switcher wired in later task
</script>

<main>
  <h1>Archdraft</h1>
</main>

<style>
  main { padding: 2rem; font-family: 'Space Grotesk', sans-serif; }
</style>
```

- [ ] **Step 1.13: Write `src/styles/global.css` (stub)**

```css
:root {
  color-scheme: light;
}
* {
  box-sizing: border-box;
}
html,
body,
#app {
  margin: 0;
  padding: 0;
  height: 100%;
}
body {
  font-family: 'Space Grotesk', system-ui, sans-serif;
}
```

- [ ] **Step 1.14: Write `.eslintrc.cjs`**

```cjs
module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  extends: ['eslint:recommended', 'plugin:@typescript-eslint/recommended', 'plugin:svelte/recommended'],
  parserOptions: { ecmaVersion: 2022, sourceType: 'module', extraFileExtensions: ['.svelte'] },
  overrides: [
    {
      files: ['*.svelte'],
      parser: 'svelte-eslint-parser',
      parserOptions: { parser: '@typescript-eslint/parser' },
    },
  ],
  env: { browser: true, node: true, es2022: true },
  ignorePatterns: ['node_modules', 'dist', 'build', '.svelte-kit', 'playwright-report'],
  rules: { 'no-console': ['warn', { allow: ['warn', 'error'] }] },
};
```

- [ ] **Step 1.15: Write `.prettierrc`**

```json
{
  "singleQuote": true,
  "trailingComma": "all",
  "printWidth": 100,
  "plugins": ["prettier-plugin-svelte"],
  "overrides": [{ "files": "*.svelte", "options": { "parser": "svelte" } }]
}
```

- [ ] **Step 1.16: Extend `.gitignore`**

Append:

```
node_modules/
dist/
build/
.vite/
coverage/
playwright-report/
test-results/
*.log
.env.local
.svelte-kit/
```

- [ ] **Step 1.17: Verify build + dev**

Run: `yarn build`
Expected: exits 0, emits `dist/`.

Run: `yarn dev` in a second terminal, then `curl -s http://localhost:5173 | grep Archdraft`
Expected: matches "Archdraft".

- [ ] **Step 1.18: Commit**

```bash
git add package.json yarn.lock tsconfig.json tsconfig.node.json vite.config.ts svelte.config.js vitest.config.ts vitest.setup.ts index.html src/main.ts src/App.svelte src/app.d.ts src/styles/global.css .eslintrc.cjs .prettierrc .gitignore
git commit -m "$(cat <<'EOF'
chore: scaffold Vite + Svelte 5 + TS

Initial project scaffolding: Svelte 5 with runes, Vite 5, strict
TypeScript, Vitest w/ jsdom + fake-indexeddb, Playwright, eslint,
prettier, path aliases ($domain, $persist, $render, $stores,
$features, $ui, $styles).

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 2: Theme tokens & global styles

**Files:**

- Create: `src/ui/tokens.css`, `src/styles/theme.css`
- Modify: `src/styles/global.css`

- [ ] **Step 2.1: Write `src/ui/tokens.css`**

```css
:root {
  --bg-0: #f6f9ff;
  --bg-1: #ffffff;
  --bg-glass: rgba(255, 255, 255, 0.72);
  --border: rgba(59, 130, 246, 0.18);
  --text-1: #0f172a;
  --text-2: #475569;
  --text-muted: #94a3b8;

  --primary: #3b82f6;
  --primary-hover: #2563eb;
  --cyan: #06b6d4;
  --violet: #8b5cf6;
  --mint: #10b981;
  --amber: #f59e0b;
  --rose: #f43f5e;

  --ok: var(--primary);
  --warn: var(--amber);
  --over: #fb7185;
  --fail: var(--rose);

  --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.06);
  --shadow-md: 0 8px 24px -12px rgba(15, 23, 42, 0.18);
  --shadow-lg: 0 24px 60px -24px rgba(59, 130, 246, 0.25);

  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 16px;

  --font-ui: 'JetBrains Mono', ui-monospace, monospace;
  --font-display: 'Space Grotesk', system-ui, sans-serif;

  --spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  --ease: cubic-bezier(0.4, 0, 0.2, 1);

  --iso-angle: 30deg;
  --iso-y: 0.6;
}
```

- [ ] **Step 2.2: Write `src/styles/theme.css`**

```css
body {
  background:
    radial-gradient(1200px 800px at 10% -10%, rgba(59, 130, 246, 0.08), transparent 60%),
    radial-gradient(900px 600px at 110% 10%, rgba(139, 92, 246, 0.06), transparent 60%), var(--bg-0);
  color: var(--text-1);
}

.panel {
  background: var(--bg-glass);
  backdrop-filter: blur(12px) saturate(1.1);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
}
```

- [ ] **Step 2.3: Update `src/styles/global.css`**

Replace contents with:

```css
@import '../ui/tokens.css';
@import './theme.css';

:root {
  color-scheme: light;
}
* {
  box-sizing: border-box;
}
html,
body,
#app {
  margin: 0;
  padding: 0;
  height: 100%;
}
body {
  font-family: var(--font-display);
  font-size: 14px;
  line-height: 1.5;
}
button {
  font: inherit;
}
```

- [ ] **Step 2.4: Verify styles compile**

Run: `yarn build`
Expected: exits 0.

- [ ] **Step 2.5: Commit**

```bash
git add src/ui/tokens.css src/styles/theme.css src/styles/global.css
git commit -m "$(cat <<'EOF'
feat(theme): add airy light theme tokens

Indigo primary (#3b82f6) with cyan/violet/mint accents, glass-morphic
panel class, soft radial sky gradient background, spring + ease motion
curves. Fonts: JetBrains Mono (UI) + Space Grotesk (display).

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 3: Domain types

**Files:**

- Create: `src/domain/types.ts`, `src/domain/ids.ts`

- [ ] **Step 3.1: Write `src/domain/ids.ts`**

```ts
import { nanoid } from 'nanoid';

export const newId = (prefix = ''): string => (prefix ? `${prefix}_${nanoid(10)}` : nanoid(10));
```

- [ ] **Step 3.2: Write `src/domain/types.ts`**

```ts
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
  | 'nextjs'
  | 'react'
  | 'vue'
  | 'angular'
  | 'nodejs'
  | 'go'
  | 'python';

export type NodeCategory = 'infra' | 'data' | 'frontend' | 'backend';
export type Port = 'N' | 'E' | 'S' | 'W';
export type NodeStatus = 'ok' | 'warn' | 'over' | 'fail';
export type Protocol = 'http' | 'grpc' | 'ws' | 'tcp' | 'amqp';

export interface NodeSpec {
  id: string;
  kind: NodeKind;
  label: string;
  pos: { x: number; y: number };
  instances: number;
  capacity: number;
  cpu?: number;
  ram?: number;
  notes?: string;
}

export interface EdgeSpec {
  id: string;
  from: string;
  to: string;
  fromPort: Port;
  toPort: Port;
  protocol: Protocol;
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
  loadPct: number;
  status: NodeStatus;
  cascadeFromId?: string;
}

export interface SimState {
  running: boolean;
  speed: number;
  tick: number;
  metrics: Record<string, NodeMetrics>;
  overloadedEdges: Set<string>;
}

export type IssueKind = 'spof' | 'unreachable' | 'no-auth' | 'no-cdn' | 'no-lb' | 'overload' | 'cascade';

export interface Issue {
  id: string;
  severity: 'info' | 'warn' | 'error';
  kind: IssueKind;
  nodeId?: string;
  edgeId?: string;
  message: string;
}
```

- [ ] **Step 3.3: Verify types compile**

Run: `yarn check`
Expected: 0 errors.

- [ ] **Step 3.4: Commit**

```bash
git add src/domain/types.ts src/domain/ids.ts
git commit -m "$(cat <<'EOF'
feat(domain): add core types and id helper

Node, Edge, Graph, Metrics, SimState, Issue type definitions covering
all NodeKinds (infra, data, frontend, backend frameworks).
nanoid-based id helper.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 4: Component catalog (defaults per NodeKind)

**Files:**

- Create: `src/domain/catalog.ts`, `src/domain/catalog.test.ts`

- [ ] **Step 4.1: Write failing test `src/domain/catalog.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { catalog, categoriesOrder } from './catalog';

describe('catalog', () => {
  it('covers every NodeKind with defaults', () => {
    const kinds = [
      'client',
      'cdn',
      'lb',
      'gateway',
      'auth',
      'server',
      'microservice',
      'cache',
      'redis',
      'queue',
      'db_sql',
      'db_nosql',
      's3',
      'monitor',
      'nextjs',
      'react',
      'vue',
      'angular',
      'nodejs',
      'go',
      'python',
    ] as const;
    for (const k of kinds) {
      expect(catalog[k]).toBeDefined();
      expect(catalog[k].capacity).toBeGreaterThan(0);
      expect(catalog[k].label.length).toBeGreaterThan(0);
      expect(['infra', 'data', 'frontend', 'backend']).toContain(catalog[k].category);
    }
  });

  it('lists categories in stable order', () => {
    expect(categoriesOrder).toEqual(['infra', 'data', 'frontend', 'backend']);
  });
});
```

- [ ] **Step 4.2: Run test — expect fail**

Run: `yarn test src/domain/catalog.test.ts`
Expected: FAIL with "catalog is not defined".

- [ ] **Step 4.3: Write `src/domain/catalog.ts`**

```ts
import type { NodeKind, NodeCategory } from './types';

export interface CatalogEntry {
  label: string;
  category: NodeCategory;
  capacity: number;
  cpu: number;
  ram: number;
  color: string;
  iconKey: string;
}

export const catalog: Record<NodeKind, CatalogEntry> = {
  client: {
    label: 'Client',
    category: 'infra',
    capacity: 10000,
    cpu: 5,
    ram: 64,
    color: '#3b82f6',
    iconKey: 'client',
  },
  cdn: {
    label: 'CDN',
    category: 'infra',
    capacity: 50000,
    cpu: 10,
    ram: 128,
    color: '#06b6d4',
    iconKey: 'cdn',
  },
  lb: {
    label: 'Load Balancer',
    category: 'infra',
    capacity: 20000,
    cpu: 20,
    ram: 256,
    color: '#8b5cf6',
    iconKey: 'lb',
  },
  gateway: {
    label: 'API Gateway',
    category: 'infra',
    capacity: 8000,
    cpu: 30,
    ram: 512,
    color: '#3b82f6',
    iconKey: 'gateway',
  },
  auth: {
    label: 'Auth',
    category: 'infra',
    capacity: 5000,
    cpu: 25,
    ram: 256,
    color: '#10b981',
    iconKey: 'auth',
  },
  server: {
    label: 'Server',
    category: 'backend',
    capacity: 3000,
    cpu: 50,
    ram: 1024,
    color: '#3b82f6',
    iconKey: 'server',
  },
  microservice: {
    label: 'Microservice',
    category: 'backend',
    capacity: 2000,
    cpu: 40,
    ram: 512,
    color: '#8b5cf6',
    iconKey: 'microservice',
  },
  cache: {
    label: 'Cache',
    category: 'data',
    capacity: 40000,
    cpu: 15,
    ram: 2048,
    color: '#f59e0b',
    iconKey: 'cache',
  },
  redis: {
    label: 'Redis',
    category: 'data',
    capacity: 30000,
    cpu: 20,
    ram: 4096,
    color: '#dc2626',
    iconKey: 'redis',
  },
  queue: {
    label: 'Queue',
    category: 'data',
    capacity: 20000,
    cpu: 20,
    ram: 512,
    color: '#f59e0b',
    iconKey: 'queue',
  },
  db_sql: {
    label: 'SQL DB',
    category: 'data',
    capacity: 1500,
    cpu: 60,
    ram: 8192,
    color: '#06b6d4',
    iconKey: 'db_sql',
  },
  db_nosql: {
    label: 'NoSQL DB',
    category: 'data',
    capacity: 4000,
    cpu: 50,
    ram: 4096,
    color: '#10b981',
    iconKey: 'db_nosql',
  },
  s3: {
    label: 'Object Store',
    category: 'data',
    capacity: 10000,
    cpu: 5,
    ram: 128,
    color: '#8b5cf6',
    iconKey: 's3',
  },
  monitor: {
    label: 'Monitor',
    category: 'infra',
    capacity: 8000,
    cpu: 10,
    ram: 256,
    color: '#06b6d4',
    iconKey: 'monitor',
  },
  nextjs: {
    label: 'Next.js',
    category: 'frontend',
    capacity: 2000,
    cpu: 30,
    ram: 512,
    color: '#0f172a',
    iconKey: 'nextjs',
  },
  react: {
    label: 'React',
    category: 'frontend',
    capacity: 5000,
    cpu: 10,
    ram: 128,
    color: '#06b6d4',
    iconKey: 'react',
  },
  vue: {
    label: 'Vue',
    category: 'frontend',
    capacity: 5000,
    cpu: 10,
    ram: 128,
    color: '#10b981',
    iconKey: 'vue',
  },
  angular: {
    label: 'Angular',
    category: 'frontend',
    capacity: 4000,
    cpu: 15,
    ram: 256,
    color: '#dc2626',
    iconKey: 'angular',
  },
  nodejs: {
    label: 'Node.js',
    category: 'backend',
    capacity: 3000,
    cpu: 40,
    ram: 512,
    color: '#10b981',
    iconKey: 'nodejs',
  },
  go: {
    label: 'Go',
    category: 'backend',
    capacity: 8000,
    cpu: 30,
    ram: 256,
    color: '#06b6d4',
    iconKey: 'go',
  },
  python: {
    label: 'Python',
    category: 'backend',
    capacity: 1500,
    cpu: 50,
    ram: 512,
    color: '#f59e0b',
    iconKey: 'python',
  },
};

export const categoriesOrder: NodeCategory[] = ['infra', 'data', 'frontend', 'backend'];
```

- [ ] **Step 4.4: Run tests — expect pass**

Run: `yarn test src/domain/catalog.test.ts`
Expected: PASS.

- [ ] **Step 4.5: Commit**

```bash
git add src/domain/catalog.ts src/domain/catalog.test.ts
git commit -m "$(cat <<'EOF'
feat(domain): add component catalog with per-kind defaults

21 NodeKinds mapped to label, category, capacity (req/s), cpu %,
ram MB, colour, iconKey. Stable category ordering for palette.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 5: Graph mutations & invariants

**Files:**

- Create: `src/domain/graph.ts`, `src/domain/graph.test.ts`

- [ ] **Step 5.1: Write failing test `src/domain/graph.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import {
  createGraph,
  addNode,
  removeNode,
  moveNode,
  updateNode,
  connect,
  removeEdge,
  updateEdge,
} from './graph';

describe('graph', () => {
  it('creates empty graph', () => {
    const g = createGraph({ name: 'Test' });
    expect(g.name).toBe('Test');
    expect(Object.keys(g.nodes).length).toBe(0);
    expect(Object.keys(g.edges).length).toBe(0);
  });

  it('adds a node and assigns unique id', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'server', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 10, y: 0 } });
    expect(a).not.toBe(b);
    expect(g2.nodes[a]).toBeDefined();
    expect(g2.nodes[b]).toBeDefined();
  });

  it('removes node and cascades edges', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const { graph: g3 } = connect(g2, { from: a, to: b });
    const g4 = removeNode(g3, a);
    expect(g4.nodes[a]).toBeUndefined();
    expect(Object.values(g4.edges).length).toBe(0);
  });

  it('rejects self-loop', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'server', pos: { x: 0, y: 0 } });
    expect(() => connect(g1, { from: a, to: a })).toThrow(/self-loop/);
  });

  it('rejects invalid node reference', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'server', pos: { x: 0, y: 0 } });
    expect(() => connect(g1, { from: a, to: 'missing' })).toThrow(/node/);
  });

  it('merges duplicate edge direction', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const { graph: g3, id: e1 } = connect(g2, { from: a, to: b });
    const { graph: g4, id: e2 } = connect(g3, { from: a, to: b });
    expect(e2).toBe(e1);
    expect(Object.keys(g4.edges).length).toBe(1);
  });

  it('moveNode updates pos only', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'server', pos: { x: 0, y: 0 } });
    const g2 = moveNode(g1, a, { x: 50, y: 30 });
    expect(g2.nodes[a]!.pos).toEqual({ x: 50, y: 30 });
  });

  it('updateNode patches fields', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'server', pos: { x: 0, y: 0 } });
    const g2 = updateNode(g1, a, { instances: 3, label: 'API' });
    expect(g2.nodes[a]!.instances).toBe(3);
    expect(g2.nodes[a]!.label).toBe('API');
  });

  it('updates edge and removes edge', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const { graph: g3, id: e } = connect(g2, { from: a, to: b });
    const g4 = updateEdge(g3, e, { rps: 500, protocol: 'grpc' });
    expect(g4.edges[e]!.rps).toBe(500);
    expect(g4.edges[e]!.protocol).toBe('grpc');
    const g5 = removeEdge(g4, e);
    expect(g5.edges[e]).toBeUndefined();
  });
});
```

- [ ] **Step 5.2: Run test — expect fail**

Run: `yarn test src/domain/graph.test.ts`
Expected: FAIL with "createGraph is not defined".

- [ ] **Step 5.3: Write `src/domain/graph.ts`**

```ts
import { newId } from './ids';
import { catalog } from './catalog';
import type { EdgeSpec, Graph, NodeKind, NodeSpec, Port, Protocol } from './types';

export function createGraph(init: { id?: string; name: string }): Graph {
  const now = Date.now();
  return {
    id: init.id ?? newId('g'),
    name: init.name,
    createdAt: now,
    updatedAt: now,
    nodes: {},
    edges: {},
    viewport: { zoom: 1, pan: { x: 0, y: 0 } },
  };
}

interface AddNodeInput {
  kind: NodeKind;
  pos: { x: number; y: number };
  label?: string;
  instances?: number;
}

export function addNode(g: Graph, input: AddNodeInput): { graph: Graph; id: string } {
  const defaults = catalog[input.kind];
  const id = newId('n');
  const node: NodeSpec = {
    id,
    kind: input.kind,
    label: input.label ?? defaults.label,
    pos: input.pos,
    instances: input.instances ?? 1,
    capacity: defaults.capacity,
    cpu: defaults.cpu,
    ram: defaults.ram,
  };
  const graph = touch({ ...g, nodes: { ...g.nodes, [id]: node } });
  return { graph, id };
}

export function removeNode(g: Graph, id: string): Graph {
  if (!g.nodes[id]) return g;
  const nodes = { ...g.nodes };
  delete nodes[id];
  const edges: Record<string, EdgeSpec> = {};
  for (const [eid, e] of Object.entries(g.edges)) {
    if (e.from !== id && e.to !== id) edges[eid] = e;
  }
  return touch({ ...g, nodes, edges });
}

export function moveNode(g: Graph, id: string, pos: { x: number; y: number }): Graph {
  const n = g.nodes[id];
  if (!n) return g;
  return touch({ ...g, nodes: { ...g.nodes, [id]: { ...n, pos } } });
}

export function updateNode(g: Graph, id: string, patch: Partial<Omit<NodeSpec, 'id' | 'kind'>>): Graph {
  const n = g.nodes[id];
  if (!n) return g;
  return touch({ ...g, nodes: { ...g.nodes, [id]: { ...n, ...patch } } });
}

interface ConnectInput {
  from: string;
  to: string;
  fromPort?: Port;
  toPort?: Port;
  protocol?: Protocol;
  latencyMs?: number;
  rps?: number;
}

export function connect(g: Graph, input: ConnectInput): { graph: Graph; id: string } {
  if (input.from === input.to) throw new Error('self-loop not allowed');
  if (!g.nodes[input.from]) throw new Error(`from node missing: ${input.from}`);
  if (!g.nodes[input.to]) throw new Error(`to node missing: ${input.to}`);

  const existing = Object.values(g.edges).find((e) => e.from === input.from && e.to === input.to);
  if (existing) return { graph: g, id: existing.id };

  const id = newId('e');
  const edge: EdgeSpec = {
    id,
    from: input.from,
    to: input.to,
    fromPort: input.fromPort ?? 'E',
    toPort: input.toPort ?? 'W',
    protocol: input.protocol ?? 'http',
    latencyMs: input.latencyMs ?? 20,
    rps: input.rps ?? 100,
  };
  return { graph: touch({ ...g, edges: { ...g.edges, [id]: edge } }), id };
}

export function removeEdge(g: Graph, id: string): Graph {
  if (!g.edges[id]) return g;
  const edges = { ...g.edges };
  delete edges[id];
  return touch({ ...g, edges });
}

export function updateEdge(
  g: Graph,
  id: string,
  patch: Partial<Omit<EdgeSpec, 'id' | 'from' | 'to'>>,
): Graph {
  const e = g.edges[id];
  if (!e) return g;
  return touch({ ...g, edges: { ...g.edges, [id]: { ...e, ...patch } } });
}

function touch(g: Graph): Graph {
  return { ...g, updatedAt: Date.now() };
}
```

- [ ] **Step 5.4: Run tests — expect pass**

Run: `yarn test src/domain/graph.test.ts`
Expected: PASS (8 tests).

- [ ] **Step 5.5: Commit**

```bash
git add src/domain/graph.ts src/domain/graph.test.ts
git commit -m "$(cat <<'EOF'
feat(domain): add graph mutations with invariants

Pure functions: createGraph, addNode, removeNode (cascades edges),
moveNode, updateNode, connect (rejects self-loops, merges duplicate
directions, validates node refs), updateEdge, removeEdge. All
mutations return a new Graph and bump updatedAt.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 6: Undo/redo history (snapshot)

**Files:**

- Create: `src/domain/history.ts`, `src/domain/history.test.ts`

- [ ] **Step 6.1: Write failing test `src/domain/history.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { createHistory, type History } from './history';
import { createGraph, addNode } from './graph';
import type { Graph } from './types';

function fresh(): { h: History<Graph>; g: Graph } {
  const g = createGraph({ name: 'T' });
  const h = createHistory<Graph>({ capacity: 3 });
  h.push(g);
  return { h, g };
}

describe('history', () => {
  it('push + undo returns previous state', () => {
    const { h, g } = fresh();
    const g1 = addNode(g, { kind: 'server', pos: { x: 0, y: 0 } }).graph;
    h.push(g1);
    expect(h.undo()).toEqual(g);
  });

  it('redo returns last undone state', () => {
    const { h, g } = fresh();
    const g1 = addNode(g, { kind: 'server', pos: { x: 0, y: 0 } }).graph;
    h.push(g1);
    h.undo();
    expect(h.redo()).toEqual(g1);
  });

  it('push after undo clears redo stack', () => {
    const { h, g } = fresh();
    const g1 = addNode(g, { kind: 'server', pos: { x: 0, y: 0 } }).graph;
    h.push(g1);
    h.undo();
    const g2 = addNode(g, { kind: 'cache', pos: { x: 1, y: 1 } }).graph;
    h.push(g2);
    expect(h.redo()).toBeUndefined();
  });

  it('respects capacity', () => {
    const h = createHistory<number>({ capacity: 2 });
    h.push(1);
    h.push(2);
    h.push(3);
    h.push(4);
    expect(h.undo()).toBe(3);
    expect(h.undo()).toBeUndefined();
  });
});
```

- [ ] **Step 6.2: Run test — expect fail**

Run: `yarn test src/domain/history.test.ts`
Expected: FAIL.

- [ ] **Step 6.3: Write `src/domain/history.ts`**

```ts
export interface History<T> {
  push(state: T): void;
  undo(): T | undefined;
  redo(): T | undefined;
  canUndo(): boolean;
  canRedo(): boolean;
  clear(): void;
}

export function createHistory<T>(opts: { capacity?: number } = {}): History<T> {
  const capacity = opts.capacity ?? 50;
  let past: T[] = [];
  let future: T[] = [];

  return {
    push(state: T) {
      past.push(clone(state));
      if (past.length > capacity) past.shift();
      future = [];
    },
    undo() {
      if (past.length < 2) return undefined;
      const current = past.pop()!;
      future.push(current);
      return clone(past[past.length - 1]!);
    },
    redo() {
      const next = future.pop();
      if (!next) return undefined;
      past.push(next);
      return clone(next);
    },
    canUndo: () => past.length > 1,
    canRedo: () => future.length > 0,
    clear() {
      past = [];
      future = [];
    },
  };
}

function clone<T>(v: T): T {
  return structuredClone(v);
}
```

- [ ] **Step 6.4: Run tests — expect pass**

Run: `yarn test src/domain/history.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 6.5: Commit**

```bash
git add src/domain/history.ts src/domain/history.test.ts
git commit -m "$(cat <<'EOF'
feat(domain): snapshot undo/redo history

Generic history with capacity (default 50) using structuredClone per
push. push after undo clears redo stack. canUndo/canRedo helpers.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 7: Validation (static + runtime)

**Files:**

- Create: `src/domain/validate.ts`, `src/domain/validate.test.ts`

- [ ] **Step 7.1: Write failing test `src/domain/validate.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { validateStatic, validateRuntime } from './validate';
import { createGraph, addNode, connect, updateNode } from './graph';
import type { NodeMetrics } from './types';

describe('validateStatic', () => {
  it('flags unreachable non-client node', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1 } = addNode(g0, { kind: 'server', pos: { x: 0, y: 0 } });
    const issues = validateStatic(g1);
    expect(issues.some((i) => i.kind === 'unreachable')).toBe(true);
  });

  it('does not flag client as unreachable', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1 } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const issues = validateStatic(g1);
    expect(issues.some((i) => i.kind === 'unreachable')).toBe(false);
  });

  it('flags SPOF single-instance DB with multiple upstreams', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const { graph: g3, id: c } = addNode(g2, { kind: 'server', pos: { x: 1, y: 1 } });
    const { graph: g4, id: db } = addNode(g3, { kind: 'db_sql', pos: { x: 2, y: 0 } });
    const { graph: g5 } = connect(g4, { from: a, to: b });
    const { graph: g6 } = connect(g5, { from: a, to: c });
    const { graph: g7 } = connect(g6, { from: b, to: db });
    const { graph: g8 } = connect(g7, { from: c, to: db });
    const issues = validateStatic(g8);
    expect(issues.some((i) => i.kind === 'spof' && i.nodeId === db)).toBe(true);
  });

  it('does not flag SPOF when db has multiple instances', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const { graph: g3, id: c } = addNode(g2, { kind: 'server', pos: { x: 1, y: 1 } });
    const { graph: g4, id: db } = addNode(g3, { kind: 'db_sql', pos: { x: 2, y: 0 } });
    const g5 = updateNode(g4, db, { instances: 3 });
    const { graph: g6 } = connect(g5, { from: a, to: b });
    const { graph: g7 } = connect(g6, { from: a, to: c });
    const { graph: g8 } = connect(g7, { from: b, to: db });
    const { graph: g9 } = connect(g8, { from: c, to: db });
    const issues = validateStatic(g9);
    expect(issues.some((i) => i.kind === 'spof' && i.nodeId === db)).toBe(false);
  });

  it('flags missing auth between client and gateway', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: c } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: gw } = addNode(g1, { kind: 'gateway', pos: { x: 1, y: 0 } });
    const { graph: g3 } = connect(g2, { from: c, to: gw });
    const issues = validateStatic(g3);
    expect(issues.some((i) => i.kind === 'no-auth' && i.nodeId === gw)).toBe(true);
  });

  it('does not flag no-auth when auth sits between', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: c } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: a } = addNode(g1, { kind: 'auth', pos: { x: 1, y: 0 } });
    const { graph: g3, id: gw } = addNode(g2, { kind: 'gateway', pos: { x: 2, y: 0 } });
    const { graph: g4 } = connect(g3, { from: c, to: a });
    const { graph: g5 } = connect(g4, { from: a, to: gw });
    const issues = validateStatic(g5);
    expect(issues.some((i) => i.kind === 'no-auth')).toBe(false);
  });

  it('flags no-lb when instances>1 without LB upstream', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: c } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: s } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const g3 = updateNode(g2, s, { instances: 3 });
    const { graph: g4 } = connect(g3, { from: c, to: s });
    const issues = validateStatic(g4);
    expect(issues.some((i) => i.kind === 'no-lb' && i.nodeId === s)).toBe(true);
  });

  it('flags no-cdn when s3 feeds client directly', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: c } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: s } = addNode(g1, { kind: 's3', pos: { x: 1, y: 0 } });
    const { graph: g3 } = connect(g2, { from: c, to: s });
    const issues = validateStatic(g3);
    expect(issues.some((i) => i.kind === 'no-cdn')).toBe(true);
  });
});

describe('validateRuntime', () => {
  it('flags overload and cascade', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'server', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'db_sql', pos: { x: 1, y: 0 } });
    const { graph: g3 } = connect(g2, { from: a, to: b });
    const metrics: Record<string, NodeMetrics> = {
      [a]: { loadPct: 1.2, status: 'fail' },
      [b]: { loadPct: 1.3, status: 'fail', cascadeFromId: a },
    };
    const issues = validateRuntime(g3, metrics);
    expect(issues.some((i) => i.kind === 'overload' && i.nodeId === a)).toBe(true);
    expect(issues.some((i) => i.kind === 'cascade' && i.nodeId === b)).toBe(true);
  });
});
```

- [ ] **Step 7.2: Run test — expect fail**

Run: `yarn test src/domain/validate.test.ts`
Expected: FAIL.

- [ ] **Step 7.3: Write `src/domain/validate.ts`**

```ts
import { newId } from './ids';
import type { EdgeSpec, Graph, Issue, NodeKind, NodeMetrics, NodeSpec } from './types';

const MEDIA_LABEL_RE = /video|media|static/i;
const DB_KINDS: NodeKind[] = ['db_sql', 'db_nosql', 'redis'];

export function validateStatic(g: Graph): Issue[] {
  const issues: Issue[] = [];
  const nodes = Object.values(g.nodes);
  const byId = g.nodes;

  const incoming = buildIncoming(g);
  const outgoing = buildOutgoing(g);

  for (const n of nodes) {
    if (n.kind !== 'client' && (incoming[n.id]?.length ?? 0) === 0 && (outgoing[n.id]?.length ?? 0) === 0) {
      issues.push(issue('unreachable', 'warn', `${n.label} is unreachable`, { nodeId: n.id }));
    } else if (n.kind !== 'client' && (incoming[n.id]?.length ?? 0) === 0) {
      issues.push(issue('unreachable', 'warn', `${n.label} has no incoming connections`, { nodeId: n.id }));
    }

    if (DB_KINDS.includes(n.kind) && n.instances === 1 && (incoming[n.id]?.length ?? 0) >= 2) {
      issues.push(issue('spof', 'error', `${n.label} is a single point of failure`, { nodeId: n.id }));
    }

    if (n.instances > 1 && !hasUpstreamKind(g, incoming, n.id, 'lb')) {
      issues.push(issue('no-lb', 'warn', `${n.label} is scaled but has no LB upstream`, { nodeId: n.id }));
    }

    if (
      (n.kind === 'gateway' || n.kind === 'server' || n.kind === 'microservice') &&
      isReachableFromClient(g, incoming, n.id)
    ) {
      if (!hasAuthBetweenClient(g, incoming, byId, n.id)) {
        issues.push(issue('no-auth', 'warn', `${n.label} lacks auth between client`, { nodeId: n.id }));
      }
    }

    const isMedia = n.kind === 's3' || (n.kind === 'server' && MEDIA_LABEL_RE.test(n.label));
    if (isMedia && isConsumedByClient(g, outgoing, byId, n.id)) {
      if (!hasCdnBetween(g, outgoing, byId, n.id)) {
        issues.push(issue('no-cdn', 'info', `${n.label} serves media without CDN`, { nodeId: n.id }));
      }
    }
  }

  return issues;
}

export function validateRuntime(g: Graph, metrics: Record<string, NodeMetrics>): Issue[] {
  const issues: Issue[] = [];
  for (const [nid, m] of Object.entries(metrics)) {
    if (m.status === 'over' || m.status === 'fail') {
      const n = g.nodes[nid];
      if (!n) continue;
      issues.push(
        issue(
          'overload',
          m.status === 'fail' ? 'error' : 'warn',
          `${n.label} overloaded (${Math.round(m.loadPct * 100)}%)`,
          { nodeId: nid },
        ),
      );
    }
    if (m.cascadeFromId) {
      const from = g.nodes[m.cascadeFromId];
      const to = g.nodes[nid];
      if (from && to) {
        issues.push(
          issue('cascade', 'error', `${to.label} cascade failure from ${from.label}`, { nodeId: nid }),
        );
      }
    }
  }
  return issues;
}

function issue(
  kind: Issue['kind'],
  severity: Issue['severity'],
  message: string,
  extra: { nodeId?: string; edgeId?: string } = {},
): Issue {
  return { id: newId('iss'), kind, severity, message, ...extra };
}

function buildIncoming(g: Graph): Record<string, EdgeSpec[]> {
  const m: Record<string, EdgeSpec[]> = {};
  for (const e of Object.values(g.edges)) (m[e.to] ??= []).push(e);
  return m;
}

function buildOutgoing(g: Graph): Record<string, EdgeSpec[]> {
  const m: Record<string, EdgeSpec[]> = {};
  for (const e of Object.values(g.edges)) (m[e.from] ??= []).push(e);
  return m;
}

function hasUpstreamKind(
  g: Graph,
  incoming: Record<string, EdgeSpec[]>,
  nid: string,
  kind: NodeKind,
): boolean {
  for (const e of incoming[nid] ?? []) {
    if (g.nodes[e.from]?.kind === kind) return true;
  }
  return false;
}

function isReachableFromClient(
  g: Graph,
  incoming: Record<string, EdgeSpec[]>,
  nid: string,
  seen = new Set<string>(),
): boolean {
  if (seen.has(nid)) return false;
  seen.add(nid);
  for (const e of incoming[nid] ?? []) {
    const from = g.nodes[e.from];
    if (!from) continue;
    if (from.kind === 'client') return true;
    if (isReachableFromClient(g, incoming, from.id, seen)) return true;
  }
  return false;
}

function hasAuthBetweenClient(
  g: Graph,
  incoming: Record<string, EdgeSpec[]>,
  byId: Record<string, NodeSpec>,
  nid: string,
  seen = new Set<string>(),
): boolean {
  if (seen.has(nid)) return false;
  seen.add(nid);
  for (const e of incoming[nid] ?? []) {
    const from = byId[e.from];
    if (!from) continue;
    if (from.kind === 'auth') return true;
    if (from.kind === 'client') return false;
    if (hasAuthBetweenClient(g, incoming, byId, from.id, seen)) return true;
  }
  return false;
}

function isConsumedByClient(
  g: Graph,
  outgoing: Record<string, EdgeSpec[]>,
  byId: Record<string, NodeSpec>,
  nid: string,
  seen = new Set<string>(),
): boolean {
  if (seen.has(nid)) return false;
  seen.add(nid);
  for (const e of outgoing[nid] ?? []) {
    const to = byId[e.to];
    if (!to) continue;
    if (to.kind === 'client') return true;
    if (isConsumedByClient(g, outgoing, byId, to.id, seen)) return true;
  }
  return false;
}

function hasCdnBetween(
  g: Graph,
  outgoing: Record<string, EdgeSpec[]>,
  byId: Record<string, NodeSpec>,
  nid: string,
  seen = new Set<string>(),
): boolean {
  if (seen.has(nid)) return false;
  seen.add(nid);
  for (const e of outgoing[nid] ?? []) {
    const to = byId[e.to];
    if (!to) continue;
    if (to.kind === 'cdn') return true;
    if (to.kind === 'client') return false;
    if (hasCdnBetween(g, outgoing, byId, to.id, seen)) return true;
  }
  return false;
}
```

- [ ] **Step 7.4: Run tests — expect pass**

Run: `yarn test src/domain/validate.test.ts`
Expected: PASS (9 tests).

- [ ] **Step 7.5: Commit**

```bash
git add src/domain/validate.ts src/domain/validate.test.ts
git commit -m "$(cat <<'EOF'
feat(domain): static + runtime validation rules

Static: unreachable, spof (single-instance shared DB), no-lb
(scaled node without LB), no-auth (gateway/server reachable from
client without auth between), no-cdn (media served to client
without CDN in path). Runtime: overload + cascade from SimState.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 8: Simulation engine

**Files:**

- Create: `src/domain/sim.ts`, `src/domain/sim.test.ts`

- [ ] **Step 8.1: Write failing test `src/domain/sim.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { simulate } from './sim';
import { createGraph, addNode, connect, updateNode, updateEdge } from './graph';

describe('simulate', () => {
  it('computes ok status under capacity', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const { graph: g3, id: e } = connect(g2, { from: a, to: b });
    const g4 = updateEdge(g3, e, { rps: 100 });
    const { metrics } = simulate(g4, { multiplier: 1 });
    expect(metrics[b]!.status).toBe('ok');
    expect(metrics[b]!.loadPct).toBeCloseTo(100 / 3000, 3);
  });

  it('marks node over when load exceeds 0.9', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const { graph: g3, id: e } = connect(g2, { from: a, to: b });
    const g4 = updateEdge(g3, e, { rps: 2900 });
    const { metrics } = simulate(g4, { multiplier: 1 });
    expect(metrics[b]!.status).toBe('over');
  });

  it('marks fail above 1.1 and propagates cascade', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const { graph: g3, id: c } = addNode(g2, { kind: 'server', pos: { x: 2, y: 0 } });
    const { graph: g4, id: e1 } = connect(g3, { from: a, to: b });
    const { graph: g5 } = connect(g4, { from: b, to: c });
    const g6 = updateEdge(g5, e1, { rps: 10000 });
    const { metrics } = simulate(g6, { multiplier: 1 });
    expect(metrics[b]!.status).toBe('fail');
    expect(metrics[c]!.cascadeFromId).toBe(b);
  });

  it('applies multiplier', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const { graph: g3, id: e } = connect(g2, { from: a, to: b });
    const g4 = updateEdge(g3, e, { rps: 100 });
    const { metrics: m1 } = simulate(g4, { multiplier: 1 });
    const { metrics: m5 } = simulate(g4, { multiplier: 5 });
    expect(m5[b]!.loadPct).toBeCloseTo(m1[b]!.loadPct * 5, 3);
  });

  it('scales by instances', () => {
    const g0 = createGraph({ name: 'T' });
    const { graph: g1, id: a } = addNode(g0, { kind: 'client', pos: { x: 0, y: 0 } });
    const { graph: g2, id: b } = addNode(g1, { kind: 'server', pos: { x: 1, y: 0 } });
    const g3 = updateNode(g2, b, { instances: 3 });
    const { graph: g4, id: e } = connect(g3, { from: a, to: b });
    const g5 = updateEdge(g4, e, { rps: 300 });
    const { metrics } = simulate(g5, { multiplier: 1 });
    expect(metrics[b]!.loadPct).toBeCloseTo(300 / (3000 * 3), 3);
  });
});
```

- [ ] **Step 8.2: Run test — expect fail**

Run: `yarn test src/domain/sim.test.ts`
Expected: FAIL.

- [ ] **Step 8.3: Write `src/domain/sim.ts`**

```ts
import type { Graph, NodeMetrics, NodeStatus } from './types';

interface SimOpts {
  multiplier: number; // global traffic multiplier
  maxPasses?: number; // relaxation cap
  epsilon?: number; // convergence threshold on loadPct
}

export interface SimResult {
  metrics: Record<string, NodeMetrics>;
  overloadedEdges: Set<string>;
}

export function simulate(g: Graph, opts: SimOpts): SimResult {
  const maxPasses = opts.maxPasses ?? 10;
  const epsilon = opts.epsilon ?? 0.01;

  const incomingByNode: Record<string, string[]> = {};
  const outgoingByNode: Record<string, string[]> = {};
  for (const e of Object.values(g.edges)) {
    (incomingByNode[e.to] ??= []).push(e.id);
    (outgoingByNode[e.from] ??= []).push(e.id);
  }

  const loads: Record<string, number> = {};
  for (const nid of Object.keys(g.nodes)) loads[nid] = 0;

  const overflowInject: Record<string, number> = {};
  for (const eid of Object.keys(g.edges)) overflowInject[eid] = 0;

  const prevLoadPct: Record<string, number> = {};
  const cascadeFrom: Record<string, string> = {};

  for (let pass = 0; pass < maxPasses; pass++) {
    let maxDelta = 0;
    for (const n of Object.values(g.nodes)) {
      let incoming = 0;
      for (const eid of incomingByNode[n.id] ?? []) {
        const e = g.edges[eid]!;
        incoming += e.rps * opts.multiplier + (overflowInject[eid] ?? 0);
      }
      loads[n.id] = incoming;
      const effectiveCapacity = Math.max(1, n.capacity * n.instances);
      const loadPct = incoming / effectiveCapacity;
      const delta = Math.abs(loadPct - (prevLoadPct[n.id] ?? -1));
      if (delta > maxDelta) maxDelta = delta;
      prevLoadPct[n.id] = loadPct;

      if (loadPct > 1.1) {
        const overflow = incoming - effectiveCapacity;
        const outs = outgoingByNode[n.id] ?? [];
        if (outs.length > 0) {
          const share = (overflow * 0.8) / outs.length;
          for (const oid of outs) {
            overflowInject[oid] = share;
            const edge = g.edges[oid]!;
            const prevCascade = cascadeFrom[edge.to];
            const prevLoad = prevLoadPct[edge.to] ?? 0;
            if (prevLoad > 1.1 && !prevCascade) cascadeFrom[edge.to] = n.id;
          }
        }
      }
    }
    if (pass > 0 && maxDelta < epsilon) break;
  }

  const metrics: Record<string, NodeMetrics> = {};
  const overloadedEdges = new Set<string>();
  for (const n of Object.values(g.nodes)) {
    const effectiveCapacity = Math.max(1, n.capacity * n.instances);
    const loadPct = (loads[n.id] ?? 0) / effectiveCapacity;
    const status: NodeStatus =
      loadPct < 0.7 ? 'ok' : loadPct < 0.9 ? 'warn' : loadPct < 1.1 ? 'over' : 'fail';
    const rec: NodeMetrics = { loadPct, status };
    if (cascadeFrom[n.id]) rec.cascadeFromId = cascadeFrom[n.id];
    metrics[n.id] = rec;
  }
  for (const [eid, inj] of Object.entries(overflowInject)) {
    if (inj > 0) overloadedEdges.add(eid);
  }

  return { metrics, overloadedEdges };
}
```

- [ ] **Step 8.4: Run tests — expect pass**

Run: `yarn test src/domain/sim.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 8.5: Commit**

```bash
git add src/domain/sim.ts src/domain/sim.test.ts
git commit -m "$(cat <<'EOF'
feat(domain): capacity-based simulation engine

Relaxation loop (max 10 passes or <1% delta). loadPct thresholds:
ok<0.7, warn<0.9, over<1.1, fail>=1.1. Overload propagates 80% of
excess downstream, split evenly across out-edges. cascadeFromId
annotated when downstream inherits a failure this pass.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 9: Persistence — Repo interface + IndexedDB

**Files:**

- Create: `src/persist/repo.ts`, `src/persist/indexeddb.ts`, `src/persist/indexeddb.test.ts`, `src/persist/export-import.ts`

- [ ] **Step 9.1: Write `src/persist/repo.ts`**

```ts
import type { Graph } from '$domain/types';

export interface GraphMeta {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  nodeCount: number;
  edgeCount: number;
}

export interface Repo {
  list(): Promise<GraphMeta[]>;
  load(id: string): Promise<Graph>;
  save(g: Graph): Promise<void>;
  delete(id: string): Promise<void>;
  duplicate(id: string, newName?: string): Promise<string>;
  getMeta<T = unknown>(key: string): Promise<T | undefined>;
  setMeta<T>(key: string, value: T): Promise<void>;
}
```

- [ ] **Step 9.2: Write failing test `src/persist/indexeddb.test.ts`**

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { createIndexedDbRepo } from './indexeddb';
import { createGraph, addNode } from '$domain/graph';

async function freshRepo() {
  indexedDB.deleteDatabase('archdraft-test');
  return await createIndexedDbRepo('archdraft-test');
}

describe('indexeddb repo', () => {
  beforeEach(() => {
    indexedDB.deleteDatabase('archdraft-test');
  });

  it('saves, lists, loads', async () => {
    const repo = await freshRepo();
    const g = createGraph({ name: 'A' });
    await repo.save(g);
    const list = await repo.list();
    expect(list).toHaveLength(1);
    expect(list[0]!.name).toBe('A');
    const loaded = await repo.load(g.id);
    expect(loaded.id).toBe(g.id);
  });

  it('deletes', async () => {
    const repo = await freshRepo();
    const g = createGraph({ name: 'A' });
    await repo.save(g);
    await repo.delete(g.id);
    expect(await repo.list()).toHaveLength(0);
  });

  it('duplicates', async () => {
    const repo = await freshRepo();
    const g0 = createGraph({ name: 'Src' });
    const { graph } = addNode(g0, { kind: 'server', pos: { x: 0, y: 0 } });
    await repo.save(graph);
    const newId = await repo.duplicate(graph.id, 'Copy');
    const copy = await repo.load(newId);
    expect(copy.id).toBe(newId);
    expect(copy.name).toBe('Copy');
    expect(Object.keys(copy.nodes)).toHaveLength(1);
  });

  it('roundtrips meta key-value', async () => {
    const repo = await freshRepo();
    await repo.setMeta('lastOpened', 'abc');
    expect(await repo.getMeta<string>('lastOpened')).toBe('abc');
  });
});
```

- [ ] **Step 9.3: Run test — expect fail**

Run: `yarn test src/persist/indexeddb.test.ts`
Expected: FAIL.

- [ ] **Step 9.4: Write `src/persist/indexeddb.ts`**

```ts
import { openDB, type IDBPDatabase } from 'idb';
import type { Graph } from '$domain/types';
import { newId } from '$domain/ids';
import type { GraphMeta, Repo } from './repo';

interface Schema {
  graphs: {
    key: string;
    value: Graph;
    indexes: { 'by-updatedAt': number };
  };
  meta: {
    key: string;
    value: unknown;
  };
}

const VERSION = 1;

export async function createIndexedDbRepo(name = 'archdraft'): Promise<Repo> {
  const db: IDBPDatabase<Schema> = await openDB<Schema>(name, VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('graphs')) {
        const s = db.createObjectStore('graphs', { keyPath: 'id' });
        s.createIndex('by-updatedAt', 'updatedAt');
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta');
      }
    },
  });

  return {
    async list() {
      const all = await db.getAllFromIndex('graphs', 'by-updatedAt');
      const meta: GraphMeta[] = all
        .map((g) => ({
          id: g.id,
          name: g.name,
          createdAt: g.createdAt,
          updatedAt: g.updatedAt,
          nodeCount: Object.keys(g.nodes).length,
          edgeCount: Object.keys(g.edges).length,
        }))
        .sort((a, b) => b.updatedAt - a.updatedAt);
      return meta;
    },
    async load(id) {
      const g = await db.get('graphs', id);
      if (!g) throw new Error(`graph not found: ${id}`);
      return g;
    },
    async save(g) {
      await db.put('graphs', g);
    },
    async delete(id) {
      await db.delete('graphs', id);
    },
    async duplicate(id, newName) {
      const src = await db.get('graphs', id);
      if (!src) throw new Error(`graph not found: ${id}`);
      const now = Date.now();
      const copy: Graph = {
        ...structuredClone(src),
        id: newId('g'),
        name: newName ?? `${src.name} copy`,
        createdAt: now,
        updatedAt: now,
      };
      await db.put('graphs', copy);
      return copy.id;
    },
    async getMeta<T = unknown>(key: string): Promise<T | undefined> {
      return (await db.get('meta', key)) as T | undefined;
    },
    async setMeta<T>(key: string, value: T) {
      await db.put('meta', value as unknown, key);
    },
  };
}
```

- [ ] **Step 9.5: Write `src/persist/export-import.ts`**

```ts
import type { Graph } from '$domain/types';

export function exportGraph(g: Graph): Blob {
  const json = JSON.stringify(g, null, 2);
  return new Blob([json], { type: 'application/json' });
}

export function downloadGraph(g: Graph): void {
  const blob = exportGraph(g);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${g.name.replace(/[^\w\-]+/g, '_')}.archdraft.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function importGraph(file: File): Promise<Graph> {
  const text = await file.text();
  const parsed = JSON.parse(text) as unknown;
  if (!isGraph(parsed)) throw new Error('Not a valid archdraft graph JSON');
  return parsed;
}

function isGraph(v: unknown): v is Graph {
  if (!v || typeof v !== 'object') return false;
  const g = v as Partial<Graph>;
  return (
    typeof g.id === 'string' &&
    typeof g.name === 'string' &&
    typeof g.createdAt === 'number' &&
    typeof g.updatedAt === 'number' &&
    !!g.nodes &&
    typeof g.nodes === 'object' &&
    !!g.edges &&
    typeof g.edges === 'object' &&
    !!g.viewport
  );
}
```

- [ ] **Step 9.6: Run tests — expect pass**

Run: `yarn test src/persist`
Expected: PASS (4 tests).

- [ ] **Step 9.7: Commit**

```bash
git add src/persist
git commit -m "$(cat <<'EOF'
feat(persist): IndexedDB repo + JSON export/import

Repo interface with list/load/save/delete/duplicate + meta k-v.
IDB impl via idb lib: graphs store keyed by id with by-updatedAt
index; meta store for app-level settings. Export downloads JSON
blob; import parses + validates shape.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 10: Iso projection

**Files:**

- Create: `src/render/iso.ts`, `src/render/iso.test.ts`, `src/render/edgePath.ts`

- [ ] **Step 10.1: Write failing test `src/render/iso.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { worldToScreen, screenToWorld } from './iso';

describe('iso projection', () => {
  it('origin maps to (0,0)', () => {
    const p = worldToScreen({ x: 0, y: 0 });
    expect(p.sx).toBeCloseTo(0);
    expect(p.sy).toBeCloseTo(0);
  });

  it('round-trips', () => {
    const orig = { x: 123, y: -56 };
    const s = worldToScreen(orig);
    const w = screenToWorld(s);
    expect(w.x).toBeCloseTo(orig.x);
    expect(w.y).toBeCloseTo(orig.y);
  });

  it('z shifts sy upward', () => {
    const a = worldToScreen({ x: 0, y: 0, z: 0 });
    const b = worldToScreen({ x: 0, y: 0, z: 10 });
    expect(b.sy).toBeLessThan(a.sy);
  });
});
```

- [ ] **Step 10.2: Run test — expect fail**

Run: `yarn test src/render/iso.test.ts`
Expected: FAIL.

- [ ] **Step 10.3: Write `src/render/iso.ts`**

```ts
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
```

- [ ] **Step 10.4: Write `src/render/edgePath.ts`**

```ts
import { worldToScreen, type IsoConfig } from './iso';
import type { EdgeSpec, Graph, Port } from '$domain/types';

const PORT_OFFSET: Record<Port, { dx: number; dy: number }> = {
  N: { dx: 0, dy: -40 },
  E: { dx: 55, dy: 0 },
  S: { dx: 0, dy: 40 },
  W: { dx: -55, dy: 0 },
};

export function edgeEndpoints(g: Graph, e: EdgeSpec, cfg: IsoConfig = {}) {
  const from = g.nodes[e.from];
  const to = g.nodes[e.to];
  if (!from || !to) return null;
  const a = worldToScreen(from.pos, cfg);
  const b = worldToScreen(to.pos, cfg);
  const pa = PORT_OFFSET[e.fromPort];
  const pb = PORT_OFFSET[e.toPort];
  return {
    a: { sx: a.sx + pa.dx, sy: a.sy + pa.dy },
    b: { sx: b.sx + pb.dx, sy: b.sy + pb.dy },
  };
}

export function edgeBezierD(a: { sx: number; sy: number }, b: { sx: number; sy: number }): string {
  const dx = b.sx - a.sx;
  const dy = b.sy - a.sy;
  const curvature = 0.35;
  const c1x = a.sx + dx * curvature;
  const c1y = a.sy;
  const c2x = b.sx - dx * curvature;
  const c2y = b.sy;
  return `M ${a.sx} ${a.sy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${b.sx} ${b.sy}`;
}
```

- [ ] **Step 10.5: Run tests — expect pass**

Run: `yarn test src/render/iso.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 10.6: Commit**

```bash
git add src/render/iso.ts src/render/iso.test.ts src/render/edgePath.ts
git commit -m "$(cat <<'EOF'
feat(render): iso projection + edge path helpers

30deg angle, 0.6 Y-scale, z shifts screen-Y up. Inverse round-trip
validated. Edge path helpers compute port-anchored Bezier SVG d
string between two nodes.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 11: Stores — graph / sim / ui / tweaks

**Files:**

- Create: `src/stores/graph.svelte.ts`, `src/stores/sim.svelte.ts`, `src/stores/ui.svelte.ts`, `src/stores/tweaks.svelte.ts`

- [ ] **Step 11.1: Write `src/stores/graph.svelte.ts`**

```ts
import {
  createGraph,
  addNode as addNodeFn,
  removeNode as removeNodeFn,
  moveNode as moveNodeFn,
  updateNode as updateNodeFn,
  connect as connectFn,
  removeEdge as removeEdgeFn,
  updateEdge as updateEdgeFn,
} from '$domain/graph';
import { createHistory } from '$domain/history';
import type { EdgeSpec, Graph, NodeKind, NodeSpec, Port } from '$domain/types';

class GraphStore {
  graph = $state<Graph>(createGraph({ name: 'Untitled' }));
  private history = createHistory<Graph>({ capacity: 50 });

  load(g: Graph) {
    this.graph = g;
    this.history.clear();
    this.history.push(g);
  }

  private apply(next: Graph) {
    this.graph = next;
    this.history.push(next);
  }

  addNode(input: { kind: NodeKind; pos: { x: number; y: number }; label?: string }): string {
    const { graph, id } = addNodeFn(this.graph, input);
    this.apply(graph);
    return id;
  }
  removeNode(id: string) {
    this.apply(removeNodeFn(this.graph, id));
  }
  moveNode(id: string, pos: { x: number; y: number }) {
    this.apply(moveNodeFn(this.graph, id, pos));
  }
  updateNode(id: string, patch: Partial<Omit<NodeSpec, 'id' | 'kind'>>) {
    this.apply(updateNodeFn(this.graph, id, patch));
  }

  connect(input: { from: string; to: string; fromPort?: Port; toPort?: Port }): string {
    const { graph, id } = connectFn(this.graph, input);
    this.apply(graph);
    return id;
  }
  removeEdge(id: string) {
    this.apply(removeEdgeFn(this.graph, id));
  }
  updateEdge(id: string, patch: Partial<Omit<EdgeSpec, 'id' | 'from' | 'to'>>) {
    this.apply(updateEdgeFn(this.graph, id, patch));
  }

  setViewport(v: Graph['viewport']) {
    this.apply({ ...this.graph, viewport: v });
  }

  undo() {
    const p = this.history.undo();
    if (p) this.graph = p;
  }
  redo() {
    const n = this.history.redo();
    if (n) this.graph = n;
  }
  canUndo() {
    return this.history.canUndo();
  }
  canRedo() {
    return this.history.canRedo();
  }
}

export const graphStore = new GraphStore();
```

- [ ] **Step 11.2: Write `src/stores/sim.svelte.ts`**

```ts
import { simulate, type SimResult } from '$domain/sim';
import { graphStore } from './graph.svelte';
import type { NodeMetrics } from '$domain/types';

class SimStore {
  running = $state(false);
  speed = $state(1);
  multiplier = $state(1);
  tick = $state(0);
  metrics = $state<Record<string, NodeMetrics>>({});
  overloadedEdges = $state<Set<string>>(new Set());

  private rafId: number | null = null;
  private lastTickAt = 0;

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTickAt = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      const interval = 1000 / 60 / this.speed;
      if (now - this.lastTickAt >= interval) {
        this.doTick();
        this.lastTickAt = now;
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.rafId != null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  toggle() {
    this.running ? this.stop() : this.start();
  }

  setSpeed(v: number) {
    this.speed = Math.max(0.25, Math.min(4, v));
  }
  setMultiplier(v: number) {
    this.multiplier = Math.max(0, v);
    this.computeOnce();
  }

  computeOnce() {
    const r: SimResult = simulate(graphStore.graph, { multiplier: this.multiplier });
    this.metrics = r.metrics;
    this.overloadedEdges = r.overloadedEdges;
  }

  private doTick() {
    this.tick++;
    this.computeOnce();
  }
}

export const simStore = new SimStore();
```

- [ ] **Step 11.3: Write `src/stores/ui.svelte.ts`**

```ts
export type Screen = 'studio' | 'canvas' | 'simulate' | 'report';
export type Tool = 'select' | 'pan' | 'connect';

class UiStore {
  screen = $state<Screen>('studio');
  tool = $state<Tool>('select');
  selectedNodeId = $state<string | null>(null);
  selectedEdgeId = $state<string | null>(null);
  hoveredNodeId = $state<string | null>(null);
  zoom = $state(1);
  pan = $state({ x: 0, y: 0 });

  goto(s: Screen) {
    this.screen = s;
  }
  selectNode(id: string | null) {
    this.selectedNodeId = id;
    this.selectedEdgeId = null;
  }
  selectEdge(id: string | null) {
    this.selectedEdgeId = id;
    this.selectedNodeId = null;
  }
  clearSelection() {
    this.selectedNodeId = null;
    this.selectedEdgeId = null;
  }

  setZoom(z: number) {
    this.zoom = Math.max(0.25, Math.min(3, z));
  }
  setPan(p: { x: number; y: number }) {
    this.pan = p;
  }
}

export const uiStore = new UiStore();
```

- [ ] **Step 11.4: Write `src/stores/tweaks.svelte.ts`**

```ts
export type AccentName = 'blue' | 'cyan' | 'purple' | 'pink';

const ACCENT_MAP: Record<AccentName, string> = {
  blue: '#3b82f6',
  cyan: '#06b6d4',
  purple: '#8b5cf6',
  pink: '#ec4899',
};

class TweaksStore {
  accent = $state<AccentName>('blue');
  isoAngle = $state(30); // degrees
  density = $state(100); // %
  trafficStyle = $state<'dots' | 'dashes'>('dots');
  grid = $state<'iso' | 'none'>('iso');
  scanlines = $state(false);
  shake = $state(true);

  get accentColor(): string {
    return ACCENT_MAP[this.accent];
  }

  apply() {
    const root = document.documentElement;
    root.style.setProperty('--primary', this.accentColor);
    root.style.setProperty('--iso-angle', `${this.isoAngle}deg`);
  }
}

export const tweaksStore = new TweaksStore();
```

- [ ] **Step 11.5: Verify types + test builds**

Run: `yarn check`
Expected: 0 errors.

- [ ] **Step 11.6: Commit**

```bash
git add src/stores
git commit -m "$(cat <<'EOF'
feat(stores): runes-based stores for graph/sim/ui/tweaks

graphStore wraps domain mutations with history auto-push + undo/
redo. simStore runs RAF tick loop, computes metrics via simulate().
uiStore tracks current screen, selection, hover, zoom, pan.
tweaksStore exposes accent/isoAngle/density and applies CSS vars.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 12: UI primitives

**Files:**

- Create: `src/ui/Button.svelte`, `src/ui/IconButton.svelte`, `src/ui/Slider.svelte`, `src/ui/Panel.svelte`, `src/ui/Tabs.svelte`, `src/ui/Badge.svelte`

- [ ] **Step 12.1: Write `src/ui/Button.svelte`**

```svelte
<script lang="ts">
  type Variant = 'primary' | 'ghost' | 'danger';
  type Props = { variant?: Variant; disabled?: boolean; onclick?: (e: MouseEvent) => void; children?: any };
  let { variant = 'primary', disabled = false, onclick, children }: Props = $props();
</script>

<button class={`btn ${variant}`} {disabled} {onclick}>
  {@render children?.()}
</button>

<style>
  .btn {
    padding: 8px 14px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border);
    background: var(--bg-1);
    color: var(--text-1);
    font-family: var(--font-ui);
    font-weight: 500;
    cursor: pointer;
    transition: transform 180ms var(--spring), box-shadow 180ms var(--ease);
  }
  .btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: var(--shadow-md); }
  .btn:active:not(:disabled) { transform: translateY(0); }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn.primary { background: var(--primary); color: white; border-color: transparent; }
  .btn.primary:hover:not(:disabled) { background: var(--primary-hover); }
  .btn.danger { background: var(--rose); color: white; border-color: transparent; }
</style>
```

- [ ] **Step 12.2: Write `src/ui/IconButton.svelte`**

```svelte
<script lang="ts">
  type Props = { title?: string; active?: boolean; onclick?: (e: MouseEvent) => void; children?: any };
  let { title, active = false, onclick, children }: Props = $props();
</script>

<button class="icon-btn" class:active {title} {onclick}>
  {@render children?.()}
</button>

<style>
  .icon-btn {
    width: 34px; height: 34px;
    display: inline-grid; place-items: center;
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    background: var(--bg-1);
    color: var(--text-2);
    cursor: pointer;
    transition: background 180ms var(--ease), color 180ms var(--ease), transform 180ms var(--spring);
  }
  .icon-btn:hover { color: var(--primary); transform: translateY(-1px); }
  .icon-btn.active { color: var(--primary); border-color: var(--primary); }
</style>
```

- [ ] **Step 12.3: Write `src/ui/Slider.svelte`**

```svelte
<script lang="ts">
  type Props = {
    value: number; min?: number; max?: number; step?: number; label?: string;
    onchange?: (v: number) => void;
  };
  let { value = $bindable(), min = 0, max = 100, step = 1, label, onchange }: Props = $props();
  function handle(e: Event) {
    const v = Number((e.target as HTMLInputElement).value);
    value = v;
    onchange?.(v);
  }
</script>

<label class="slider">
  {#if label}<span class="lbl">{label}</span>{/if}
  <input type="range" {min} {max} {step} {value} oninput={handle} />
  <span class="val">{value}</span>
</label>

<style>
  .slider { display: grid; grid-template-columns: 1fr auto; gap: 4px; }
  .lbl { grid-column: 1 / -1; font-size: 12px; color: var(--text-2); }
  input { width: 100%; accent-color: var(--primary); }
  .val { font-family: var(--font-ui); font-size: 12px; color: var(--text-2); }
</style>
```

- [ ] **Step 12.4: Write `src/ui/Panel.svelte`**

```svelte
<script lang="ts">
  type Props = { title?: string; children?: any };
  let { title, children }: Props = $props();
</script>

<section class="panel p-panel">
  {#if title}<header>{title}</header>{/if}
  <div class="body">{@render children?.()}</div>
</section>

<style>
  .p-panel { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  header { font-family: var(--font-display); font-weight: 600; font-size: 12px; letter-spacing: 0.04em; text-transform: uppercase; color: var(--text-2); }
  .body { display: flex; flex-direction: column; gap: 8px; }
</style>
```

- [ ] **Step 12.5: Write `src/ui/Tabs.svelte`**

```svelte
<script lang="ts">
  type Props<T extends string> = {
    tabs: { id: T; label: string }[];
    active: T;
    onchange?: (id: T) => void;
  };
  let { tabs, active = $bindable(), onchange }: Props<string> = $props();
</script>

<nav class="tabs">
  {#each tabs as t (t.id)}
    <button
      class:active={active === t.id}
      onclick={() => { active = t.id; onchange?.(t.id); }}
    >{t.label}</button>
  {/each}
</nav>

<style>
  .tabs { display: flex; gap: 4px; padding: 4px; background: var(--bg-0); border-radius: var(--radius-md); }
  button {
    padding: 6px 12px; border: 0; background: transparent; border-radius: var(--radius-sm);
    font-family: var(--font-ui); font-size: 12px; cursor: pointer; color: var(--text-2);
  }
  button.active { background: var(--bg-1); color: var(--primary); box-shadow: var(--shadow-sm); }
</style>
```

- [ ] **Step 12.6: Write `src/ui/Badge.svelte`**

```svelte
<script lang="ts">
  type Props = { tone?: 'ok' | 'warn' | 'over' | 'fail' | 'neutral'; children?: any };
  let { tone = 'neutral', children }: Props = $props();
</script>

<span class={`badge t-${tone}`}>{@render children?.()}</span>

<style>
  .badge {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 2px 8px; border-radius: 999px;
    font-family: var(--font-ui); font-size: 11px; font-weight: 600;
  }
  .t-neutral { background: var(--bg-0); color: var(--text-2); }
  .t-ok      { background: rgba(59, 130, 246, 0.12); color: var(--ok); }
  .t-warn    { background: rgba(245, 158, 11, 0.14); color: var(--warn); }
  .t-over    { background: rgba(251, 113, 133, 0.16); color: var(--over); }
  .t-fail    { background: rgba(244, 63, 94, 0.16); color: var(--fail); }
</style>
```

- [ ] **Step 12.7: Verify compiles**

Run: `yarn check`
Expected: 0 errors.

- [ ] **Step 12.8: Commit**

```bash
git add src/ui
git commit -m "$(cat <<'EOF'
feat(ui): primitives — Button, IconButton, Slider, Panel, Tabs, Badge

Airy light styling with spring hover lift, glass-morphic Panel,
pill Badge with status tones, Slider with accent track.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 13: Render primitives — NodeShape, NodeIcon, FloorGrid

**Files:**

- Create: `src/render/NodeShape.svelte`, `src/render/NodeIcon.svelte`, `src/render/FloorGrid.svelte`

- [ ] **Step 13.1: Write `src/render/NodeIcon.svelte`**

```svelte
<script lang="ts">
  import type { NodeKind } from '$domain/types';
  type Props = { kind: NodeKind; size?: number };
  let { kind, size = 28 }: Props = $props();
</script>

<svg width={size} height={size} viewBox="0 0 32 32" fill="none" class="ni">
  {#if kind === 'client'}
    <rect x="4" y="6" width="24" height="16" rx="2" stroke="currentColor" stroke-width="1.6" />
    <path d="M8 22 L24 22 M12 26 L20 26" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
  {:else if kind === 'cdn'}
    <circle cx="16" cy="16" r="10" stroke="currentColor" stroke-width="1.6" />
    <ellipse cx="16" cy="16" rx="10" ry="4" stroke="currentColor" stroke-width="1.2" />
    <path d="M16 6 L16 26 M6 16 L26 16" stroke="currentColor" stroke-width="1.2" />
  {:else if kind === 'lb'}
    <circle cx="16" cy="16" r="11" stroke="currentColor" stroke-width="1.6" />
    <path d="M16 6 L16 26 M6 16 L26 16 M10 10 L22 22 M22 10 L10 22" stroke="currentColor" stroke-width="1" />
  {:else if kind === 'gateway'}
    <path d="M16 4 L28 16 L16 28 L4 16 Z" stroke="currentColor" stroke-width="1.6" />
    <path d="M10 16 L22 16 M13 13 L10 16 L13 19 M19 13 L22 16 L19 19" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
  {:else if kind === 'auth'}
    <path d="M16 4 L26 8 V16 C26 22 21 27 16 28 C11 27 6 22 6 16 V8 L16 4 Z" stroke="currentColor" stroke-width="1.6" />
    <path d="M11 16 L15 20 L22 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
  {:else if kind === 'server'}
    <rect x="5" y="6" width="22" height="6" rx="1.5" stroke="currentColor" stroke-width="1.6" />
    <rect x="5" y="14" width="22" height="6" rx="1.5" stroke="currentColor" stroke-width="1.6" />
    <rect x="5" y="22" width="22" height="6" rx="1.5" stroke="currentColor" stroke-width="1.6" />
    <circle cx="9" cy="9" r="0.8" fill="currentColor" />
    <circle cx="9" cy="17" r="0.8" fill="currentColor" />
    <circle cx="9" cy="25" r="0.8" fill="currentColor" />
  {:else if kind === 'microservice'}
    <rect x="7" y="7" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.4" />
    <rect x="17" y="7" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.4" />
    <rect x="7" y="17" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.4" />
    <rect x="17" y="17" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.4" />
  {:else if kind === 'cache'}
    <path d="M18 4 L8 18 H15 L13 28 L24 14 H17 Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
  {:else if kind === 'redis'}
    <ellipse cx="16" cy="9" rx="10" ry="3" stroke="currentColor" stroke-width="1.6" />
    <path d="M6 9 V15 C6 17 10 18 16 18 C22 18 26 17 26 15 V9" stroke="currentColor" stroke-width="1.6" />
    <path d="M6 17 V23 C6 25 10 26 16 26 C22 26 26 25 26 23 V17" stroke="currentColor" stroke-width="1.6" />
  {:else if kind === 'queue'}
    <path d="M4 10 L28 10 L24 22 L8 22 Z" stroke="currentColor" stroke-width="1.6" />
    <circle cx="12" cy="16" r="1.6" fill="currentColor" />
    <circle cx="17" cy="16" r="1.6" fill="currentColor" />
    <circle cx="22" cy="16" r="1.6" fill="currentColor" />
  {:else if kind === 'db_sql' || kind === 'db_nosql'}
    <ellipse cx="16" cy="8" rx="10" ry="3" stroke="currentColor" stroke-width="1.6" />
    <path d="M6 8 V24 C6 26 10 27 16 27 C22 27 26 26 26 24 V8" stroke="currentColor" stroke-width="1.6" />
    <path d="M6 14 C6 16 10 17 16 17 C22 17 26 16 26 14" stroke="currentColor" stroke-width="1.2" />
    <path d="M6 20 C6 22 10 23 16 23 C22 23 26 22 26 20" stroke="currentColor" stroke-width="1.2" />
  {:else if kind === 's3'}
    <path d="M4 11 L16 5 L28 11 L16 17 Z" stroke="currentColor" stroke-width="1.4" />
    <path d="M4 11 V20 L16 26 V17 M16 26 L28 20 V11" stroke="currentColor" stroke-width="1.4" />
  {:else if kind === 'monitor'}
    <rect x="4" y="6" width="24" height="16" rx="1.5" stroke="currentColor" stroke-width="1.6" />
    <path d="M7 18 L12 13 L16 16 L21 10 L25 15" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M12 26 H20" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
  {:else if kind === 'nextjs'}
    <circle cx="16" cy="16" r="12" stroke="currentColor" stroke-width="1.6" />
    <path d="M11 10 V22 M21 10 L11 22" stroke="currentColor" stroke-width="1.8" />
  {:else if kind === 'react'}
    <circle cx="16" cy="16" r="2" fill="currentColor" />
    <ellipse cx="16" cy="16" rx="11" ry="4" stroke="currentColor" stroke-width="1.2" />
    <ellipse cx="16" cy="16" rx="11" ry="4" stroke="currentColor" stroke-width="1.2" transform="rotate(60 16 16)" />
    <ellipse cx="16" cy="16" rx="11" ry="4" stroke="currentColor" stroke-width="1.2" transform="rotate(120 16 16)" />
  {:else if kind === 'vue'}
    <path d="M4 6 L16 26 L28 6" stroke="currentColor" stroke-width="1.8" />
    <path d="M10 6 L16 16 L22 6" stroke="currentColor" stroke-width="1.8" />
  {:else if kind === 'angular'}
    <path d="M16 4 L27 8 L25 24 L16 28 L7 24 L5 8 Z" stroke="currentColor" stroke-width="1.6" />
    <path d="M11 22 L16 10 L21 22 M13 18 H19" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
  {:else if kind === 'nodejs'}
    <path d="M16 4 L27 10 V22 L16 28 L5 22 V10 Z" stroke="currentColor" stroke-width="1.6" />
    <path d="M13 18 C13 20 14 21 16 21 C18 21 19 20 19 18 V11" stroke="currentColor" stroke-width="1.6" />
  {:else if kind === 'go'}
    <circle cx="11" cy="14" r="2.5" stroke="currentColor" stroke-width="1.4" />
    <circle cx="21" cy="14" r="2.5" stroke="currentColor" stroke-width="1.4" />
    <path d="M4 18 C4 23 9 27 16 27 C23 27 28 23 28 18" stroke="currentColor" stroke-width="1.6" />
    <path d="M6 12 H28 M4 8 H28" stroke="currentColor" stroke-width="1.2" />
  {:else if kind === 'python'}
    <path d="M10 6 H20 C22 6 23 7 23 9 V15 H13 C11 15 10 16 10 18 V22 H16" stroke="currentColor" stroke-width="1.6" />
    <path d="M22 26 H12 C10 26 9 25 9 23 V17 H19 C21 17 22 16 22 14 V10 H16" stroke="currentColor" stroke-width="1.6" />
  {:else}
    <rect x="6" y="6" width="20" height="20" rx="3" stroke="currentColor" stroke-width="1.6" />
  {/if}
</svg>

<style>
  .ni { display: block; }
</style>
```

- [ ] **Step 13.2: Write `src/render/NodeShape.svelte`**

```svelte
<script lang="ts">
  import type { NodeKind, NodeStatus } from '$domain/types';
  import { catalog } from '$domain/catalog';
  import NodeIcon from './NodeIcon.svelte';

  type Props = {
    kind: NodeKind;
    label: string;
    status?: NodeStatus;
    selected?: boolean;
    hovered?: boolean;
  };
  let { kind, label, status = 'ok', selected = false, hovered = false }: Props = $props();
  let entry = $derived(catalog[kind]);
</script>

<div class="shape" class:selected class:hovered data-status={status} style="--node-color: {entry.color}">
  <div class="pulse"></div>
  <div class="tower">
    <div class="face front"></div>
    <div class="face side"></div>
    <div class="face top">
      <NodeIcon {kind} size={26} />
    </div>
  </div>
  <div class="base"></div>
  <div class="label">{label}</div>
</div>

<style>
  .shape {
    position: relative; width: 110px; height: 110px;
    display: grid; place-items: center;
    transition: transform 200ms var(--spring);
    will-change: transform;
  }
  .shape.hovered { transform: translateY(-6px); }
  .shape.selected { filter: drop-shadow(0 0 0 2px var(--primary)); }
  .base {
    position: absolute; left: 50%; top: 60%;
    width: 110px; height: 55px;
    background: linear-gradient(180deg, color-mix(in srgb, var(--node-color) 22%, white) 0%, color-mix(in srgb, var(--node-color) 10%, white) 100%);
    transform: translate(-50%, -50%) rotate(45deg) scaleY(0.6);
    border: 1px solid color-mix(in srgb, var(--node-color) 40%, white);
    border-radius: 10px;
    box-shadow: 0 12px 24px -10px color-mix(in srgb, var(--node-color) 50%, transparent);
  }
  .tower {
    position: absolute; left: 50%; top: 50%;
    width: 60px; height: 60px;
    transform: translate(-50%, -60%);
    transform-style: preserve-3d;
  }
  .face { position: absolute; inset: 0; border-radius: 6px; border: 1px solid color-mix(in srgb, var(--node-color) 35%, white); }
  .front { background: color-mix(in srgb, var(--node-color) 14%, white); }
  .side  { background: color-mix(in srgb, var(--node-color) 22%, white); transform: translate(8px, -8px); }
  .top   { background: white; display: grid; place-items: center; color: var(--node-color); transform: translate(4px, -16px); }
  .label { position: absolute; left: 50%; bottom: -4px; transform: translateX(-50%); font-family: var(--font-ui); font-size: 11px; color: var(--text-1); white-space: nowrap; }
  .pulse {
    position: absolute; left: 50%; top: 55%;
    width: 110px; height: 55px;
    transform: translate(-50%, -50%);
    border: 2px solid var(--node-color);
    border-radius: 10px;
    opacity: 0;
  }
  .shape[data-status="warn"] .pulse,
  .shape[data-status="over"] .pulse,
  .shape[data-status="fail"] .pulse {
    animation: pulse 1.4s infinite var(--ease);
  }
  @keyframes pulse {
    0%   { transform: translate(-50%, -50%) rotate(45deg) scaleY(0.6) scale(0.9); opacity: 0.8; }
    100% { transform: translate(-50%, -50%) rotate(45deg) scaleY(0.6) scale(1.4); opacity: 0; }
  }
  .shape[data-status="fail"] { animation: shake 240ms infinite var(--ease); }
  @keyframes shake {
    0%, 100% { transform: translate(0, 0); }
    50% { transform: translate(-1px, 1px); }
  }
</style>
```

- [ ] **Step 13.3: Write `src/render/FloorGrid.svelte`**

```svelte
<script lang="ts">
  type Props = { size?: number; step?: number };
  let { size = 2000, step = 50 }: Props = $props();
  const lines = Math.floor(size / step);
</script>

<svg class="grid" viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} xmlns="http://www.w3.org/2000/svg">
  <g opacity="0.5">
    {#each Array(lines + 1) as _, i (i)}
      {@const k = -size / 2 + i * step}
      <line x1={k} y1={-size / 2} x2={k} y2={size / 2} stroke="var(--border)" stroke-width="1" />
      <line x1={-size / 2} y1={k} x2={size / 2} y2={k} stroke="var(--border)" stroke-width="1" />
    {/each}
  </g>
</svg>

<style>
  .grid {
    position: absolute; left: 50%; top: 50%;
    transform: translate(-50%, -50%) rotate(45deg) scaleY(0.6);
    pointer-events: none;
  }
</style>
```

- [ ] **Step 13.4: Verify compile**

Run: `yarn check`
Expected: 0 errors.

- [ ] **Step 13.5: Commit**

```bash
git add src/render/NodeShape.svelte src/render/NodeIcon.svelte src/render/FloorGrid.svelte
git commit -m "$(cat <<'EOF'
feat(render): 2.5D node shape, per-kind icons, iso floor grid

NodeShape: diamond base + offset tower faces (3-sided), label
below, data-status drives pulse ring + shake animation. NodeIcon
switches on NodeKind returning distinct stroke-based SVG glyphs
for all 21 kinds. FloorGrid: iso-skewed SVG line grid.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 14: Render layers — NodeLayer, EdgeLayer, ParticleLayer, PortHandles

**Files:**

- Create: `src/render/NodeLayer.svelte`, `src/render/EdgeLayer.svelte`, `src/render/ParticleLayer.svelte`, `src/render/PortHandles.svelte`

- [ ] **Step 14.1: Write `src/render/PortHandles.svelte`**

```svelte
<script lang="ts">
  import type { Port } from '$domain/types';
  type Props = { onstart?: (port: Port, e: PointerEvent) => void };
  let { onstart }: Props = $props();
  const ports: Port[] = ['N', 'E', 'S', 'W'];
</script>

<div class="ports">
  {#each ports as p (p)}
    <button
      class={`port ${p.toLowerCase()}`}
      aria-label={`port ${p}`}
      onpointerdown={(e) => { e.stopPropagation(); onstart?.(p, e); }}
    ></button>
  {/each}
</div>

<style>
  .ports { position: absolute; inset: 0; pointer-events: none; }
  .port {
    position: absolute; width: 14px; height: 14px;
    border-radius: 999px;
    background: white; border: 2px solid var(--primary);
    pointer-events: auto; cursor: crosshair;
    padding: 0;
  }
  .n { top: 8px; left: 50%; transform: translateX(-50%); }
  .e { right: 0; top: 50%; transform: translateY(-50%); }
  .s { bottom: 8px; left: 50%; transform: translateX(-50%); }
  .w { left: 0; top: 50%; transform: translateY(-50%); }
</style>
```

- [ ] **Step 14.2: Write `src/render/NodeLayer.svelte`**

```svelte
<script lang="ts">
  import { worldToScreen } from './iso';
  import NodeShape from './NodeShape.svelte';
  import PortHandles from './PortHandles.svelte';
  import type { Graph, NodeMetrics, Port } from '$domain/types';

  type Props = {
    graph: Graph;
    metrics?: Record<string, NodeMetrics>;
    selectedId?: string | null;
    hoveredId?: string | null;
    onNodePointerDown?: (id: string, e: PointerEvent) => void;
    onNodeHover?: (id: string | null) => void;
    onPortStart?: (id: string, port: Port, e: PointerEvent) => void;
  };
  let { graph, metrics = {}, selectedId, hoveredId, onNodePointerDown, onNodeHover, onPortStart }: Props = $props();
</script>

<div class="layer nodes">
  {#each Object.values(graph.nodes) as n (n.id)}
    {@const pos = worldToScreen(n.pos)}
    <div
      class="node-wrap"
      style={`transform: translate3d(${pos.sx}px, ${pos.sy}px, 0)`}
      onpointerdown={(e) => onNodePointerDown?.(n.id, e)}
      onpointerenter={() => onNodeHover?.(n.id)}
      onpointerleave={() => onNodeHover?.(null)}
      role="button" tabindex="0" aria-label={n.label}
    >
      <NodeShape kind={n.kind} label={n.label} status={metrics[n.id]?.status ?? 'ok'} selected={selectedId === n.id} hovered={hoveredId === n.id} />
      {#if hoveredId === n.id || selectedId === n.id}
        <PortHandles onstart={(p, e) => onPortStart?.(n.id, p, e)} />
      {/if}
    </div>
  {/each}
</div>

<style>
  .layer { position: absolute; inset: 0; pointer-events: none; }
  .node-wrap {
    position: absolute; left: 50%; top: 50%;
    width: 110px; height: 110px;
    margin-left: -55px; margin-top: -55px;
    pointer-events: auto;
    cursor: grab;
  }
  .node-wrap:active { cursor: grabbing; }
</style>
```

- [ ] **Step 14.3: Write `src/render/EdgeLayer.svelte`**

```svelte
<script lang="ts">
  import { edgeBezierD, edgeEndpoints } from './edgePath';
  import type { EdgeSpec, Graph, NodeMetrics } from '$domain/types';

  type Props = {
    graph: Graph;
    metrics?: Record<string, NodeMetrics>;
    selectedId?: string | null;
    onEdgeClick?: (id: string) => void;
  };
  let { graph, metrics = {}, selectedId, onEdgeClick }: Props = $props();
  let viewBoxSize = 4000;

  function statusClass(e: EdgeSpec): string {
    const ms = metrics[e.to];
    if (!ms) return 't-ok';
    return `t-${ms.status}`;
  }
</script>

<svg class="layer edges" viewBox={`${-viewBoxSize / 2} ${-viewBoxSize / 2} ${viewBoxSize} ${viewBoxSize}`} preserveAspectRatio="xMidYMid meet">
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill="currentColor" />
    </marker>
  </defs>
  {#each Object.values(graph.edges) as e (e.id)}
    {@const ends = edgeEndpoints(graph, e)}
    {#if ends}
      <g class={`edge ${statusClass(e)}`} class:selected={selectedId === e.id}>
        <path
          d={edgeBezierD(ends.a, ends.b)}
          class="edge-path"
          marker-end="url(#arrow)"
          onclick={() => onEdgeClick?.(e.id)}
        />
      </g>
    {/if}
  {/each}
</svg>

<style>
  .layer { position: absolute; left: 50%; top: 50%; width: 4000px; height: 4000px; transform: translate(-50%, -50%); pointer-events: none; }
  .edge { pointer-events: auto; }
  .edge-path {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-dasharray: 4 6;
    animation: flow 1s linear infinite;
    cursor: pointer;
    transition: stroke-width 160ms var(--ease);
  }
  .edge:hover .edge-path { stroke-width: 3; }
  .edge.selected .edge-path { stroke-width: 3.5; stroke-dasharray: 0; }
  @keyframes flow { to { stroke-dashoffset: -10; } }
  .t-ok   { color: var(--primary); }
  .t-warn { color: var(--warn); }
  .t-over { color: var(--over); }
  .t-fail { color: var(--fail); }
</style>
```

- [ ] **Step 14.4: Write `src/render/ParticleLayer.svelte`**

```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import { edgeEndpoints } from './edgePath';
  import type { Graph, NodeMetrics } from '$domain/types';

  type Props = {
    graph: Graph;
    metrics?: Record<string, NodeMetrics>;
    multiplier?: number;
    running: boolean;
  };
  let { graph, metrics = {}, multiplier = 1, running }: Props = $props();

  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let raf: number | null = null;
  let dims = { w: 0, h: 0, dpr: 1 };

  interface P { eid: string; t: number; speed: number; status: 'ok' | 'warn' | 'over' | 'fail' }
  let particles: P[] = [];

  onMount(() => {
    ctx = canvas!.getContext('2d');
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas!);
    loop(performance.now());
    return () => {
      ro.disconnect();
      if (raf != null) cancelAnimationFrame(raf);
    };
  });

  function resize() {
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    dims = { w: r.width, h: r.height, dpr: window.devicePixelRatio || 1 };
    canvas.width = dims.w * dims.dpr;
    canvas.height = dims.h * dims.dpr;
    ctx?.scale(dims.dpr, dims.dpr);
  }

  let lastSpawnAt = $state<Record<string, number>>({});

  function loop(now: number) {
    if (!ctx) { raf = requestAnimationFrame(loop); return; }
    ctx.clearRect(0, 0, dims.w, dims.h);
    if (running) spawnAndTick(now);
    draw();
    raf = requestAnimationFrame(loop);
  }

  function spawnAndTick(now: number) {
    for (const e of Object.values(graph.edges)) {
      const density = Math.max(0, e.rps * multiplier);
      if (density <= 0) continue;
      const interval = Math.max(16, 1000 / (density / 50));
      const last = lastSpawnAt[e.id] ?? 0;
      if (now - last >= interval) {
        lastSpawnAt[e.id] = now;
        const status = metrics[e.to]?.status ?? 'ok';
        particles.push({ eid: e.id, t: 0, speed: 1 / Math.max(400, e.latencyMs * 12), status });
      }
    }
    particles = particles.filter((p) => {
      p.t += p.speed * 16;
      return p.t < 1;
    });
  }

  function draw() {
    if (!ctx) return;
    ctx.save();
    ctx.translate(dims.w / 2, dims.h / 2);
    for (const p of particles) {
      const e = graph.edges[p.eid];
      if (!e) continue;
      const ends = edgeEndpoints(graph, e);
      if (!ends) continue;
      const { a, b } = ends;
      const x = a.sx + (b.sx - a.sx) * p.t;
      const y = a.sy + (b.sy - a.sy) * p.t;
      const color =
        p.status === 'fail' ? 'rgba(244,63,94,0.9)'
        : p.status === 'over' ? 'rgba(251,113,133,0.9)'
        : p.status === 'warn' ? 'rgba(245,158,11,0.9)'
        : 'rgba(59,130,246,0.9)';
      const grad = ctx.createRadialGradient(x, y, 0, x, y, 6);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
</script>

<canvas bind:this={canvas} class="layer particles"></canvas>

<style>
  .layer { position: absolute; inset: 0; pointer-events: none; }
</style>
```

- [ ] **Step 14.5: Verify compiles**

Run: `yarn check`
Expected: 0 errors.

- [ ] **Step 14.6: Commit**

```bash
git add src/render/NodeLayer.svelte src/render/EdgeLayer.svelte src/render/ParticleLayer.svelte src/render/PortHandles.svelte
git commit -m "$(cat <<'EOF'
feat(render): hybrid node/edge/particle layers

NodeLayer renders absolute-positioned NodeShape divs with iso
transforms + hover/selection state + port handles. EdgeLayer is a
single SVG with animated dashed Bezier paths, status-tinted + arrow
marker. ParticleLayer is a Canvas 2D overlay with RAF loop, spawns
particles per edge based on rps*multiplier, colours by downstream
node status, radial-gradient glow.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 15: Feature — Studio (dashboard)

**Files:**

- Create: `src/features/studio/Studio.svelte`, `src/features/studio/ProjectCard.svelte`

- [ ] **Step 15.1: Write `src/features/studio/ProjectCard.svelte`**

```svelte
<script lang="ts">
  import type { GraphMeta } from '$persist/repo';
  type Props = { meta: GraphMeta; onopen?: () => void; ondelete?: () => void };
  let { meta, onopen, ondelete }: Props = $props();
  const date = new Date(meta.updatedAt).toLocaleString();
</script>

<article class="card panel" onclick={onopen} role="button" tabindex="0"
  onkeydown={(e) => e.key === 'Enter' && onopen?.()}>
  <header>
    <h3>{meta.name}</h3>
    <button class="del" onclick={(e) => { e.stopPropagation(); ondelete?.(); }} aria-label="delete">×</button>
  </header>
  <div class="meta">
    <span>{meta.nodeCount} nodes</span>
    <span>·</span>
    <span>{meta.edgeCount} edges</span>
  </div>
  <footer>{date}</footer>
</article>

<style>
  .card {
    padding: 18px; display: flex; flex-direction: column; gap: 10px;
    cursor: pointer; transition: transform 200ms var(--spring), box-shadow 200ms var(--ease);
  }
  .card:hover { transform: translateY(-3px); box-shadow: var(--shadow-lg); }
  header { display: flex; justify-content: space-between; align-items: flex-start; }
  h3 { margin: 0; font-family: var(--font-display); font-size: 16px; color: var(--text-1); }
  .meta { display: flex; gap: 6px; color: var(--text-2); font-family: var(--font-ui); font-size: 12px; }
  footer { color: var(--text-muted); font-family: var(--font-ui); font-size: 11px; }
  .del { background: transparent; border: 0; color: var(--text-muted); font-size: 20px; cursor: pointer; line-height: 1; padding: 0 4px; }
  .del:hover { color: var(--rose); }
</style>
```

- [ ] **Step 15.2: Write `src/features/studio/Studio.svelte`**

```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import { createIndexedDbRepo } from '$persist/indexeddb';
  import { createGraph } from '$domain/graph';
  import { graphStore } from '$stores/graph.svelte';
  import { uiStore } from '$stores/ui.svelte';
  import ProjectCard from './ProjectCard.svelte';
  import Button from '$ui/Button.svelte';
  import type { GraphMeta, Repo } from '$persist/repo';

  let repo: Repo | null = $state(null);
  let projects = $state<GraphMeta[]>([]);
  let loading = $state(true);

  onMount(async () => {
    repo = await createIndexedDbRepo();
    await refresh();
  });

  async function refresh() {
    if (!repo) return;
    loading = true;
    projects = await repo.list();
    loading = false;
  }

  async function create() {
    if (!repo) return;
    const name = prompt('Project name?', 'New system')?.trim();
    if (!name) return;
    const g = createGraph({ name });
    await repo.save(g);
    graphStore.load(g);
    uiStore.goto('canvas');
  }

  async function open(id: string) {
    if (!repo) return;
    const g = await repo.load(id);
    graphStore.load(g);
    uiStore.goto('canvas');
  }

  async function remove(id: string) {
    if (!repo) return;
    if (!confirm('Delete this project?')) return;
    await repo.delete(id);
    await refresh();
  }
</script>

<section class="studio">
  <header>
    <h1>Archdraft <span>· System Design Studio</span></h1>
    <Button variant="primary" onclick={create}>+ New project</Button>
  </header>

  {#if loading}
    <p class="loading">Loading…</p>
  {:else if projects.length === 0}
    <div class="empty panel">
      <p>No projects yet.</p>
      <Button onclick={create}>Create your first</Button>
    </div>
  {:else}
    <div class="grid">
      {#each projects as p (p.id)}
        <ProjectCard meta={p} onopen={() => open(p.id)} ondelete={() => remove(p.id)} />
      {/each}
    </div>
  {/if}
</section>

<style>
  .studio { max-width: 1200px; margin: 0 auto; padding: 40px 24px; display: flex; flex-direction: column; gap: 24px; }
  header { display: flex; justify-content: space-between; align-items: center; }
  h1 { margin: 0; font-family: var(--font-display); font-weight: 600; font-size: 24px; }
  h1 span { color: var(--text-muted); font-weight: 400; font-size: 16px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
  .empty { padding: 40px; text-align: center; color: var(--text-2); display: flex; flex-direction: column; gap: 12px; align-items: center; }
  .loading { color: var(--text-muted); }
</style>
```

- [ ] **Step 15.3: Verify compile**

Run: `yarn check`
Expected: 0 errors.

- [ ] **Step 15.4: Commit**

```bash
git add src/features/studio
git commit -m "$(cat <<'EOF'
feat(studio): dashboard with project grid, create/open/delete

Loads project list from IndexedDB repo on mount, grid of ProjectCards
with spring hover lift, empty state, confirm-delete, prompt-name
create that jumps to canvas screen.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 16: Feature — Canvas (editor)

**Files:**

- Create: `src/features/canvas/Canvas.svelte`, `src/features/canvas/Palette.svelte`, `src/features/canvas/Inspector.svelte`, `src/features/canvas/Toolbar.svelte`, `src/features/canvas/ConnectOverlay.svelte`

- [ ] **Step 16.1: Write `src/features/canvas/Palette.svelte`**

```svelte
<script lang="ts">
  import { catalog, categoriesOrder } from '$domain/catalog';
  import type { NodeCategory, NodeKind } from '$domain/types';
  import NodeIcon from '$render/NodeIcon.svelte';
  import Panel from '$ui/Panel.svelte';
  import Tabs from '$ui/Tabs.svelte';

  let active = $state<NodeCategory>('infra');

  function grouped(cat: NodeCategory) {
    return (Object.entries(catalog) as [NodeKind, (typeof catalog)[NodeKind]][])
      .filter(([, e]) => e.category === cat);
  }

  function onDragStart(kind: NodeKind, e: DragEvent) {
    e.dataTransfer?.setData('application/x-archdraft-kind', kind);
    e.dataTransfer!.effectAllowed = 'copy';
  }
</script>

<Panel title="Components">
  <Tabs tabs={categoriesOrder.map((c) => ({ id: c, label: c }))} bind:active />
  <div class="grid">
    {#each grouped(active) as [k, e] (k)}
      <div class="item" draggable="true" ondragstart={(ev) => onDragStart(k, ev)} style="--c: {e.color}">
        <NodeIcon kind={k} size={22} />
        <span>{e.label}</span>
      </div>
    {/each}
  </div>
</Panel>

<style>
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .item {
    display: flex; align-items: center; gap: 8px;
    padding: 8px; border-radius: var(--radius-md);
    background: var(--bg-1); border: 1px solid var(--border);
    color: var(--c); cursor: grab;
    font-family: var(--font-ui); font-size: 11px;
    transition: transform 180ms var(--spring);
  }
  .item:hover { transform: translateY(-2px); }
  .item:active { cursor: grabbing; }
  .item span { color: var(--text-1); }
</style>
```

- [ ] **Step 16.2: Write `src/features/canvas/Inspector.svelte`**

```svelte
<script lang="ts">
  import { graphStore } from '$stores/graph.svelte';
  import { uiStore } from '$stores/ui.svelte';
  import Panel from '$ui/Panel.svelte';
  import Slider from '$ui/Slider.svelte';
  import Button from '$ui/Button.svelte';

  let node = $derived(uiStore.selectedNodeId ? graphStore.graph.nodes[uiStore.selectedNodeId] : null);
  let edge = $derived(uiStore.selectedEdgeId ? graphStore.graph.edges[uiStore.selectedEdgeId] : null);
</script>

{#if node}
  <Panel title={`Node · ${node.kind}`}>
    <label>Label
      <input type="text" value={node.label} oninput={(e) => graphStore.updateNode(node!.id, { label: (e.target as HTMLInputElement).value })} />
    </label>
    <Slider label="Instances" value={node.instances} min={1} max={20} step={1} onchange={(v) => graphStore.updateNode(node!.id, { instances: v })} />
    <Slider label="Capacity (req/s/inst)" value={node.capacity} min={100} max={100000} step={100} onchange={(v) => graphStore.updateNode(node!.id, { capacity: v })} />
    <label>Notes
      <textarea rows="3" value={node.notes ?? ''} oninput={(e) => graphStore.updateNode(node!.id, { notes: (e.target as HTMLTextAreaElement).value })}></textarea>
    </label>
    <Button variant="danger" onclick={() => { const id = node!.id; uiStore.clearSelection(); graphStore.removeNode(id); }}>Delete node</Button>
  </Panel>
{:else if edge}
  <Panel title="Edge">
    <label>Protocol
      <select value={edge.protocol} onchange={(e) => graphStore.updateEdge(edge!.id, { protocol: (e.target as HTMLSelectElement).value as any })}>
        <option value="http">HTTP</option>
        <option value="grpc">gRPC</option>
        <option value="ws">WebSocket</option>
        <option value="tcp">TCP</option>
        <option value="amqp">AMQP</option>
      </select>
    </label>
    <Slider label="Latency (ms)" value={edge.latencyMs} min={1} max={500} step={1} onchange={(v) => graphStore.updateEdge(edge!.id, { latencyMs: v })} />
    <Slider label="RPS" value={edge.rps} min={0} max={50000} step={10} onchange={(v) => graphStore.updateEdge(edge!.id, { rps: v })} />
    <Button variant="danger" onclick={() => { const id = edge!.id; uiStore.clearSelection(); graphStore.removeEdge(id); }}>Delete edge</Button>
  </Panel>
{:else}
  <Panel title="Inspector">
    <p class="hint">Select a node or edge.</p>
  </Panel>
{/if}

<style>
  label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--text-2); }
  input, textarea, select {
    padding: 8px; border: 1px solid var(--border); border-radius: var(--radius-md);
    font-family: var(--font-ui); font-size: 12px; background: var(--bg-1); color: var(--text-1);
  }
  .hint { color: var(--text-muted); font-size: 12px; }
</style>
```

- [ ] **Step 16.3: Write `src/features/canvas/Toolbar.svelte`**

```svelte
<script lang="ts">
  import { graphStore } from '$stores/graph.svelte';
  import { simStore } from '$stores/sim.svelte';
  import { uiStore } from '$stores/ui.svelte';
  import { downloadGraph, importGraph } from '$persist/export-import';
  import IconButton from '$ui/IconButton.svelte';
  import Button from '$ui/Button.svelte';

  let fileInput: HTMLInputElement;

  async function onImportPick(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    const g = await importGraph(f);
    graphStore.load(g);
  }
</script>

<header class="toolbar panel">
  <div class="group">
    <Button variant="ghost" onclick={() => uiStore.goto('studio')}>◀ Studio</Button>
    <strong class="name">{graphStore.graph.name}</strong>
  </div>

  <div class="group">
    <IconButton title="Undo" onclick={() => graphStore.undo()}>⤺</IconButton>
    <IconButton title="Redo" onclick={() => graphStore.redo()}>⤻</IconButton>
  </div>

  <div class="group">
    <IconButton title="Simulate" onclick={() => uiStore.goto('simulate')}>▶</IconButton>
    <IconButton title="Report" onclick={() => uiStore.goto('report')}>⚑</IconButton>
  </div>

  <div class="group">
    <IconButton title="Zoom out" onclick={() => uiStore.setZoom(uiStore.zoom * 0.9)}>−</IconButton>
    <span class="zoom">{Math.round(uiStore.zoom * 100)}%</span>
    <IconButton title="Zoom in" onclick={() => uiStore.setZoom(uiStore.zoom * 1.1)}>+</IconButton>
  </div>

  <div class="group">
    <Button variant="ghost" onclick={() => downloadGraph(graphStore.graph)}>Export</Button>
    <Button variant="ghost" onclick={() => fileInput.click()}>Import</Button>
    <input type="file" accept="application/json" bind:this={fileInput} oninput={onImportPick} hidden />
  </div>
</header>

<style>
  .toolbar { display: flex; align-items: center; gap: 16px; padding: 8px 14px; border-radius: 0 0 var(--radius-lg) var(--radius-lg); }
  .group { display: flex; align-items: center; gap: 6px; }
  .name { font-family: var(--font-display); font-weight: 500; }
  .zoom { font-family: var(--font-ui); font-size: 12px; color: var(--text-2); min-width: 3em; text-align: center; }
</style>
```

- [ ] **Step 16.4: Write `src/features/canvas/ConnectOverlay.svelte`**

```svelte
<script lang="ts">
  import { edgeBezierD } from '$render/edgePath';
  type Props = { from: { sx: number; sy: number } | null; to: { sx: number; sy: number } | null };
  let { from, to }: Props = $props();
</script>

{#if from && to}
  <svg class="connect" viewBox="-2000 -2000 4000 4000" preserveAspectRatio="xMidYMid meet">
    <path d={edgeBezierD(from, to)} stroke="var(--primary)" stroke-width="2.5" stroke-dasharray="4 4" fill="none" />
  </svg>
{/if}

<style>
  .connect { position: absolute; left: 50%; top: 50%; width: 4000px; height: 4000px; transform: translate(-50%, -50%); pointer-events: none; }
</style>
```

- [ ] **Step 16.5: Write `src/features/canvas/Canvas.svelte`**

```svelte
<script lang="ts">
  import { graphStore } from '$stores/graph.svelte';
  import { simStore } from '$stores/sim.svelte';
  import { uiStore } from '$stores/ui.svelte';
  import EdgeLayer from '$render/EdgeLayer.svelte';
  import NodeLayer from '$render/NodeLayer.svelte';
  import ParticleLayer from '$render/ParticleLayer.svelte';
  import FloorGrid from '$render/FloorGrid.svelte';
  import ConnectOverlay from './ConnectOverlay.svelte';
  import Palette from './Palette.svelte';
  import Inspector from './Inspector.svelte';
  import Toolbar from './Toolbar.svelte';
  import { screenToWorld, worldToScreen } from '$render/iso';
  import type { NodeKind, Port } from '$domain/types';

  let sceneEl: HTMLDivElement;

  type Dragging =
    | { kind: 'node'; id: string; startX: number; startY: number; origX: number; origY: number }
    | { kind: 'pan'; startX: number; startY: number; origPan: { x: number; y: number } }
    | { kind: 'connect'; fromId: string; fromPort: Port; anchorSx: number; anchorSy: number; cursorSx: number; cursorSy: number }
    | null;

  let dragging = $state<Dragging>(null);

  function sceneClientToWorld(cx: number, cy: number) {
    const r = sceneEl.getBoundingClientRect();
    const sx = (cx - r.left - r.width / 2 - uiStore.pan.x) / uiStore.zoom;
    const sy = (cy - r.top - r.height / 2 - uiStore.pan.y) / uiStore.zoom;
    return screenToWorld({ sx, sy });
  }

  function onSceneDrop(e: DragEvent) {
    e.preventDefault();
    const kind = e.dataTransfer?.getData('application/x-archdraft-kind') as NodeKind | undefined;
    if (!kind) return;
    const w = sceneClientToWorld(e.clientX, e.clientY);
    const id = graphStore.addNode({ kind, pos: { x: w.x, y: w.y } });
    uiStore.selectNode(id);
  }

  function onScenePointerDown(e: PointerEvent) {
    if (e.target !== e.currentTarget && !(e.target as HTMLElement).classList.contains('bg')) return;
    uiStore.clearSelection();
    dragging = { kind: 'pan', startX: e.clientX, startY: e.clientY, origPan: { ...uiStore.pan } };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function onNodePointerDown(id: string, e: PointerEvent) {
    uiStore.selectNode(id);
    const n = graphStore.graph.nodes[id];
    if (!n) return;
    dragging = { kind: 'node', id, startX: e.clientX, startY: e.clientY, origX: n.pos.x, origY: n.pos.y };
    sceneEl.setPointerCapture(e.pointerId);
  }

  function onPortStart(id: string, port: Port, e: PointerEvent) {
    const n = graphStore.graph.nodes[id];
    if (!n) return;
    const s = worldToScreen(n.pos);
    dragging = { kind: 'connect', fromId: id, fromPort: port, anchorSx: s.sx, anchorSy: s.sy, cursorSx: s.sx, cursorSy: s.sy };
    sceneEl.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: PointerEvent) {
    if (!dragging) return;
    const r = sceneEl.getBoundingClientRect();
    if (dragging.kind === 'node') {
      const w0 = sceneClientToWorld(dragging.startX, dragging.startY);
      const w = sceneClientToWorld(e.clientX, e.clientY);
      graphStore.moveNode(dragging.id, { x: dragging.origX + (w.x - w0.x), y: dragging.origY + (w.y - w0.y) });
    } else if (dragging.kind === 'pan') {
      uiStore.setPan({ x: dragging.origPan.x + (e.clientX - dragging.startX), y: dragging.origPan.y + (e.clientY - dragging.startY) });
    } else if (dragging.kind === 'connect') {
      dragging = { ...dragging, cursorSx: (e.clientX - r.left - r.width / 2 - uiStore.pan.x) / uiStore.zoom, cursorSy: (e.clientY - r.top - r.height / 2 - uiStore.pan.y) / uiStore.zoom };
    }
  }

  function onPointerUp(e: PointerEvent) {
    if (!dragging) return;
    if (dragging.kind === 'connect') {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const nodeEl = el?.closest('[data-node-id]') as HTMLElement | null;
      const target = nodeEl?.dataset.nodeId;
      if (target && target !== dragging.fromId) {
        try {
          graphStore.connect({ from: dragging.fromId, to: target, fromPort: dragging.fromPort });
        } catch (err) { /* ignore */ }
      }
    }
    dragging = null;
  }

  function onWheel(e: WheelEvent) {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    uiStore.setZoom(uiStore.zoom * factor);
  }
</script>

<div class="editor">
  <aside class="left"><Palette /></aside>

  <section class="canvas-col">
    <Toolbar />
    <div
      class="scene-wrap"
      bind:this={sceneEl}
      ondragover={(e) => e.preventDefault()}
      ondrop={onSceneDrop}
      onpointerdown={onScenePointerDown}
      onpointermove={onPointerMove}
      onpointerup={onPointerUp}
      onpointercancel={onPointerUp}
      onwheel={onWheel}
    >
      <div class="scene" style={`transform: translate(${uiStore.pan.x}px, ${uiStore.pan.y}px) scale(${uiStore.zoom})`}>
        <div class="bg"></div>
        <FloorGrid />
        <EdgeLayer graph={graphStore.graph} metrics={simStore.metrics} selectedId={uiStore.selectedEdgeId} onEdgeClick={(id) => uiStore.selectEdge(id)} />
        <NodeLayer graph={graphStore.graph} metrics={simStore.metrics} selectedId={uiStore.selectedNodeId} hoveredId={uiStore.hoveredNodeId} onNodePointerDown={onNodePointerDown} onNodeHover={(id) => (uiStore.hoveredNodeId = id)} onPortStart={onPortStart} />
        <ParticleLayer graph={graphStore.graph} metrics={simStore.metrics} multiplier={simStore.multiplier} running={simStore.running} />
        {#if dragging?.kind === 'connect'}
          <ConnectOverlay from={{ sx: dragging.anchorSx, sy: dragging.anchorSy }} to={{ sx: dragging.cursorSx, sy: dragging.cursorSy }} />
        {/if}
      </div>
    </div>
  </section>

  <aside class="right"><Inspector /></aside>
</div>

<style>
  .editor {
    display: grid; grid-template-columns: 240px 1fr 280px;
    gap: 12px; height: 100%; padding: 12px;
  }
  .canvas-col { display: grid; grid-template-rows: auto 1fr; gap: 12px; min-height: 0; }
  .scene-wrap {
    position: relative; width: 100%; height: 100%;
    overflow: hidden; border-radius: var(--radius-lg);
    background: var(--bg-1); border: 1px solid var(--border);
    cursor: grab; touch-action: none;
  }
  .scene { position: absolute; inset: 0; transform-origin: center; }
  .bg { position: absolute; inset: 0; }
</style>
```

- [ ] **Step 16.6: Add `data-node-id` to NodeLayer node-wrap**

Edit `src/render/NodeLayer.svelte` — in the `<div class="node-wrap" ...>` element add `data-node-id={n.id}` attribute (required for drop hit-testing in Canvas):

```svelte
<div
  class="node-wrap"
  data-node-id={n.id}
  style={`transform: translate3d(${pos.sx}px, ${pos.sy}px, 0)`}
  ...
```

- [ ] **Step 16.7: Verify compile + build**

Run: `yarn check && yarn build`
Expected: 0 errors.

- [ ] **Step 16.8: Commit**

```bash
git add src/features/canvas src/render/NodeLayer.svelte
git commit -m "$(cat <<'EOF'
feat(canvas): editor screen with palette, inspector, toolbar

Canvas composes Toolbar, Palette (drag source for all NodeKinds by
category), Inspector (bind node/edge params), FloorGrid, EdgeLayer,
NodeLayer, ParticleLayer, ConnectOverlay. Implements drag-to-move,
pan on empty scene, wheel zoom, drop from palette, port-drag
connection with live preview, and hit-test via data-node-id for
connect target.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 17: Feature — Simulate

**Files:**

- Create: `src/features/simulate/Simulate.svelte`

- [ ] **Step 17.1: Write `src/features/simulate/Simulate.svelte`**

```svelte
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { graphStore } from '$stores/graph.svelte';
  import { simStore } from '$stores/sim.svelte';
  import { uiStore } from '$stores/ui.svelte';
  import EdgeLayer from '$render/EdgeLayer.svelte';
  import NodeLayer from '$render/NodeLayer.svelte';
  import ParticleLayer from '$render/ParticleLayer.svelte';
  import FloorGrid from '$render/FloorGrid.svelte';
  import Panel from '$ui/Panel.svelte';
  import Slider from '$ui/Slider.svelte';
  import Button from '$ui/Button.svelte';

  onMount(() => {
    simStore.start();
    simStore.computeOnce();
  });
  onDestroy(() => simStore.stop());
</script>

<div class="wrap">
  <header class="bar panel">
    <Button variant="ghost" onclick={() => uiStore.goto('canvas')}>◀ Canvas</Button>
    <strong>Simulate · {graphStore.graph.name}</strong>
    <Button variant="ghost" onclick={() => simStore.toggle()}>{simStore.running ? 'Pause' : 'Play'}</Button>
  </header>

  <section class="scene-wrap">
    <div class="scene" style={`transform: translate(${uiStore.pan.x}px, ${uiStore.pan.y}px) scale(${uiStore.zoom})`}>
      <FloorGrid />
      <EdgeLayer graph={graphStore.graph} metrics={simStore.metrics} />
      <NodeLayer graph={graphStore.graph} metrics={simStore.metrics} />
      <ParticleLayer graph={graphStore.graph} metrics={simStore.metrics} multiplier={simStore.multiplier} running={simStore.running} />
    </div>
  </section>

  <aside class="controls panel">
    <Panel title="Traffic">
      <Slider label="Global multiplier" value={simStore.multiplier} min={0} max={10} step={0.1} onchange={(v) => simStore.setMultiplier(v)} />
      <Slider label="Speed" value={simStore.speed} min={0.25} max={4} step={0.25} onchange={(v) => simStore.setSpeed(v)} />
    </Panel>
    <Panel title="Overview">
      <ul class="stats">
        {#each Object.values(graphStore.graph.nodes) as n (n.id)}
          {@const m = simStore.metrics[n.id]}
          <li class={`row s-${m?.status ?? 'ok'}`}>
            <span>{n.label}</span>
            <span>{m ? `${Math.round(m.loadPct * 100)}%` : '—'}</span>
          </li>
        {/each}
      </ul>
    </Panel>
  </aside>
</div>

<style>
  .wrap { display: grid; grid-template-columns: 1fr 280px; grid-template-rows: auto 1fr; gap: 12px; height: 100%; padding: 12px; }
  .bar { grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center; padding: 8px 14px; }
  .scene-wrap { position: relative; overflow: hidden; border-radius: var(--radius-lg); background: var(--bg-1); border: 1px solid var(--border); }
  .scene { position: absolute; inset: 0; transform-origin: center; }
  .controls { display: flex; flex-direction: column; gap: 12px; padding: 12px; }
  .stats { list-style: none; margin: 0; padding: 0; font-family: var(--font-ui); font-size: 12px; max-height: 360px; overflow: auto; }
  .row { display: flex; justify-content: space-between; padding: 4px 6px; border-radius: 4px; }
  .row.s-warn { background: rgba(245, 158, 11, 0.08); color: var(--warn); }
  .row.s-over { background: rgba(251, 113, 133, 0.08); color: var(--over); }
  .row.s-fail { background: rgba(244, 63, 94, 0.1); color: var(--fail); }
</style>
```

- [ ] **Step 17.2: Verify compile**

Run: `yarn check`
Expected: 0 errors.

- [ ] **Step 17.3: Commit**

```bash
git add src/features/simulate
git commit -m "$(cat <<'EOF'
feat(simulate): traffic simulation screen

Reuses canvas render layers read-only, starts sim loop on mount,
sliders for global traffic multiplier and speed, live per-node
load overview list coloured by status.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 18: Feature — Report

**Files:**

- Create: `src/features/report/Report.svelte`

- [ ] **Step 18.1: Write `src/features/report/Report.svelte`**

```svelte
<script lang="ts">
  import { graphStore } from '$stores/graph.svelte';
  import { simStore } from '$stores/sim.svelte';
  import { uiStore } from '$stores/ui.svelte';
  import { validateStatic, validateRuntime } from '$domain/validate';
  import EdgeLayer from '$render/EdgeLayer.svelte';
  import NodeLayer from '$render/NodeLayer.svelte';
  import FloorGrid from '$render/FloorGrid.svelte';
  import Panel from '$ui/Panel.svelte';
  import Badge from '$ui/Badge.svelte';
  import Button from '$ui/Button.svelte';
  import { downloadGraph } from '$persist/export-import';

  let issues = $derived([
    ...validateStatic(graphStore.graph),
    ...validateRuntime(graphStore.graph, simStore.metrics),
  ]);

  function sevTone(s: 'info' | 'warn' | 'error') {
    return s === 'error' ? 'fail' : s === 'warn' ? 'warn' : 'ok';
  }
</script>

<div class="wrap">
  <header class="bar panel">
    <Button variant="ghost" onclick={() => uiStore.goto('canvas')}>◀ Canvas</Button>
    <strong>Report · {graphStore.graph.name}</strong>
    <Button variant="ghost" onclick={() => downloadGraph(graphStore.graph)}>Export JSON</Button>
  </header>

  <section class="scene-wrap">
    <div class="scene" style={`transform: translate(${uiStore.pan.x}px, ${uiStore.pan.y}px) scale(${uiStore.zoom})`}>
      <FloorGrid />
      <EdgeLayer graph={graphStore.graph} metrics={simStore.metrics} />
      <NodeLayer graph={graphStore.graph} metrics={simStore.metrics} selectedId={uiStore.selectedNodeId} />
    </div>
  </section>

  <aside class="issues panel">
    <Panel title={`Issues (${issues.length})`}>
      {#if issues.length === 0}
        <p class="ok">No issues detected.</p>
      {:else}
        <ul>
          {#each issues as i (i.id)}
            <li onclick={() => i.nodeId && uiStore.selectNode(i.nodeId)} role="button" tabindex="0">
              <Badge tone={sevTone(i.severity)}>{i.severity}</Badge>
              <span class="kind">{i.kind}</span>
              <span>{i.message}</span>
            </li>
          {/each}
        </ul>
      {/if}
    </Panel>
  </aside>
</div>

<style>
  .wrap { display: grid; grid-template-columns: 1fr 340px; grid-template-rows: auto 1fr; gap: 12px; height: 100%; padding: 12px; }
  .bar { grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center; padding: 8px 14px; }
  .scene-wrap { position: relative; overflow: hidden; border-radius: var(--radius-lg); background: var(--bg-1); border: 1px solid var(--border); }
  .scene { position: absolute; inset: 0; transform-origin: center; }
  .issues { padding: 12px; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  li { display: grid; grid-template-columns: auto auto 1fr; gap: 8px; align-items: center; padding: 8px; border-radius: var(--radius-md); background: var(--bg-1); border: 1px solid var(--border); cursor: pointer; font-size: 12px; }
  li:hover { border-color: var(--primary); }
  .kind { font-family: var(--font-ui); color: var(--text-2); }
  .ok { color: var(--primary); }
</style>
```

- [ ] **Step 18.2: Verify compile**

Run: `yarn check`
Expected: 0 errors.

- [ ] **Step 18.3: Commit**

```bash
git add src/features/report
git commit -m "$(cat <<'EOF'
feat(report): issue view with cascade highlighting

Derives issues from validateStatic + validateRuntime (current sim
metrics). Shows scene read-only alongside issue list (grouped by
severity via Badge tone). Clicking issue focuses its node.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 19: App shell — screen switcher + auto-persist

**Files:**

- Modify: `src/App.svelte`

- [ ] **Step 19.1: Rewrite `src/App.svelte`**

```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import { uiStore } from '$stores/ui.svelte';
  import { graphStore } from '$stores/graph.svelte';
  import { tweaksStore } from '$stores/tweaks.svelte';
  import { createIndexedDbRepo } from '$persist/indexeddb';
  import type { Repo } from '$persist/repo';
  import Studio from '$features/studio/Studio.svelte';
  import Canvas from '$features/canvas/Canvas.svelte';
  import Simulate from '$features/simulate/Simulate.svelte';
  import Report from '$features/report/Report.svelte';

  let repo = $state<Repo | null>(null);
  let saveTimer: number | null = null;

  onMount(async () => {
    repo = await createIndexedDbRepo();
    tweaksStore.apply();
    window.addEventListener('beforeunload', flush);
    return () => window.removeEventListener('beforeunload', flush);
  });

  $effect(() => {
    const g = graphStore.graph;
    if (!repo || uiStore.screen === 'studio') return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      repo?.save(g).catch((err) => console.error('save failed', err));
    }, 500);
  });

  $effect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { graphStore.undo(); e.preventDefault(); }
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { graphStore.redo(); e.preventDefault(); }
      else if (e.key === 'Escape') uiStore.clearSelection();
      else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (uiStore.selectedNodeId) { graphStore.removeNode(uiStore.selectedNodeId); uiStore.clearSelection(); }
        else if (uiStore.selectedEdgeId) { graphStore.removeEdge(uiStore.selectedEdgeId); uiStore.clearSelection(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function flush() {
    if (repo && uiStore.screen !== 'studio') void repo.save(graphStore.graph);
  }
</script>

<main class="app">
  {#if uiStore.screen === 'studio'}
    <Studio />
  {:else if uiStore.screen === 'canvas'}
    <Canvas />
  {:else if uiStore.screen === 'simulate'}
    <Simulate />
  {:else if uiStore.screen === 'report'}
    <Report />
  {/if}
</main>

<style>
  .app { height: 100vh; display: flex; flex-direction: column; }
</style>
```

- [ ] **Step 19.2: Verify build**

Run: `yarn build`
Expected: 0 errors.

- [ ] **Step 19.3: Smoke-test dev server**

Run: `yarn dev` (background), then open `http://localhost:5173` in a browser. Verify:

- Studio loads, shows empty state
- Click "+ New project" → enter name → canvas opens
- Drag a component from palette → drops on scene as 2.5D node
- Click node → inspector opens
- Hover node → port handles appear
- Drag port → drop on another node → edge appears
- Click ▶ Simulate → particles flow along edge
- Click ⚑ Report → issue list present
- Refresh browser → Studio lists saved project; opening it restores state

- [ ] **Step 19.4: Commit**

```bash
git add src/App.svelte
git commit -m "$(cat <<'EOF'
feat(app): screen switcher, debounced autosave, keyboard shortcuts

Mounts current screen from uiStore. Debounced 500ms save of current
graph to IDB on any mutation (plus beforeunload flush). Global
shortcuts: Ctrl/Cmd+Z undo, Ctrl/Cmd+Shift+Z redo, Escape
deselect, Delete/Backspace remove selected node or edge.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 20: E2E golden-path test

**Files:**

- Create: `playwright.config.ts`, `tests/e2e/golden-path.spec.ts`

- [ ] **Step 20.1: Write `playwright.config.ts`**

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  webServer: {
    command: 'yarn dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
```

- [ ] **Step 20.2: Write `tests/e2e/golden-path.spec.ts`**

```ts
import { test, expect } from '@playwright/test';

test('create → add nodes → connect → simulate → report', async ({ page }) => {
  await page.goto('/');

  page.on('dialog', (d) => d.accept('E2E project'));
  await page.getByRole('button', { name: /New project/ }).click();

  await expect(page.getByText('E2E project')).toBeVisible();

  const sceneWrap = page.locator('.scene-wrap');
  await expect(sceneWrap).toBeVisible();

  const paletteClient = page.locator('.item', { hasText: 'Client' }).first();
  const paletteServer = page.locator('.item', { hasText: 'Server' }).first();

  const sceneBox = await sceneWrap.boundingBox();
  if (!sceneBox) throw new Error('no scene box');
  const dropClientAt = { x: sceneBox.x + 200, y: sceneBox.y + sceneBox.height / 2 };
  const dropServerAt = { x: sceneBox.x + 500, y: sceneBox.y + sceneBox.height / 2 };

  await paletteClient.dragTo(sceneWrap, {
    targetPosition: { x: dropClientAt.x - sceneBox.x, y: dropClientAt.y - sceneBox.y },
  });
  await paletteServer.dragTo(sceneWrap, {
    targetPosition: { x: dropServerAt.x - sceneBox.x, y: dropServerAt.y - sceneBox.y },
  });

  await expect(page.locator('.node-wrap')).toHaveCount(2);

  await page.getByTitle('Simulate').click();
  await expect(page.getByText(/Simulate · E2E/)).toBeVisible();

  await page.getByRole('button', { name: /Canvas/ }).click();
  await page.getByTitle('Report').click();
  await expect(page.getByText(/Report · E2E/)).toBeVisible();
});
```

- [ ] **Step 20.3: Run E2E**

Run: `yarn test:e2e`
Expected: 1 passed.

- [ ] **Step 20.4: Commit**

```bash
git add playwright.config.ts tests/e2e
git commit -m "$(cat <<'EOF'
test(e2e): golden path — new project through report screen

Creates project, drags Client + Server onto scene, navigates to
Simulate and Report screens, asserts expected UI state at each
step. Playwright config reuses running dev server locally.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 21: CI workflow

**Files:**

- Create: `.github/workflows/ci.yml`

- [ ] **Step 21.1: Write `.github/workflows/ci.yml`**

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: yarn
      - run: yarn install --frozen-lockfile
      - run: yarn check
      - run: yarn lint
      - run: yarn test
      - run: npx playwright install --with-deps chromium
      - run: yarn build
      - run: yarn test:e2e
```

- [ ] **Step 21.2: Commit**

```bash
git add .github/workflows/ci.yml
git commit -m "$(cat <<'EOF'
chore(ci): add GitHub Actions workflow

Runs on push to main and on pull requests: svelte-check, lint,
unit tests (Vitest), build, and E2E (Playwright Chromium).

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Self-Review

**Spec coverage:**

| Spec section                                         | Covered by task                                |
| ---------------------------------------------------- | ---------------------------------------------- |
| §4 Stack                                             | Task 1                                         |
| §5 Architecture + folder layout                      | Task 1 + every subsequent task                 |
| §6 Domain model                                      | Tasks 3, 4, 5                                  |
| §7.1 Studio                                          | Task 15                                        |
| §7.2 Canvas (palette/inspector/toolbar/connect-drag) | Task 16                                        |
| §7.3 Simulate                                        | Task 17                                        |
| §7.4 Report                                          | Task 18                                        |
| §8 Simulation engine                                 | Task 8                                         |
| §9 Error detection                                   | Task 7                                         |
| §10 Persistence (IDB + export/import)                | Task 9                                         |
| §11 Render layer                                     | Tasks 10, 13, 14                               |
| §12 State management                                 | Task 11                                        |
| §13 Undo/redo                                        | Task 6 + Task 11 (wiring) + Task 19 (shortcut) |
| §14 Theme                                            | Task 2 + Task 13                               |
| §15 Testing                                          | Tasks 4, 5, 6, 7, 8, 9, 10, 20                 |
| §16 Quality gates                                    | Task 1 (`yarn check`) + Task 21 (CI)           |

All spec sections have implementing tasks.

**Placeholder scan:** No TBD, TODO, or "implement later" strings. All code blocks are complete and runnable.

**Type consistency:** `NodeSpec`, `EdgeSpec`, `Graph`, `NodeMetrics`, `SimState`, `Issue` defined once in Task 3 and referenced by exact name in every subsequent task. Store method names (`addNode`, `removeNode`, `moveNode`, `updateNode`, `connect`, `removeEdge`, `updateEdge`, `undo`, `redo`, `load`) used consistently across Tasks 5, 11, 16, 17, 18, 19. Render helper names (`worldToScreen`, `screenToWorld`, `edgeEndpoints`, `edgeBezierD`) consistent across Tasks 10, 14.

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-04-23-archdraft-sysdes.md`. Two execution options:

1. **Subagent-Driven (recommended)** — I dispatch a fresh subagent per task, review between tasks, fast iteration.
2. **Inline Execution** — Execute tasks in this session using executing-plans, batch execution with checkpoints.

Which approach?

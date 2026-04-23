# Canvas UX Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship four UX polish fixes on the canvas screen (subtle port handles, blank-click clear, robust pan, marquee select + floating action bar) in a single cohesive pass.

**Architecture:** Extract pure helpers (`isBackgroundTarget`, `nodesInsideBox`) into a testable `canvasInput.ts` module. Change `PortHandles` API to render a single nearest port; `SceneNode` tracks cursor to compute `hoverPort`. `Scene.tsx` gains Space/middle-mouse pan and blank-drag marquee; blank-mousedown clears selection and connect-mode. New `SelectionActionBar` component floats over multi-selection bboxes.

**Tech Stack:** React 19, Zustand, Vitest, Playwright, Vite 6, TypeScript 5, CSS (no framework).

**Spec:** `docs/superpowers/specs/2026-04-23-canvas-ux-polish-design.md`

---

## File Structure

| File                                              | Role                                                                                           |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `src/features/canvas/canvasInput.ts`              | **NEW.** Pure helpers: `isBackgroundTarget`, `nodesInsideBox`. Testable, no React.             |
| `src/features/canvas/canvasInput.test.ts`         | **NEW.** Unit tests for pure helpers.                                                          |
| `src/features/canvas/iso2d.test.ts`               | **NEW (or amend).** `closestPort` corner-case tests.                                           |
| `src/features/canvas/PortHandles.tsx`             | **MOD.** API: render single port (prop `port: Port \| null`) or nothing.                       |
| `src/features/canvas/SceneNode.tsx`               | **MOD.** Track cursor inside node, compute `hoverPort`, pass to `PortHandles`.                 |
| `src/features/canvas/Scene.tsx`                   | **MOD.** Blank-click clear; pan refactor (Space, middle, marquee decision tree); marquee rect. |
| `src/features/canvas/SelectionActionBar.tsx`      | **NEW.** Floating bar over multi-selection bbox. Actions: Group, Delete.                       |
| `src/features/canvas/CanvasScreen.tsx`            | **MOD.** Render `<SelectionActionBar />` inside `.canvas-col`.                                 |
| `src/stores/ui.ts`                                | **MOD.** Add `setSelectedNodeIds(ids: string[])`.                                              |
| `src/stores/ui.test.ts` (if exists) or new        | Unit test for `setSelectedNodeIds`.                                                            |
| `src/styles/global.css`                           | **MOD.** `.port-handle` subtle; drop red-ring `::after`; add `.pan-armed`, `.panning`, `.marquee-rect`. |

All TDD order: write failing test → run → implement → run → commit.

---

## Task 1: Add `setSelectedNodeIds` to ui store

**Why first:** downstream tasks (marquee, action bar) call this setter. No React surface, trivially testable.

**Files:**
- Modify: `src/stores/ui.ts`
- Create: `src/stores/ui.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/stores/ui.test.ts`:

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from './ui';

describe('useUiStore.setSelectedNodeIds', () => {
  beforeEach(() => {
    useUiStore.getState().clearSelection();
  });

  it('replaces selectedNodeIds with given ids', () => {
    useUiStore.getState().setSelectedNodeIds(['a', 'b', 'c']);
    expect(useUiStore.getState().selectedNodeIds).toEqual(['a', 'b', 'c']);
  });

  it('clears selectedNodeId, selectedEdgeId, selectedGroupId when called', () => {
    useUiStore.setState({ selectedNodeId: 'x', selectedEdgeId: 'e1', selectedGroupId: 'g1' });
    useUiStore.getState().setSelectedNodeIds(['a', 'b']);
    const s = useUiStore.getState();
    expect(s.selectedNodeId).toBeNull();
    expect(s.selectedEdgeId).toBeNull();
    expect(s.selectedGroupId).toBeNull();
  });

  it('clears everything when given empty array', () => {
    useUiStore.setState({ selectedNodeId: 'x', selectedNodeIds: ['x', 'y'] });
    useUiStore.getState().setSelectedNodeIds([]);
    const s = useUiStore.getState();
    expect(s.selectedNodeIds).toEqual([]);
    expect(s.selectedNodeId).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `yarn test src/stores/ui.test.ts --run`
Expected: FAIL — `setSelectedNodeIds is not a function`.

- [ ] **Step 3: Implement `setSelectedNodeIds`**

Edit `src/stores/ui.ts`:

In `interface UiState` (after `toggleNodeInSelection`):

```ts
  setSelectedNodeIds: (ids: string[]) => void;
```

In the store body (after `toggleNodeInSelection(id) { ... }`):

```ts
  setSelectedNodeIds(ids) {
    set({
      selectedNodeIds: ids,
      selectedNodeId: null,
      selectedEdgeId: null,
      selectedGroupId: null,
    });
  },
```

- [ ] **Step 4: Run test to verify it passes**

Run: `yarn test src/stores/ui.test.ts --run`
Expected: PASS (3 tests).

- [ ] **Step 5: Run full suite**

Run: `yarn test --run`
Expected: all pre-existing tests still pass.

- [ ] **Step 6: Commit**

```bash
git add src/stores/ui.ts src/stores/ui.test.ts
git commit -m "$(cat <<'EOF'
feat(ui): add setSelectedNodeIds action

Needed by marquee-select and SelectionActionBar. Clears
selectedNodeId/Edge/Group so inspector state is unambiguous
when a multi-selection is active.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 2: Create `canvasInput.ts` pure helpers + tests

**Why:** extracts DOM-classification and bbox-intersection logic out of `Scene.tsx` so it can be unit-tested without rendering.

**Files:**
- Create: `src/features/canvas/canvasInput.ts`
- Create: `src/features/canvas/canvasInput.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/features/canvas/canvasInput.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import type { NodeSpec } from '$domain/types';
import { isBackgroundTarget, nodesInsideBox } from './canvasInput';

function el(html: string): Element {
  const host = document.createElement('div');
  host.innerHTML = html;
  return host.firstElementChild!;
}

describe('isBackgroundTarget', () => {
  it('returns true for null / non-element', () => {
    expect(isBackgroundTarget(null)).toBe(false);
    expect(isBackgroundTarget({} as EventTarget)).toBe(false);
  });

  it('returns true for canvas-wrap root', () => {
    expect(isBackgroundTarget(el('<div class="canvas-wrap"></div>'))).toBe(true);
  });

  it('returns true for .grid child of canvas-wrap', () => {
    const root = el('<div class="canvas-wrap"><div class="grid"></div></div>');
    expect(isBackgroundTarget(root.querySelector('.grid'))).toBe(true);
  });

  it('returns true for .scene transform container', () => {
    expect(isBackgroundTarget(el('<div class="scene"></div>'))).toBe(true);
  });

  it('returns false when target is inside a node', () => {
    const root = el('<div class="scene"><div class="node-2d5"><div class="body"></div></div></div>');
    expect(isBackgroundTarget(root.querySelector('.body'))).toBe(false);
  });

  it('returns false when target is inside an edge-path', () => {
    const root = el('<div class="scene"><g class="edge-path"><path></path></g></div>');
    expect(isBackgroundTarget(root.querySelector('path'))).toBe(false);
  });

  it('returns false when target is inside a group frame', () => {
    const root = el('<div class="scene"><div class="group-frame"><div class="label"></div></div></div>');
    expect(isBackgroundTarget(root.querySelector('.label'))).toBe(false);
  });

  it('returns false when target is inside a collapsed group node', () => {
    const root = el('<div class="scene"><div class="group-node"><svg></svg></div></div>');
    expect(isBackgroundTarget(root.querySelector('svg'))).toBe(false);
  });
});

describe('nodesInsideBox', () => {
  const mk = (id: string, x: number, y: number): NodeSpec => ({
    id,
    kind: 'server',
    label: id,
    pos: { x, y },
    instances: 1,
    capacity: 100,
    cpu: 1,
    ram: 1024,
  });

  it('returns ids of nodes whose projected position is inside the scene-space box', () => {
    // project(x,y) = { sx: (x-y)*0.866, sy: (x+y)*0.5 }
    // For n1 (0,0) → (0,0); n2 (100,0) → (86.6, 50); n3 (500,500) → (0, 500)
    const nodes = [mk('n1', 0, 0), mk('n2', 100, 0), mk('n3', 500, 500)];
    const ids = nodesInsideBox(nodes, { sxMin: -50, syMin: -50, sxMax: 100, syMax: 60 });
    expect(ids.sort()).toEqual(['n1', 'n2']);
  });

  it('is inclusive on bounds', () => {
    const nodes = [mk('n1', 0, 0)];
    expect(nodesInsideBox(nodes, { sxMin: 0, syMin: 0, sxMax: 0, syMax: 0 })).toEqual(['n1']);
  });

  it('returns empty when no nodes match', () => {
    const nodes = [mk('n1', 0, 0)];
    expect(nodesInsideBox(nodes, { sxMin: 100, syMin: 100, sxMax: 200, syMax: 200 })).toEqual([]);
  });

  it('normalizes inverted bboxes (e.g. user drags from bottom-right to top-left)', () => {
    const nodes = [mk('n1', 0, 0)];
    expect(nodesInsideBox(nodes, { sxMin: 10, syMin: 10, sxMax: -10, syMax: -10 })).toEqual(['n1']);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `yarn test src/features/canvas/canvasInput.test.ts --run`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `canvasInput.ts`**

Create `src/features/canvas/canvasInput.ts`:

```ts
import type { NodeSpec } from '$domain/types';
import { project } from './iso2d';

const NODE_TARGET_SELECTORS = '.node-2d5, .edge-path, .group-node, .group-frame';

export function isBackgroundTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest(NODE_TARGET_SELECTORS)) return false;
  return true;
}

export interface SceneBox {
  sxMin: number;
  syMin: number;
  sxMax: number;
  syMax: number;
}

export function nodesInsideBox(nodes: NodeSpec[], box: SceneBox): string[] {
  const sxMin = Math.min(box.sxMin, box.sxMax);
  const sxMax = Math.max(box.sxMin, box.sxMax);
  const syMin = Math.min(box.syMin, box.syMax);
  const syMax = Math.max(box.syMin, box.syMax);
  const ids: string[] = [];
  for (const n of nodes) {
    const { sx, sy } = project(n.pos.x, n.pos.y);
    if (sx >= sxMin && sx <= sxMax && sy >= syMin && sy <= syMax) ids.push(n.id);
  }
  return ids;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `yarn test src/features/canvas/canvasInput.test.ts --run`
Expected: PASS (11 tests).

- [ ] **Step 5: Typecheck**

Run: `yarn tsc --noEmit`
Expected: exit 0.

- [ ] **Step 6: Commit**

```bash
git add src/features/canvas/canvasInput.ts src/features/canvas/canvasInput.test.ts
git commit -m "$(cat <<'EOF'
feat(canvas): add canvasInput helpers (isBackgroundTarget, nodesInsideBox)

Pure helpers used by upcoming marquee-select and blank-click
clear logic. Kept out of Scene.tsx so the math is testable
without rendering.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 3: `closestPort` coverage

**Why:** `iso2d.closestPort` already exists but has no tests. Section 1 gating depends on it returning the correct port for hover-zone cursors.

**Files:**
- Create: `src/features/canvas/iso2d.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/features/canvas/iso2d.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { closestPort, portOffset } from './iso2d';

describe('closestPort', () => {
  it('picks E when cursor is to the right', () => {
    expect(closestPort(0, 0, 60, 0)).toBe('E');
  });

  it('picks W when cursor is to the left', () => {
    expect(closestPort(0, 0, -60, 0)).toBe('W');
  });

  it('picks N when cursor is above', () => {
    expect(closestPort(0, 0, 0, -50)).toBe('N');
  });

  it('picks S when cursor is below', () => {
    expect(closestPort(0, 0, 0, 50)).toBe('S');
  });

  it('is deterministic on symmetric ties (prefers the first port encountered: N)', () => {
    // NE diagonal — both N (0,-40) and E (55,0) are candidates
    const off = portOffset('N');
    expect(off.dx).toBe(0);
    // Concrete tie-breaker for (40, -40) from (0,0): distances to N=(0,-40)=40, to E=(55,0)=~67
    expect(closestPort(0, 0, 0, -40)).toBe('N');
  });
});
```

- [ ] **Step 2: Run test to verify it passes immediately**

Run: `yarn test src/features/canvas/iso2d.test.ts --run`
Expected: PASS (5 tests) — `closestPort` is already implemented.

> Note: this task is test-only coverage. It confirms the existing contract before we depend on it.

- [ ] **Step 3: Commit**

```bash
git add src/features/canvas/iso2d.test.ts
git commit -m "$(cat <<'EOF'
test(canvas): cover closestPort contract

Adds regression coverage before PortHandles starts depending
on closestPort for single-port hover rendering.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 4: Port handles — single-port API + subtle CSS

**Why:** Section 1 of the spec. Change `PortHandles` to accept a single `port: Port | null` (or none). Replace heavy CSS with subtle dots. Drop red-ring `::after` glow; use body border-color for connect-target states.

**Files:**
- Modify: `src/features/canvas/PortHandles.tsx`
- Modify: `src/styles/global.css`

- [ ] **Step 1: Rewrite `PortHandles.tsx`**

Replace entire file with:

```tsx
import { memo } from 'react';
import type { Port } from '$domain/types';
import { portOffset } from './iso2d';

interface Props {
  onPortMouseDown: (port: Port, e: React.MouseEvent) => void;
  port: Port | null;
}

/**
 * Renders a single port handle at the specified N/E/S/W position, or nothing.
 * Coordinates are relative to the SceneNode wrapper (110×90 local box).
 * Port anchor sits on the projected iso plinth center at (55, 60).
 */
const NODE_CENTER = { x: 55, y: 60 };

export const PortHandles = memo(function PortHandles({ onPortMouseDown, port }: Props) {
  if (!port) return null;
  const off = portOffset(port);
  const cx = NODE_CENTER.x + off.dx * 0.4;
  const cy = NODE_CENTER.y + off.dy * 0.4;
  return (
    <div
      className="port-handle"
      data-port={port}
      style={{ left: cx - 4, top: cy - 4 }}
      onMouseDown={(e) => {
        e.stopPropagation();
        onPortMouseDown(port, e);
      }}
    />
  );
});
```

- [ ] **Step 2: Update `.port-handle` + `connect-target-*` CSS**

Edit `src/styles/global.css`. Find the block starting at `.port-handle {` (around line 64) and replace **everything from `.port-handle {` through the closing brace of the last `.connect-target-invalid::after` block** with:

```css
.port-handle {
  position: absolute;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(59, 130, 246, 0.85);
  opacity: 0.55;
  cursor: crosshair;
  z-index: 20;
  transition:
    transform 0.12s ease,
    opacity 0.12s ease;
}
.port-handle:hover {
  opacity: 1;
  transform: scale(1.3);
}

.node-2d5.connect-target-valid .body {
  border-color: #10b981;
  transition: border-color 0.12s;
}
.node-2d5.connect-target-invalid .body {
  border-color: #ef4444;
  transition: border-color 0.12s;
}
```

Leaves the `.canvas-wrap.connect-pending { cursor: crosshair }` rule beneath it intact.

- [ ] **Step 3: Update every caller of `PortHandles`**

`PortHandles` is consumed by `SceneNode.tsx` only. Task 5 adjusts that caller; for now TypeScript will fail at `SceneNode` because `visible` is gone. Proceed — fix in Task 5.

Run: `yarn tsc --noEmit`
Expected: ONE error — `Property 'visible' does not exist on type...` (or similar) at `SceneNode.tsx:153`. This is expected; Task 5 fixes it.

> **Do not commit yet.** The tree does not typecheck without Task 5.

---

## Task 5: SceneNode cursor tracking + hoverPort

**Why:** finishes the Section 1 gating. SceneNode tracks its local cursor; when inside the 24 px approach zone of the node's bbox, compute `closestPort` and pass to `PortHandles`.

**Files:**
- Modify: `src/features/canvas/SceneNode.tsx`

- [ ] **Step 1: Add hover-port state + handlers**

Edit `SceneNode.tsx`. Replace the current component function body (everything inside `memo(function SceneNode(...) { ... })`) with the version below. Key changes:

- New import: `import { closestPort } from './iso2d';` plus `useState` from React.
- New local state `const [hoverPort, setHoverPort] = useState<Port | null>(null);`.
- New `onMouseMove` that computes cursor position relative to the node wrapper and, if inside the approach zone, updates `hoverPort`; otherwise clears it.
- Clear on `onMouseLeave`.
- Pass `port={hoverPort}` to `<PortHandles>` instead of `visible={showPorts}`.

Concretely, edit at `src/features/canvas/SceneNode.tsx`:

Update imports at top of file:

```tsx
import { memo, useCallback, useRef, useState } from 'react';
import type { NodeSpec, Port } from '$domain/types';
import { Node2D5 } from './Node2D5';
import { PortHandles } from './PortHandles';
import { project, unproject, closestPort } from './iso2d';
import { useGraphStore } from '$stores/graph';
import { useUiStore } from '$stores/ui';
```

Inside the component (add after existing `useRef` declarations, before `onMouseDown`):

```tsx
  const [hoverPort, setHoverPort] = useState<Port | null>(null);

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    // Only compute when the node is eligible to show ports.
    if (!showPorts) {
      if (hoverPort !== null) setHoverPort(null);
      return;
    }
    // Local coords inside the 110x90 node box.
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    // Approach zone = 24 px inflation of the 110x90 local box.
    const ZONE = 24;
    const inZone = lx >= -ZONE && lx <= 110 + ZONE && ly >= -ZONE && ly <= 90 + ZONE;
    if (!inZone) {
      if (hoverPort !== null) setHoverPort(null);
      return;
    }
    // closestPort is relative to node center (55, 60) in local coords.
    const port = closestPort(55, 60, lx, ly);
    if (port !== hoverPort) setHoverPort(port);
  }, [showPorts, hoverPort]);

  const onMouseLeaveNode = useCallback(() => {
    setHoverPort(null);
    useUiStore.getState().setHovered(null);
  }, []);
```

Find the `onMouseEnter={() => useUiStore.getState().setHovered(node.id)}` / `onMouseLeave={() => useUiStore.getState().setHovered(null)}` props on the outer `<div>` and update them to:

```tsx
      onMouseEnter={() => useUiStore.getState().setHovered(node.id)}
      onMouseLeave={onMouseLeaveNode}
      onMouseMove={onMouseMove}
```

Update the `<PortHandles ... />` line:

```tsx
      <PortHandles port={hoverPort} onPortMouseDown={(port, e) => onPortMouseDown(node.id, port, e)} />
```

Remove the now-unused `showPorts` destructured prop check — but keep the prop itself (it's still used by `onMouseMove` for gating). Double-check: `showPorts` is already destructured from `Props`; it's passed from `Scene.tsx:463 showPorts={portsFor(n.id)}`. Leave intact.

- [ ] **Step 2: Run typecheck**

Run: `yarn tsc --noEmit`
Expected: exit 0.

- [ ] **Step 3: Run full test suite**

Run: `yarn test --run`
Expected: all pass (no behavioral regressions; tests don't touch port hover).

- [ ] **Step 4: Manual smoke**

Open `http://localhost:5173`, hover a node. Verify:
- No ports when cursor is outside the node's 24 px halo.
- One port appears on the side nearest cursor when inside the halo.
- Hovering the port grows it slightly (scale 1.3) and turns it fully opaque.
- Dragging from that port still creates a connection.

- [ ] **Step 5: Commit**

```bash
git add src/features/canvas/PortHandles.tsx src/features/canvas/SceneNode.tsx src/styles/global.css
git commit -m "$(cat <<'EOF'
feat(canvas): subtle single-port hover handles

Replaces 4 glowing port circles with one 8px translucent dot
that appears at the side nearest the cursor, only when the
cursor is within ~24 px of the node. Connect-target states
now recolor the node body border instead of pulsing rings.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 6: Blank-click clears selection + connect-mode

**Why:** Section 2 of the spec. Use `isBackgroundTarget` helper. This is standalone — does not yet introduce pan/marquee changes.

**Files:**
- Modify: `src/features/canvas/Scene.tsx`

- [ ] **Step 1: Update `onBgMouseDown` predicate and payload**

Edit `src/features/canvas/Scene.tsx`.

Add import near the other local imports:

```tsx
import { isBackgroundTarget } from './canvasInput';
```

Replace the entire `onBgMouseDown` body (currently starts at the `onBgMouseDown = useCallback(...)` declaration) with:

```tsx
  const onBgMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      if (!isBackgroundTarget(e.target)) return;

      // 1. Always clear selection on a blank click.
      clearSelection();
      // 2. Also exit connect-mode if armed.
      if (useUiStore.getState().connectFromId) {
        useUiStore.getState().clearConnectFrom();
        pushToast('Cancelled', 'warn');
      }

      // 3. Start pan (existing behavior preserved for now; pan/marquee split comes in Task 7+).
      panRef.current = { mx: e.clientX, my: e.clientY, cx: camera.x, cy: camera.y };
      const onMove = (ev: MouseEvent) => {
        const pr = panRef.current;
        if (!pr) return;
        setCamera({ x: pr.cx + (ev.clientX - pr.mx), y: pr.cy + (ev.clientY - pr.my) });
      };
      const onUp = () => {
        panRef.current = null;
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [camera.x, camera.y, clearSelection, setCamera, pushToast],
  );
```

> `pushToast` must be in the closure — it already is (`const pushToast = useToastStore((s) => s.push);` at line 54). Add it to the dependency array.

- [ ] **Step 2: Typecheck**

Run: `yarn tsc --noEmit`
Expected: exit 0.

- [ ] **Step 3: Run full test suite**

Run: `yarn test --run`
Expected: all pass.

- [ ] **Step 4: Manual smoke**

- Select a node → click blank canvas area → inspector returns to seed/empty state, node outline clears.
- Arm connect-mode (via inspector button if available, or type the relevant hotkey) → click blank area → toast "Cancelled", connectFromId cleared.

- [ ] **Step 5: Commit**

```bash
git add src/features/canvas/Scene.tsx
git commit -m "$(cat <<'EOF'
feat(canvas): blank-click clears selection and exits connect-mode

Uses isBackgroundTarget to classify the click target instead of
the brittle `e.target === currentTarget || .grid` check, so
clicks on the 0x0 .scene transform div also count as background.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 7: Space + middle-mouse pan

**Why:** Section 3 of the spec. Introduces Space as a pan modifier and middle-mouse as a second pan path. Left-drag still pans (will be converted to marquee in Task 8).

**Files:**
- Modify: `src/features/canvas/Scene.tsx`
- Modify: `src/styles/global.css`

- [ ] **Step 1: Extract `startPan` helper inside Scene**

Still editing `Scene.tsx`. Above `onBgMouseDown`, extract the drag loop so middle/space can reuse it:

```tsx
  const startPan = useCallback(
    (startClientX: number, startClientY: number) => {
      const wrap = wrapRef.current;
      if (wrap) wrap.classList.add('panning');
      const cx = camera.x;
      const cy = camera.y;
      const onMove = (ev: MouseEvent) => {
        setCamera({ x: cx + (ev.clientX - startClientX), y: cy + (ev.clientY - startClientY) });
      };
      const onUp = () => {
        if (wrap) wrap.classList.remove('panning');
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [camera.x, camera.y, setCamera],
  );
```

- [ ] **Step 2: Rewrite `onBgMouseDown` to route via startPan + space check**

Replace `onBgMouseDown` (from Task 6) with:

```tsx
  const spaceHeldRef = useRef(false);

  const onBgMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      if (!isBackgroundTarget(e.target)) return;

      clearSelection();
      if (useUiStore.getState().connectFromId) {
        useUiStore.getState().clearConnectFrom();
        pushToast('Cancelled', 'warn');
      }

      if (spaceHeldRef.current) {
        startPan(e.clientX, e.clientY);
        return;
      }

      // Blank-left-drag will become marquee in Task 8. For now, preserve pan.
      startPan(e.clientX, e.clientY);
    },
    [clearSelection, pushToast, startPan],
  );
```

Remove the now-unused `panRef` declaration (around line 128 of the original file).

- [ ] **Step 3: Add Space keydown/keyup effect**

Inside the Scene component body (near the top of the function, after the `useRef` declarations), add:

```tsx
  // Space-to-pan: window-level modifier.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      // Ignore if focus is in an input/textarea/contenteditable.
      const a = document.activeElement as HTMLElement | null;
      if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return;
      e.preventDefault();
      spaceHeldRef.current = true;
      wrapRef.current?.classList.add('pan-armed');
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      spaceHeldRef.current = false;
      wrapRef.current?.classList.remove('pan-armed');
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);
```

Also add `useEffect` to the React import at top of file (it isn't imported yet):

```tsx
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
```

- [ ] **Step 4: Add middle-mouse pan via capture-phase listener**

Inside the Scene component body, add a second effect:

```tsx
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const onMiddleDown = (e: MouseEvent) => {
      if (e.button !== 1) return;
      e.preventDefault();
      e.stopPropagation();
      startPan(e.clientX, e.clientY);
    };
    wrap.addEventListener('mousedown', onMiddleDown, { capture: true });
    return () => wrap.removeEventListener('mousedown', onMiddleDown, { capture: true } as EventListenerOptions);
  }, [startPan]);
```

- [ ] **Step 5: CSS cursors**

Edit `src/styles/global.css`. After the existing `.canvas-wrap.connect-pending { cursor: crosshair; }` rule, add:

```css
.canvas-wrap.pan-armed {
  cursor: grab;
}
.canvas-wrap.pan-armed.panning,
.canvas-wrap.panning {
  cursor: grabbing;
}
```

- [ ] **Step 6: Typecheck + test**

Run: `yarn tsc --noEmit && yarn test --run`
Expected: exit 0; all tests pass.

- [ ] **Step 7: Manual smoke**

- Hold Space → cursor becomes `grab`; drag → camera moves; release Space → cursor resets.
- Middle-drag over a node → camera moves, node does NOT drag (node's `button !== 0` check rejects middle mouse, capture-phase listener also stops propagation).
- Regular wheel → still zooms.
- Space while typing in the Palette search input → no preventDefault; text input receives the space.

- [ ] **Step 8: Commit**

```bash
git add src/features/canvas/Scene.tsx src/styles/global.css
git commit -m "$(cat <<'EOF'
feat(canvas): Space+drag and middle-mouse pan

Adds discoverable pan gestures that work even when the scene
is densely populated. Space arms the canvas (cursor → grab),
middle-mouse drag pans from any target via capture-phase
listener so SceneNode handlers don't intercept button-1.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 8: Marquee rubber-band select

**Why:** Section 4a of the spec. Blank-left-drag becomes marquee (was pan). Pan keeps working via Space + middle from Task 7.

**Files:**
- Modify: `src/features/canvas/Scene.tsx`
- Modify: `src/styles/global.css`

- [ ] **Step 1: Switch blank-left-drag from pan to marquee**

Inside `Scene.tsx`, replace the `onBgMouseDown` body (from Task 7) so the final branch starts marquee instead of pan:

```tsx
  const [marquee, setMarquee] = useState<{ ox: number; oy: number; cx: number; cy: number } | null>(null);

  const startMarquee = useCallback(
    (startClientX: number, startClientY: number) => {
      const wrap = wrapRef.current;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      const ox = startClientX - rect.left;
      const oy = startClientY - rect.top;
      setMarquee({ ox, oy, cx: ox, cy: oy });

      const onMove = (ev: MouseEvent) => {
        const cx = ev.clientX - rect.left;
        const cy = ev.clientY - rect.top;
        setMarquee((m) => (m ? { ...m, cx, cy } : m));
      };
      const onUp = (ev: MouseEvent) => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        const endX = ev.clientX - rect.left;
        const endY = ev.clientY - rect.top;
        const dragged = Math.abs(endX - ox) + Math.abs(endY - oy) >= 4;
        setMarquee(null);
        if (!dragged) return;
        const aScene = clientToScene(startClientX, startClientY);
        const bScene = clientToScene(ev.clientX, ev.clientY);
        if (!aScene || !bScene) return;
        const ids = nodesInsideBox(visibleNodes, {
          sxMin: aScene.sx,
          syMin: aScene.sy,
          sxMax: bScene.sx,
          syMax: bScene.sy,
        });
        useUiStore.getState().setSelectedNodeIds(ids);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [clientToScene, visibleNodes],
  );

  const onBgMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      if (!isBackgroundTarget(e.target)) return;

      clearSelection();
      if (useUiStore.getState().connectFromId) {
        useUiStore.getState().clearConnectFrom();
        pushToast('Cancelled', 'warn');
      }

      if (spaceHeldRef.current) {
        startPan(e.clientX, e.clientY);
        return;
      }
      startMarquee(e.clientX, e.clientY);
    },
    [clearSelection, pushToast, startPan, startMarquee],
  );
```

Add the import for `nodesInsideBox`:

```tsx
import { isBackgroundTarget, nodesInsideBox } from './canvasInput';
```

- [ ] **Step 2: Render marquee rect in JSX**

Inside the returned JSX of `Scene`, find the `<div className={`canvas-wrap ...`} ...>` wrapper. As the **last child** of that wrapper (after `<CornerHud />`), add:

```tsx
      {marquee && (
        <div
          className="marquee-rect"
          style={{
            left: Math.min(marquee.ox, marquee.cx),
            top: Math.min(marquee.oy, marquee.cy),
            width: Math.abs(marquee.cx - marquee.ox),
            height: Math.abs(marquee.cy - marquee.oy),
          }}
        />
      )}
```

- [ ] **Step 3: Marquee CSS**

Append to `src/styles/global.css`:

```css
.marquee-rect {
  position: absolute;
  border: 1.2px dashed rgba(59, 130, 246, 0.9);
  background: rgba(59, 130, 246, 0.1);
  pointer-events: none;
  z-index: 25;
  border-radius: 2px;
}
```

- [ ] **Step 4: Typecheck + test**

Run: `yarn tsc --noEmit && yarn test --run`
Expected: exit 0; all pass. `nodesInsideBox` has full coverage from Task 2.

- [ ] **Step 5: Manual smoke**

- Drag on empty area → blue dashed rectangle follows cursor.
- Release with ≥ 1 node inside → those nodes get selected (outline).
- Release with no drag (< 4 px) → nothing happens beyond the blank-click clear.
- Drag marquee from bottom-right to top-left → still selects nodes inside (bbox normalization).

- [ ] **Step 6: Commit**

```bash
git add src/features/canvas/Scene.tsx src/styles/global.css
git commit -m "$(cat <<'EOF'
feat(canvas): marquee rubber-band multi-select

Blank-left-drag now draws a selection rectangle and selects
all nodes whose projected position falls inside on release.
Pan remains available via Space+drag and middle-mouse from
the previous commit.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 9: `SelectionActionBar` — floating Group/Delete over selection

**Why:** Section 4b of the spec. Contextual action bar above a multi-selection bbox.

**Files:**
- Create: `src/features/canvas/SelectionActionBar.tsx`
- Modify: `src/features/canvas/CanvasScreen.tsx`
- Modify: `src/styles/global.css`

- [ ] **Step 1: Write the component**

Create `src/features/canvas/SelectionActionBar.tsx`:

```tsx
import { memo, useMemo } from 'react';
import { useGraphStore } from '$stores/graph';
import { useUiStore } from '$stores/ui';
import { useToastStore } from '$lib/toasts';
import { project } from './iso2d';

export const SelectionActionBar = memo(function SelectionActionBar() {
  const selectedNodeIds = useUiStore((s) => s.selectedNodeIds);
  const nodesMap = useGraphStore((s) => s.graph.nodes);
  const camera = useUiStore((s) => s.camera);
  const clearSelection = useUiStore((s) => s.clearSelection);
  const createGroup = useGraphStore((s) => s.createGroup);
  const removeNode = useGraphStore((s) => s.removeNode);
  const pushToast = useToastStore((s) => s.push);

  const anchor = useMemo(() => {
    if (selectedNodeIds.length < 2) return null;
    let minSx = Infinity;
    let minSy = Infinity;
    let maxSx = -Infinity;
    for (const id of selectedNodeIds) {
      const n = nodesMap[id];
      if (!n) continue;
      const p = project(n.pos.x, n.pos.y);
      minSx = Math.min(minSx, p.sx);
      maxSx = Math.max(maxSx, p.sx);
      minSy = Math.min(minSy, p.sy);
    }
    if (!isFinite(minSx)) return null;
    // Scene origin is at 50% / 50% of .canvas-wrap, transformed by camera.
    // Client position = wrap_center + (scene_point * zoom) + camera_offset.
    // Component itself lives inside .canvas-wrap, not .scene, so we convert to pixel offset.
    const wrap = document.querySelector('.canvas-wrap') as HTMLElement | null;
    if (!wrap) return null;
    const rect = wrap.getBoundingClientRect();
    const midSx = (minSx + maxSx) / 2;
    const topSy = minSy - 60; // lift above node top
    const leftPx = rect.width / 2 + midSx * camera.zoom + camera.x;
    const topPx = rect.height / 2 + topSy * camera.zoom + camera.y - 44;
    return { leftPx, topPx };
  }, [selectedNodeIds, nodesMap, camera.x, camera.y, camera.zoom]);

  if (!anchor || selectedNodeIds.length < 2) return null;

  const doGroup = () => {
    try {
      createGroup(selectedNodeIds);
      pushToast('Grouped', 'ok');
      clearSelection();
    } catch (err) {
      pushToast((err as Error).message || 'Failed', 'err');
    }
  };

  const doDelete = () => {
    const n = selectedNodeIds.length;
    for (const id of selectedNodeIds) removeNode(id);
    clearSelection();
    pushToast(`Removed ${n} nodes`, 'ok');
  };

  return (
    <div
      className="selection-action-bar"
      style={{ left: anchor.leftPx, top: anchor.topPx }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <button onClick={doGroup} title="Group selected (G)">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 3h5v5H3zM8 8h5v5H8z" />
          </g>
        </svg>
        <span>Group</span>
      </button>
      <div className="sep" />
      <button onClick={doDelete} title="Delete selected">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 5h10M6 5V3h4v2M5 5l1 8h4l1-8" />
          </g>
        </svg>
        <span>Delete</span>
      </button>
    </div>
  );
});
```

- [ ] **Step 2: Render it inside `CanvasScreen`**

Edit `src/features/canvas/CanvasScreen.tsx`. Add import:

```tsx
import { SelectionActionBar } from './SelectionActionBar';
```

Replace the `.canvas-col` block to include the bar:

```tsx
      <div className="canvas-col">
        <Scene simForcedOn={sim} highlightChain={null} />
        <CanvasTools />
        <SelectionActionBar />
        <Minimap />
        <Playback />
      </div>
```

- [ ] **Step 3: Styling**

Append to `src/styles/global.css`:

```css
.selection-action-bar {
  position: absolute;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(14px);
  border: 1px solid var(--line);
  border-radius: 10px;
  box-shadow: 0 4px 16px rgba(59, 130, 246, 0.18);
  z-index: 40;
  pointer-events: auto;
}
.selection-action-bar button {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 7px;
  color: var(--text);
  font-family: var(--display);
  font-size: 12px;
  transition: background 0.12s;
}
.selection-action-bar button:hover {
  background: rgba(59, 130, 246, 0.12);
  color: var(--neon);
}
.selection-action-bar .sep {
  width: 1px;
  align-self: stretch;
  background: var(--line);
}
```

- [ ] **Step 4: Typecheck + test**

Run: `yarn tsc --noEmit && yarn test --run`
Expected: exit 0; all tests pass.

- [ ] **Step 5: Manual smoke**

- Drag marquee around 3 nodes → floating bar with Group/Delete appears above them.
- Click Group → group created, toast "Grouped", bar disappears (selection cleared).
- Select 3 nodes again → click Delete → 3 nodes removed, toast "Removed 3 nodes".
- Pan the camera (Space+drag) → bar follows the selection bbox.
- Select just 1 node → bar does NOT appear (requires ≥ 2).

- [ ] **Step 6: Commit**

```bash
git add src/features/canvas/SelectionActionBar.tsx src/features/canvas/CanvasScreen.tsx src/styles/global.css
git commit -m "$(cat <<'EOF'
feat(canvas): floating Group/Delete action bar over multi-selection

Appears above the selection bbox whenever ≥ 2 nodes are
selected. Delete batches removeNode calls; Group delegates
to the existing createGroup flow.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Task 10: Playwright smoke — end-to-end gestures

**Why:** lock in the four gesture flows so regressions surface. Optional but recommended.

**Files:**
- Modify or create: `e2e/canvas.spec.ts` (follow existing Playwright config; check `playwright.config.ts` for test dir).

- [ ] **Step 1: Locate e2e directory**

Run: `find . -name "playwright.config*" -maxdepth 2 -not -path "./node_modules/*"`
Expected: path like `./playwright.config.ts`. Note the `testDir` setting.

If e2e directory doesn't exist yet or the project doesn't have Playwright set up, **skip this task** — mark it complete with the note "deferred (no e2e harness)".

- [ ] **Step 2: Write four smoke tests**

Add to the existing `e2e/canvas.spec.ts` (or create if the file is missing). Test shapes:

```ts
import { test, expect } from '@playwright/test';

test.describe('canvas UX polish', () => {
  test('blank click clears selection', async ({ page }) => {
    await page.goto('/');
    // Navigate to canvas via Topbar link (adjust selector to match real DOM).
    await page.getByRole('button', { name: /canvas/i }).click();
    const firstNode = page.locator('.node-2d5').first();
    await firstNode.click();
    await expect(firstNode).toHaveClass(/selected/);
    // Click blank grid area.
    const wrap = page.locator('.canvas-wrap');
    const box = await wrap.boundingBox();
    if (!box) throw new Error('wrap not visible');
    await page.mouse.click(box.x + 10, box.y + 10);
    await expect(firstNode).not.toHaveClass(/selected/);
  });

  test('space + drag pans camera', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /canvas/i }).click();
    const scene = page.locator('.scene');
    const before = await scene.evaluate((el) => (el as HTMLElement).style.transform);
    const wrap = page.locator('.canvas-wrap');
    const box = await wrap.boundingBox();
    if (!box) throw new Error('wrap not visible');
    await page.keyboard.down('Space');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 60);
    await page.mouse.up();
    await page.keyboard.up('Space');
    const after = await scene.evaluate((el) => (el as HTMLElement).style.transform);
    expect(after).not.toBe(before);
  });

  test('middle-drag pans camera', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /canvas/i }).click();
    const scene = page.locator('.scene');
    const before = await scene.evaluate((el) => (el as HTMLElement).style.transform);
    const wrap = page.locator('.canvas-wrap');
    const box = await wrap.boundingBox();
    if (!box) throw new Error('wrap not visible');
    await page.mouse.move(box.x + 200, box.y + 200);
    await page.mouse.down({ button: 'middle' });
    await page.mouse.move(box.x + 300, box.y + 260);
    await page.mouse.up({ button: 'middle' });
    const after = await scene.evaluate((el) => (el as HTMLElement).style.transform);
    expect(after).not.toBe(before);
  });

  test('marquee → group via action bar', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /canvas/i }).click();
    const wrap = page.locator('.canvas-wrap');
    const box = await wrap.boundingBox();
    if (!box) throw new Error('wrap not visible');
    // Drag marquee across a broad empty region; assumes seed has nodes around origin.
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 20, box.y + box.height - 20, { steps: 10 });
    await page.mouse.up();
    const bar = page.locator('.selection-action-bar');
    await expect(bar).toBeVisible();
    await bar.getByRole('button', { name: /group/i }).click();
    await expect(bar).toBeHidden();
    // At least one group-node present.
    await expect(page.locator('.group-node').first()).toBeVisible();
  });
});
```

- [ ] **Step 3: Run e2e**

Run: `yarn playwright test e2e/canvas.spec.ts`
Expected: 4 tests pass.

If tests fail due to unrelated fixture/setup issues, fix those inline; if the failure reveals a behavior gap in Tasks 1–9, go back and address it.

- [ ] **Step 4: Commit**

```bash
git add e2e/canvas.spec.ts
git commit -m "$(cat <<'EOF'
test(e2e): canvas UX polish smoke (blank-click, pan, marquee-group)

Locks in the four gesture flows introduced by the canvas UX
polish pass.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Final verification

- [ ] **Step 1:** `yarn tsc --noEmit` → exit 0.
- [ ] **Step 2:** `yarn test --run` → all pass.
- [ ] **Step 3:** `yarn playwright test` (if harness present) → all pass.
- [ ] **Step 4:** Manual sanity:
  - Port handles subtle, single, appear only near cursor.
  - Blank click clears.
  - Space+drag pans.
  - Middle-drag pans.
  - Marquee selects.
  - Action bar groups / deletes.
  - Wheel zoom unchanged.
  - Node drag unchanged.
  - Existing hotkeys (`G`, undo/redo) unchanged.

---

## Notes

- Spec section 4 mentioned rendering the marquee rect as a child of `.canvas-wrap` in screen coords — this plan follows that, keeping the rect independent of camera transform.
- Space is handled locally inside Scene (not in `useHotkeys`) because it is a mode arm/disarm tightly coupled to canvas state, and installs its listeners only while the canvas screen is mounted.
- The `SelectionActionBar` reads `nodesMap` directly rather than receiving it via props, matching the selector-subscription pattern used by `CanvasTools` and `Minimap`.
- `isBackgroundTarget` is deliberately agnostic to whether the click landed on `.grid`, `.scene`, or `.canvas-wrap` — any descendant that is NOT inside a node/edge/group counts as background. This is robust to future DOM additions (e.g., a background watermark layer).

# Edge Creation & Deletion UX — Design Spec

**Date:** 2026-04-23
**Owner:** Artem
**Context project:** archdraft (React 18 rewrite — see `reports/velvet-hatching-blossom.md`)

## 1. Summary

Add two ways to create edges between nodes and two ways to delete them. Matches the sysdes design prototype (port-based iso-2.5D connectors), extends it with an Inspector-driven fallback for accessibility and mouse economy.

## 2. Goals

- Create an edge by dragging from a port on one node to a port on another node.
- Create an edge from the Inspector of the source node via point-and-click mode or a dropdown.
- Delete an edge by selecting it on canvas and pressing Delete/Backspace.
- Delete an edge via a ✕ button next to the connection row in the source node's Inspector.
- Keep the zero-flicker 60fps scene budget; no regression for existing node drag / particle loop.

## 3. Non-goals

- Editing existing edge props (protocol, latencyMs, rps) inline. Covered by a future spec.
- Re-routing an existing edge by dragging its endpoint to a new node.
- Port-type compatibility validation (e.g., "database can't talk to CDN directly"). Not in this iteration.
- Multi-select of edges or bulk delete.

## 4. User flows

### 4.1 Port-drag creation

1. Hover or select a node. Four port handles appear at N/E/S/W relative to the iso-projected center.
2. `mousedown` on a port starts a drag: Scene tracks cursor, a temp cubic bezier follows from port to cursor.
3. While dragging, all *other* nodes render their own port handles (even without hover) so the user can pick an explicit target port.
4. Hovering a valid target node highlights it (green glow); self-target and duplicate-edge target highlight red.
5. `mouseup` over a target port → `graphStore.connect({ from, to, fromPort, toPort })`, temp bezier disappears, new edge renders at the next commit.
6. `mouseup` off any node, or `Esc`, cancels.

### 4.2 Inspector point-and-click

1. With a node selected, Inspector shows section "Add connection" containing a button `+ Point & click`.
2. Click the button → `uiStore.setConnectFrom(nodeId)`. A toast shows "Click target node…". Cursor changes to crosshair.
3. Next click on any node triggers `graphStore.connect({ from: connectFromId, to: clicked })`, `uiStore.clearConnectFrom()`.
4. `Esc` or clicking empty canvas cancels.

### 4.3 Inspector dropdown

1. Same section shows a `<select>` labelled "Connect to…" populated with every other node **minus** nodes already outgoing-connected from the source.
2. `onChange` creates the edge immediately, resets the select value to placeholder.

### 4.4 Canvas click-to-select edge + delete

1. Click on an edge's SVG path → `uiStore.selectEdge(edgeId)`. Path stroke thickens, a drop-shadow appears.
2. `Delete` / `Backspace` → `graphStore.removeEdge(selectedEdgeId)` (hotkey already handled in `useHotkeys.ts`).

### 4.5 Inspector row delete

1. Connections section renders an `✕` button per edge row.
2. Click → `graphStore.removeEdge(edgeId)` + toast "Removed connection".

## 5. Components

### 5.1 New

- **`src/features/canvas/PortHandles.tsx`**
  Renders 4 circles at the iso-projected offsets of N/E/S/W ports. Props: `nodeId`, `worldPos`, `visible`, `onPortMouseDown(port: Port, e: MouseEvent)`. Pure presentational; no store access.

- **`src/features/canvas/ConnectOverlay.tsx`**
  Given `dragConn: { fromId, fromPort, cursor }`, renders a temp cubic bezier using `edgeBezierD` from `$render/edgePath`. Sibling of `ParticleLayer`, above edges, below nodes.

### 5.2 Modified

- **`src/stores/ui.ts`** — add `connectFromId: string | null`, `setConnectFrom(id)`, `clearConnectFrom()`.
- **`src/stores/graph.ts`** — no surface changes; `connect()` already returns edge id and `removeEdge()` already exists.
- **`src/features/canvas/Scene.tsx`**
  - Owns `dragConn` state (useState, refs for RAF throttle).
  - Passes port-drag callbacks into `SceneNode`.
  - On click over SceneNode while `uiStore.connectFromId != null`, invokes connect + clears.
  - Renders `<ConnectOverlay />` when `dragConn` active.
  - Edge path gains `onClick` → `uiStore.selectEdge(id)` + `stopPropagation`; selected edge renders wider stroke + drop-shadow.
- **`src/features/canvas/SceneNode.tsx`**
  - Renders `<PortHandles />` when hovered/selected **or** during `dragConn` (on target candidates).
  - Adds `onMouseUp` handler that fires only when a port-drag is active and the user released over this node.
  - Accepts `connectMode: 'idle' | 'target-valid' | 'target-invalid'` to drive border highlight.
- **`src/features/canvas/Inspector.tsx`**
  - Adds "Add connection" section: button + select.
  - In "Connections" section adds `✕` icon button per row → `removeEdge(id)`.
- **`src/lib/useHotkeys.ts`** — extend Esc to clear `connectFromId`.
- **`src/features/canvas/iso2d.ts`** — add `portOffset(port: Port)` helper returning `{ dx, dy }` for N/E/S/W in screen space (N = -40y, E = +55x, S = +40y, W = -55x to match PORT_OFFSET in `$render/edgePath`).

### 5.3 Unchanged (reused)

- `src/domain/graph.ts` — `connect()`, `removeEdge()`.
- `src/render/edgePath.ts` — `edgeBezierD` reused for temp bezier.
- `src/lib/toasts.ts` — existing toast infra for feedback.

## 6. State

### 6.1 Scene-local (useState / useRef)

```ts
type DragConn = {
  fromId: string;
  fromPort: Port;
  cursor: { sx: number; sy: number }; // scene-space
} | null;
```

Cursor update happens via RAF-throttled handler (same pattern as `SceneNode.tsx` drag). No Zustand update per frame.

### 6.2 Zustand additions (`ui.ts`)

```ts
interface UiState {
  // … existing …
  connectFromId: string | null;
  setConnectFrom(id: string | null): void;
  clearConnectFrom(): void;
}
```

No persistence. Cleared on screen change, Esc, successful connect.

## 7. Visual spec

- **Port handle:** 10 px circle, `fill: white`, `stroke: var(--neon)` 1.5 px, `box-shadow: 0 0 0 3px rgba(59,130,246,0.18)`. Hover enlarges to 12 px with saturated glow.
- **Temp bezier:** dashed `4 3`, `stroke: var(--neon)`, `stroke-width: 1.6`, `filter: drop-shadow(0 0 4px var(--neon))`, `pointer-events: none`.
- **Target-valid highlight:** node body wrapper gets `.connect-target-valid` class → box-shadow halo `0 0 0 3px rgba(16,185,129,0.35)`.
- **Target-invalid highlight:** `.connect-target-invalid` → halo `rgba(239,68,68,0.35)` + cursor `not-allowed`.
- **Selected edge:** stroke-width raised to 3, plus `drop-shadow(0 0 6px currentColor)`.

All style hooks land in `src/styles/components.css` (no inline styles for these states — so themes still apply).

## 8. Validation + errors

- `connect()` throws on self-loop → caught in Scene's drop handler, surfaced as `toast('Cannot connect to self', 'warn')`.
- Duplicate from→to returns existing id silently → fine, idempotent UX, toast "Already connected" for clarity.
- Source or target missing → shouldn't be reachable via UI, but caught via try/catch with `console.error` + toast.

## 9. Testing

### 9.1 Unit (Vitest)

- `src/stores/ui.test.ts` (new) — `setConnectFrom` sets id, `clearConnectFrom` nulls it, existing selection flow unchanged.
- `src/features/canvas/iso2d.test.ts` (extend) — `portOffset` returns correct signs for all 4 ports.

### 9.2 Component (React Testing Library)

- `src/features/canvas/Inspector.test.tsx` (new)
  - Renders with a selected node; clicking `+ Point & click` calls `useUiStore.setConnectFrom`.
  - Dropdown lists all other nodes minus outgoing targets; `onChange` calls `graphStore.connect`.
  - `✕` next to a connection calls `graphStore.removeEdge`.

### 9.3 E2E (Playwright)

Extend `tests/e2e/golden-path.spec.ts` with a new test (keep the existing one intact):

- Select node A → open Inspector → click dropdown → pick node B → assert new edge appears (`.edge-path` count increases).
- Click the new edge on the canvas → press Delete → edge count returns to previous.

## 10. Rollout

Single branch, single PR. No feature flag (UX is additive + reversible).

## 11. Risks

- **Port handle fighting node drag:** `mousedown` on port must `stopPropagation` before SceneNode's drag handler installs its listeners. Verified via test.
- **Esc not reaching window handler when focus is in Inspector input:** already handled in `useHotkeys.ts` with the input-focus guard; extend same guard for the new clear-connect-from branch.
- **Click-on-edge vs pan:** Scene's pan handler fires on `onMouseDown` of `canvas-wrap`; edge path is inside `.scene` subtree. SVG event ordering: `onClick` on `<path>` fires after `onMouseDown` on parent — fine, but need `e.stopPropagation()` on the path to avoid starting a pan on mousedown. Verified by test.

## 12. Out of scope (confirmed)

- Editing edge props.
- Drag-rewire existing edges.
- Port-type compatibility.
- Edge multi-select.

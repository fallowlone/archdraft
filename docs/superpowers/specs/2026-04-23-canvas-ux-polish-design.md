# Canvas UX Polish — Design

Date: 2026-04-23
Scope: `src/features/canvas/*`, `src/styles/{global,components}.css`, `src/stores/ui.ts`, `src/lib/useHotkeys.ts`.
Goal: make the main canvas feel like a modern diagram editor (Figma/Excalidraw conventions). Four independent issues addressed as one cohesive polish pass because they interact (pan ↔ marquee ↔ blank-click all share the background-drag gesture).

---

## Problems

1. Four large glowing port handles dominate the node visually whenever a node is hovered or selected.
2. Clicking on empty canvas does not clear the current selection or exit connect-mode, so the inspector stays pinned to the last node indefinitely.
3. Panning is technically possible (left-drag on empty pixel) but the scene is crowded enough that users hit a `SceneNode` almost every time and the drag is intercepted.
4. Grouping requires shift-clicking 2+ nodes and then pressing `G` / hitting the toolbar button. There is no gestural way to lasso-select, and no contextual action surface once a selection exists.

## Goals / Non-Goals

**Goals**

- Reduce port visual weight by ~80 % while keeping connection creation discoverable and precise.
- Make blank-canvas click always clear selection and connect-mode state.
- Provide robust pan gestures that work regardless of what is under the cursor.
- Provide a gestural multi-select (marquee) and a contextual action surface for selections.

**Non-goals**

- Mobile/touch input (desktop only for now).
- Reworking the inspector panel, edge rendering, or simulation controls.
- Adding new persistence, undo granularity changes, or keyboard shortcut overhaul.

---

## Section 1 — Port handles

**Current behavior.** `PortHandles` renders four 12 px white-filled circles with a `0 0 0 3px rgba(59,130,246,0.18)` halo plus a `0 2px 5px rgba(59,130,246,0.3)` drop shadow, around every hovered/selected node. During a `dragConn` all non-source nodes show all four handles. `::after` rings on `.connect-target-valid/-invalid` pulse red/green.

**New behavior.**

1. **Approach-zone gating.** Ports are never rendered unless two things are true:
   - `showPorts === true` (the existing condition: hovered, selected, or `connectFromId`), AND
   - The cursor is within an "approach zone" of the node — 24 px of the node's bounding box.
2. **Single port, not four.** When both conditions hold, render exactly one port: the one returned by `closestPort(nsx, nsy, cursorSX, cursorSY)` from `src/features/canvas/iso2d.ts`.
3. **Subtle styling.** New `.port-handle` style: 8 px diameter, `background: rgba(59,130,246,0.85)`, `opacity: 0.55`, no border, no box-shadow. Hover (via `.port-handle:hover`): full opacity, `transform: scale(1.3)`.
4. **Connect-target treatment.** Remove the red/green `::after` pulsing rings. Instead the node body border shifts hue: `.node-2d5.connect-target-valid .body { border-color: #10b981 }` and `.connect-target-invalid .body { border-color: #ef4444 }`, with a brief `transition: border-color 0.12s`. The existing `filter: drop-shadow(...)` on `.body` stays (it is already low-key).

**Implementation sketch.**

- `SceneNode` tracks cursor position via `onMouseMove` / `onMouseLeave` on its outer div. Local state: `hoverPort: Port | null`. Compute with `closestPort` using the node's projected coords and the cursor's scene-space coords (reusing the `clientToScene` helper from `Scene`, lifted via prop or context).
- Pass `hoverPort` down to `PortHandles`. `PortHandles` now takes `{ visible: boolean; port: Port | null; onPortMouseDown }` and renders zero or one handle.
- For the in-flight `dragConn` case (showing ports on targets), the existing `portsFor(nodeId)` gating still applies; the target node tracks its own cursor position the same way and renders its single nearest port automatically.
- CSS changes isolated to `src/styles/global.css` (`.port-handle` plus the two `.connect-target-*` blocks). No change to `PortHandles.tsx`'s component API contract beyond the `port` prop.

**Why this works.** Users never see ports when they are just reading the diagram. When they reach toward a node's edge, exactly the port they are aiming for appears. No guessing which of four to grab; no competing visuals with the node body.

---

## Section 2 — Blank-click clears selection

**Current behavior.** `Scene.tsx:132` (`onBgMouseDown`) gates on `e.target === e.currentTarget || classList.contains('grid')`. When the click lands on the `.scene` div (the transform container — non-zero hit area after CSS paint-containment was removed in the prior fix; but even before, its children's bounds made clicks on empty areas land on `.scene`), the check fails and `clearSelection` never fires. Users perceive the inspector as "stuck".

**New behavior.** On `mousedown` with `button === 0` on any background-ish target — i.e., target's `closest` chain does not hit a node (`.node-2d5`), an edge interactive layer (`.edge-path`), or a group node (`.group-node`, `.group-frame`):

1. Call `ui.clearSelection()`.
2. If `ui.connectFromId` is set, call `ui.clearConnectFrom()` and toast `'Cancelled'` (same as the existing cancel-by-clicking-source behavior).
3. Proceed to the pan/marquee decision tree described in Sections 3–4.

**Implementation.** Replace the `target === currentTarget || .grid` predicate with a helper:

```ts
function isBackgroundTarget(el: EventTarget | null): boolean {
  if (!(el instanceof Element)) return false;
  if (el.closest('.node-2d5, .edge-path, .group-node, .group-frame')) return false;
  return true;
}
```

Node/edge/group handlers already call `stopPropagation` on mousedown, so in practice this helper is only evaluated for clicks that reached `.canvas-wrap`. The helper is defensive against future changes.

---

## Section 3 — Pan gestures

**Decision.** After the Section 4 rework (marquee), **blank-left-drag is reserved for marquee**. Pan uses only Space+drag and Middle-mouse drag. Left-drag on blank is no longer a pan path.

**Gesture model.**

| Gesture                  | Result  | Notes                                                                                                         |
| ------------------------ | ------- | ------------------------------------------------------------------------------------------------------------- |
| `Space` held + left-drag | Pan     | Cursor becomes `grab` / `grabbing`. Works anywhere (over nodes, edges, empty).                                |
| Middle-mouse drag        | Pan     | Same code path as Space. Works anywhere. `e.preventDefault()` to suppress browser auto-scroll.                |
| Wheel                    | Zoom    | Unchanged from today.                                                                                         |
| Left-drag on blank       | Marquee | See Section 4.                                                                                                |
| Left-drag on node        | Drag node | Unchanged.                                                                                                    |

**Implementation.**

- Extract the pan drag loop currently embedded in `onBgMouseDown` into a reusable `startPan({startClient, camera, setCamera})` helper scoped to `Scene.tsx`. It attaches `mousemove` + `mouseup` window listeners, cleans up on release.
- Space state: store as module-level ref `spaceHeldRef = useRef(false)` plus a window keydown/keyup listener installed via `useEffect`. On `keydown` with `code === 'Space'` and no input element focused: `spaceHeldRef.current = true`, toggle a class on `canvas-wrap` (`.pan-armed`) for cursor styling. On `keyup`: reverse.
- Mousedown branching in `onBgMouseDown`:
  - `e.button === 1` → `preventDefault`, `startPan(...)`. Return early.
  - `e.button === 0`:
    - If `spaceHeldRef.current` → `startPan(...)`. Return early.
    - Otherwise run blank-click logic (Section 2), then start marquee (Section 4) if target is background.
- Middle-drag must reach `Scene` even when starting on a `SceneNode`. Handle this by registering a capture-phase `mousedown` on `.canvas-wrap` that intercepts `button === 1` before node handlers. (Alternative: listen on `window` and use `document.elementFromPoint` to scope it to the canvas — more fragile; capture-phase is cleaner.)
- CSS additions (`global.css`):
  - `.canvas-wrap.pan-armed { cursor: grab }`
  - `.canvas-wrap.pan-armed.panning, .canvas-wrap.panning-middle { cursor: grabbing }`
- `useHotkeys.ts` stays untouched (Space is not a "do an action" hotkey; it is a mode arm/disarm handled inside Scene's local effect so it naturally lives with the canvas lifecycle).

---

## Section 4 — Marquee + floating action bar

### 4a. Marquee rubber-band select

**Trigger.** Left-mousedown on a background target (see helper in Section 2) with no Space held. Steps:

1. Record `originClient = {x, y}` and `originScene = clientToScene(...)`.
2. While dragging, render a `<div class="marquee-rect">` as a child of `.canvas-wrap` (screen-space, not scene-space) with `left/top/width/height` from the origin and current client coords.
3. On `mouseup`:
   - Compute the marquee's scene-space bbox by running `clientToScene` on both corners.
   - For each `visibleNode`, project its position; include its id if inside the bbox.
   - Call `ui.setSelectedNodeIds(ids)` (new store action; see Data model below).
   - Remove the marquee rect.

**Minimum drag threshold.** Ignore mousedown→mouseup sequences where client-space delta < 4 px (that's a click-not-drag; already handled by Section 2 which fires on mousedown).

**No groups/edges in marquee.** Version 1 selects nodes only. Group frames and edges are not intersected. Out of scope.

### 4b. Floating action bar

**Component.** New `src/features/canvas/SelectionActionBar.tsx`. Rendered as a sibling of `Scene` inside `CanvasScreen`'s `.canvas-col` (absolute over `.canvas-wrap`).

**Visibility.** `selectedNodeIds.length >= 2`.

**Position.** Compute bbox in screen coords of all selected node screen-positions (via `project` + camera transform). Anchor the bar 44 px above the bbox-top, centered horizontally on bbox-mid-x. If the bar would clip off the top of the viewport, flip to 12 px below bbox-bottom.

**Actions.**

- **Group** — calls the same flow as `CanvasTools.doGroup` (already handles errors + toast). After success, clears selection (the new group node is what's "selected" conceptually; acceptable to leave `selectedNodeIds` empty).
- **Delete** — batch-removes each selected node via `useGraphStore.getState().removeNode(id)` wrapped in a single action; toast `Removed N nodes`.

**Styling.** Match `.canvas-tools` panel look: white translucent, `backdrop-filter: blur(14px)`, same neon accents. Two buttons + divider.

### Data model changes

- `useUiStore`: add `setSelectedNodeIds(ids: string[])` action (confirmed missing; only `toggleNodeInSelection` and `clearSelection` exist today). Sets `selectedNodeIds`, clears `selectedNodeId`, `selectedEdgeId`, `selectedGroupId` so the inspector shows the multi-select state unambiguously.
- No domain/store changes otherwise. `createGroup` and `removeNode` are reused unchanged.

---

## File-level impact

| File                                            | Change                                                                                                                     |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `src/features/canvas/Scene.tsx`                 | `isBackgroundTarget` helper; `startPan`; Space keydown effect; `onBgMouseDown` branching for middle/space/marquee; marquee rect rendering. |
| `src/features/canvas/SceneNode.tsx`             | Cursor tracking → `hoverPort`. Pass new prop to `PortHandles`.                                                              |
| `src/features/canvas/PortHandles.tsx`           | API change: accept optional single `port` instead of always rendering 4. Preserve old 4-render path only if needed for dragConn fallback (may be removable after Section 1 change). |
| `src/features/canvas/SelectionActionBar.tsx`    | New.                                                                                                                       |
| `src/features/canvas/CanvasScreen.tsx`          | Render `<SelectionActionBar />` in `.canvas-col`.                                                                           |
| `src/stores/ui.ts`                              | Add `setSelectedNodeIds` setter if missing.                                                                                  |
| `src/styles/global.css`                         | `.port-handle` new style; `.connect-target-*` simplified; `.pan-armed` / `.panning` cursors; `.marquee-rect` styles.         |
| `src/lib/useHotkeys.ts`                         | Unchanged (Space is Scene-local).                                                                                            |

## Testing strategy

- **Unit.** Add Vitest tests for:
  - `closestPort` edge cases (exact-on-corner picks consistent port).
  - Marquee bbox intersection math: pure function extracted from Scene (`nodesInsideBox(nodes, bboxWorld)`).
  - `isBackgroundTarget` classifier against synthetic DOM trees.
- **Integration (Playwright).** Smoke tests:
  - Click on empty area after selecting a node → inspector closes.
  - Hold Space + drag → camera moves.
  - Middle-drag over a node → camera moves (not node).
  - Drag-select 3 nodes → floating bar appears → click Group → 1 group, 0 selected.
- **Manual.** Visual check of port hover treatment (since styling is subjective).

## Rollout / risk

- All changes are local to canvas feature; no schema or persistence impact.
- Pan refactor is the highest-risk piece (event-order + capture-phase listeners). Mitigate with Playwright smoke.
- Rolled in one PR; no feature flag.

## Open questions

None — all four decisions were confirmed during brainstorming (issue 1 → B+C, issue 2 → B, issue 3 → D revised to Space+middle only after Section 4 rework, issue 4 → B).

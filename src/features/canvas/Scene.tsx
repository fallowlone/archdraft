import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { NodeKind, NodeSpec, Port } from '$domain/types';
import { project, unproject } from './iso2d';
import { isBackgroundTarget, nodesInsideBox } from './canvasInput';
import { SceneNode, type ConnectStatus } from './SceneNode';
import { ParticleLayer } from './ParticleLayer';
import { ConnectOverlay } from './ConnectOverlay';
import { GroupNode } from './GroupNode';
import { useGraphStore } from '$stores/graph';
import { useSimStore } from '$stores/sim';
import { useTweaksStore } from '$stores/tweaks';
import { useUiStore } from '$stores/ui';
import { useToastStore } from '$lib/toasts';
import { catalog } from '$domain/catalog';
import { effectiveNodePos, isHiddenByGroup } from '$domain/group';

const SCENE_W = 1600;
const SCENE_H = 1100;

interface Props {
  simForcedOn: boolean;
  highlightChain: string[] | null;
}

type DragConn = {
  fromId: string;
  fromPort: Port;
  cursor: { sx: number; sy: number };
  targetId: string | null;
} | null;

export function Scene({ simForcedOn, highlightChain }: Props) {
  const nodesMap = useGraphStore((s) => s.graph.nodes);
  const edgesMap = useGraphStore((s) => s.graph.edges);
  const groupsMap = useGraphStore((s) => s.graph.groups);
  const selected = useUiStore((s) => s.selectedNodeId);
  const selectedIds = useUiStore((s) => s.selectedNodeIds);
  const selectedEdge = useUiStore((s) => s.selectedEdgeId);
  const selectedGroup = useUiStore((s) => s.selectedGroupId);
  const hovered = useUiStore((s) => s.hoveredNodeId);
  const camera = useUiStore((s) => s.camera);
  const setCamera = useUiStore((s) => s.setCamera);
  const clearSelection = useUiStore((s) => s.clearSelection);
  const showHeat = useUiStore((s) => s.showHeat) || simForcedOn;
  const show3DBars = useUiStore((s) => s.show3DBars);
  const connectFromId = useUiStore((s) => s.connectFromId);

  const simRunning = useSimStore((s) => s.running) || simForcedOn;
  const simSpeed = useSimStore((s) => s.speed);
  const multiplier = useSimStore((s) => s.multiplier);
  const metrics = useSimStore((s) => s.metrics);
  const density = useTweaksStore((s) => s.density);

  const addNode = useGraphStore((s) => s.addNode);
  const pushToast = useToastStore((s) => s.push);
  const wrapRef = useRef<HTMLDivElement>(null);

  const [dragConn, setDragConn] = useState<DragConn>(null);
  const dragRafRef = useRef<number | null>(null);
  const pendingCursorRef = useRef<{ sx: number; sy: number } | null>(null);
  const pendingTargetRef = useRef<string | null>(null);
  const spaceHeldRef = useRef(false);
  const [marquee, setMarquee] = useState<{ ox: number; oy: number; cx: number; cy: number } | null>(null);

  const nodes = useMemo(() => Object.values(nodesMap), [nodesMap]);
  const edges = useMemo(() => Object.values(edgesMap), [edgesMap]);
  const groups = useMemo(() => Object.values(groupsMap), [groupsMap]);

  // Stable "partial Graph" view for domain group helpers that only read nodes+groups.
  // Lets effectiveNodePos/isHiddenByGroup run without depending on whole graph reference.
  const groupView = useMemo(
    () =>
      ({
        nodes: nodesMap,
        groups: groupsMap,
      }) as unknown as import('$domain/types').Graph,
    [nodesMap, groupsMap],
  );

  const visibleNodes = useMemo(() => nodes.filter((n) => !isHiddenByGroup(groupView, n)), [nodes, groupView]);
  const loadByNode = useMemo(() => {
    const m: Record<string, number> = {};
    for (const n of nodes) m[n.id] = metrics[n.id]?.loadPct ?? 0;
    return m;
  }, [nodes, metrics]);

  // Effective (post-group) positions — does NOT depend on metrics, so unchanged during sim ticks.
  const effectiveNodeMap = useMemo(() => {
    const m: Record<string, NodeSpec> = {};
    for (const n of nodes) {
      const pos = effectiveNodePos(groupView, n);
      m[n.id] = pos === n.pos ? n : { ...n, pos };
    }
    return m;
  }, [nodes, groupView]);

  // Edge endpoint + control-point cache. Rebuilds only when structure/positions change, not on metrics.
  const edgeGeo = useMemo(() => {
    const m = new Map<
      string,
      { ax: number; ay: number; bx: number; by: number; mx: number; my: number; d: string }
    >();
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i]!;
      const a = effectiveNodeMap[e.from];
      const b = effectiveNodeMap[e.to];
      if (!a || !b) continue;
      const pa = project(a.pos.x, a.pos.y);
      const pb = project(b.pos.x, b.pos.y);
      const ax = pa.sx;
      const ay = pa.sy - 20;
      const bx = pb.sx;
      const by = pb.sy - 20;
      const mx = (ax + bx) / 2;
      const my = (ay + by) / 2 - Math.abs(bx - ax) * 0.08 - 12;
      m.set(e.id, { ax, ay, bx, by, mx, my, d: `M ${ax} ${ay} Q ${mx} ${my}, ${bx} ${by}` });
    }
    return m;
  }, [edges, effectiveNodeMap]);

  // ---- viewport helpers ----
  const onWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const delta = -e.deltaY * 0.0015;
      setCamera({ zoom: camera.zoom * (1 + delta) });
    },
    [camera.zoom, setCamera],
  );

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

  // ---- palette DnD ----
  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const kind = e.dataTransfer.getData('compType') as NodeKind;
      if (!kind || !catalog[kind]) return;
      const wrap = wrapRef.current;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      const sx = (e.clientX - rect.left - rect.width / 2 - camera.x) / camera.zoom;
      const sy = (e.clientY - rect.top - rect.height / 2 - camera.y) / camera.zoom;
      const { x, y } = unproject(sx, sy);
      addNode({ kind, pos: { x, y } });
      pushToast(`Added ${catalog[kind].label}`, 'ok');
    },
    [camera, addNode, pushToast],
  );

  // ---- scene-space conversion ----
  const clientToScene = useCallback(
    (clientX: number, clientY: number): { sx: number; sy: number } | null => {
      const wrap = wrapRef.current;
      if (!wrap) return null;
      const rect = wrap.getBoundingClientRect();
      return {
        sx: (clientX - rect.left - rect.width / 2 - camera.x) / camera.zoom,
        sy: (clientY - rect.top - rect.height / 2 - camera.y) / camera.zoom,
      };
    },
    [camera.x, camera.y, camera.zoom],
  );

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

  // ---- port drag ----
  const onPortMouseDown = useCallback(
    (fromId: string, fromPort: Port, e: React.MouseEvent) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      e.preventDefault();
      const scene = clientToScene(e.clientX, e.clientY);
      if (!scene) return;
      setDragConn({ fromId, fromPort, cursor: scene, targetId: null });

      const flush = () => {
        dragRafRef.current = null;
        const cursor = pendingCursorRef.current;
        const targetId = pendingTargetRef.current;
        if (!cursor) return;
        setDragConn((cur) => (cur ? { ...cur, cursor, targetId } : cur));
      };

      const resolveTargetId = (el: Element | null): string | null => {
        let cur: Element | null = el;
        while (cur) {
          if (cur instanceof HTMLElement && cur.dataset.nodeId) return cur.dataset.nodeId;
          cur = cur.parentElement;
        }
        return null;
      };

      const onMove = (ev: MouseEvent) => {
        const s = clientToScene(ev.clientX, ev.clientY);
        if (!s) return;
        pendingCursorRef.current = s;
        const el = document.elementFromPoint(ev.clientX, ev.clientY);
        pendingTargetRef.current = resolveTargetId(el);
        if (dragRafRef.current == null) dragRafRef.current = requestAnimationFrame(flush);
      };

      const onUp = (ev: MouseEvent) => {
        if (dragRafRef.current != null) {
          cancelAnimationFrame(dragRafRef.current);
          dragRafRef.current = null;
        }
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        const el = document.elementFromPoint(ev.clientX, ev.clientY);
        const toId = resolveTargetId(el);
        setDragConn(null);
        pendingCursorRef.current = null;
        pendingTargetRef.current = null;
        if (!toId || toId === fromId) return;
        try {
          useGraphStore.getState().connect({ from: fromId, to: toId, fromPort });
          pushToast('Connected', 'ok');
        } catch (err) {
          pushToast((err as Error).message || 'Failed to connect', 'err');
        }
      };

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [clientToScene, pushToast],
  );

  // ---- click handler: Inspector connect mode finalize OR shift+click multi-select ----
  const onNodeClick = useCallback(
    (nodeId: string, e: React.MouseEvent) => {
      const fromId = useUiStore.getState().connectFromId;
      if (fromId) {
        if (fromId === nodeId) {
          useUiStore.getState().clearConnectFrom();
          pushToast('Cancelled', 'warn');
          return;
        }
        try {
          useGraphStore.getState().connect({ from: fromId, to: nodeId });
          pushToast('Connected', 'ok');
        } catch (err) {
          pushToast((err as Error).message || 'Failed', 'err');
        }
        useUiStore.getState().clearConnectFrom();
        return;
      }
      if (e.shiftKey) {
        useUiStore.getState().toggleNodeInSelection(nodeId);
      }
    },
    [pushToast],
  );

  // ---- edge click ----
  const onEdgeClick = useCallback((edgeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    useUiStore.getState().selectEdge(edgeId);
  }, []);

  // ---- which ports to show ----
  const portsFor = (nodeId: string): boolean => {
    if (dragConn) return nodeId !== dragConn.fromId; // show on targets only, hide on source (handle already there)
    return nodeId === hovered || nodeId === selected || nodeId === connectFromId;
  };

  const connectStatusFor = (nodeId: string): ConnectStatus => {
    if (!dragConn) return 'idle';
    if (dragConn.targetId !== nodeId) return 'idle';
    if (nodeId === dragConn.fromId) return 'invalid';
    // duplicate detection
    const dup = Object.values(edgesMap).some((e) => e.from === dragConn.fromId && e.to === nodeId);
    return dup ? 'invalid' : 'valid';
  };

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

  return (
    <div
      className={`canvas-wrap ${connectFromId ? 'connect-pending' : ''}`}
      ref={wrapRef}
      onWheel={onWheel}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onMouseDown={onBgMouseDown}
    >
      <div className="grid" />

      <div
        className="scene"
        style={{ transform: `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.zoom})` }}
      >
        <svg
          width={SCENE_W}
          height={SCENE_H}
          viewBox={`${-SCENE_W / 2} ${-SCENE_H / 2} ${SCENE_W} ${SCENE_H}`}
          style={{
            position: 'absolute',
            left: -SCENE_W / 2,
            top: -SCENE_H / 2,
            overflow: 'visible',
          }}
        >
          <defs>
            <radialGradient id="floorRad" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="rgba(125,211,252,0.35)" />
              <stop offset="1" stopColor="rgba(125,211,252,0)" />
            </radialGradient>
          </defs>
          <ellipse cx={0} cy={0} rx={600} ry={360} fill="url(#floorRad)" pointerEvents="none" />

          <g opacity="0.3" pointerEvents="none">
            {Array.from({ length: 21 }).map((_, i) => {
              const k = (i - 10) * 80;
              const p1 = project(k, -800);
              const p2 = project(k, 800);
              const p3 = project(-800, k);
              const p4 = project(800, k);
              return (
                <g key={i}>
                  <line
                    x1={p1.sx}
                    y1={p1.sy}
                    x2={p2.sx}
                    y2={p2.sy}
                    stroke="rgba(59,130,246,0.1)"
                    strokeWidth="0.5"
                  />
                  <line
                    x1={p3.sx}
                    y1={p3.sy}
                    x2={p4.sx}
                    y2={p4.sy}
                    stroke="rgba(59,130,246,0.1)"
                    strokeWidth="0.5"
                  />
                </g>
              );
            })}
          </g>

          {showHeat &&
            visibleNodes.map((n) => {
              const p = project(n.pos.x, n.pos.y);
              const l = loadByNode[n.id] ?? 0;
              const color = l > 0.8 ? '#ef4444' : l > 0.6 ? '#f59e0b' : '#3b82f6';
              return (
                <ellipse
                  key={'h' + n.id}
                  cx={p.sx}
                  cy={p.sy}
                  rx={90 + l * 60}
                  ry={50 + l * 30}
                  fill={color}
                  opacity={l * 0.25}
                  style={{ filter: 'blur(24px)' }}
                  pointerEvents="none"
                />
              );
            })}

          <g>
            {edges.map((e) => {
              const geo = edgeGeo.get(e.id);
              if (!geo) return null;
              const la = loadByNode[e.from] ?? 0;
              const lb = loadByNode[e.to] ?? 0;
              const hot = la > 0.8 || lb > 0.8;
              const inChain = highlightChain?.includes(e.id);
              const isSel = selectedEdge === e.id;
              const color = isSel
                ? 'var(--neon)'
                : inChain
                  ? '#ff3a5e'
                  : hot
                    ? '#ef4444'
                    : 'rgba(59,130,246,0.55)';
              return (
                <g key={e.id} className="edge-path">
                  <path
                    d={geo.d}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={14}
                    style={{ cursor: 'pointer' }}
                    onMouseDown={(ev) => ev.stopPropagation()}
                    onClick={(ev) => onEdgeClick(e.id, ev)}
                  />
                  <path
                    d={geo.d}
                    fill="none"
                    stroke={color}
                    strokeWidth={isSel ? 3 : inChain ? 2.2 : 1.2}
                    strokeDasharray={hot ? '4 3' : 'none'}
                    pointerEvents="none"
                    style={{
                      filter: isSel
                        ? 'drop-shadow(0 0 6px var(--neon))'
                        : inChain
                          ? 'drop-shadow(0 0 6px #ef4444)'
                          : hot
                            ? 'drop-shadow(0 0 4px #ef4444)'
                            : 'drop-shadow(0 0 2px rgba(59,130,246,0.35))',
                    }}
                  />
                  <circle cx={geo.bx} cy={geo.by} r={2.5} fill={color} pointerEvents="none" />
                </g>
              );
            })}
          </g>

          {dragConn && (
            <ConnectOverlay
              fromWorld={nodesMap[dragConn.fromId]?.pos ?? { x: 0, y: 0 }}
              fromPort={dragConn.fromPort}
              cursor={dragConn.cursor}
            />
          )}
        </svg>

        <ParticleLayer
          nodes={effectiveNodeMap}
          edges={edges}
          running={simRunning}
          speed={simSpeed}
          loadByNode={loadByNode}
          loadMultiplier={multiplier * (density / 100)}
          sceneW={SCENE_W}
          sceneH={SCENE_H}
        />

        {visibleNodes.map((n) => (
          <SceneNode
            key={n.id}
            node={n}
            selected={selectedIds.includes(n.id) || selected === n.id}
            hovered={hovered === n.id}
            overloaded={(loadByNode[n.id] ?? 0) > 0.85}
            load={loadByNode[n.id] ?? 0}
            simRunning={simRunning}
            show3DBars={show3DBars}
            connectStatus={connectStatusFor(n.id)}
            showPorts={portsFor(n.id)}
            onPortMouseDown={onPortMouseDown}
            onNodeClick={onNodeClick}
          />
        ))}

        {groups
          .filter((g) => g.collapsed)
          .map((g) => (
            <GroupNode key={g.id} group={g} selected={selectedGroup === g.id} hovered={hovered === g.id} />
          ))}

        {groups
          .filter((g) => !g.collapsed)
          .map((g) => (
            <ExpandedGroupFrame key={g.id} group={g} nodesMap={nodesMap} />
          ))}
      </div>

      <CornerHud camera={camera} nodeCount={nodes.length} edgeCount={edges.length} />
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
    </div>
  );
}

function ExpandedGroupFrame({
  group,
  nodesMap,
}: {
  group: import('$domain/types').GroupSpec;
  nodesMap: Record<string, NodeSpec>;
}) {
  // Compute bounding box of member positions in screen space
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const mid of group.memberIds) {
    const n = nodesMap[mid];
    if (!n) continue;
    const p = project(n.pos.x, n.pos.y);
    minX = Math.min(minX, p.sx - 60);
    maxX = Math.max(maxX, p.sx + 60);
    minY = Math.min(minY, p.sy - 80);
    maxY = Math.max(maxY, p.sy + 20);
  }
  if (!isFinite(minX)) return null;
  const pad = 18;
  const w = maxX - minX + pad * 2;
  const h = maxY - minY + pad * 2;
  return (
    <div
      className="group-frame"
      data-group-id={group.id}
      style={{
        position: 'absolute',
        left: minX - pad,
        top: minY - pad,
        width: w,
        height: h,
        border: '1.5px dashed var(--line-2)',
        borderRadius: 14,
        background: 'rgba(59,130,246,0.04)',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: -14,
          left: 14,
          fontFamily: 'var(--mono)',
          fontSize: 10,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          color: 'var(--neon)',
          background: 'white',
          padding: '2px 8px',
          borderRadius: 6,
          border: '1px solid var(--line-2)',
          pointerEvents: 'auto',
          cursor: 'pointer',
        }}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          useGraphStore.getState().toggleGroup(group.id);
        }}
        title="Click to collapse group"
      >
        {group.label} · {group.memberIds.length}
      </div>
    </div>
  );
}

function CornerHud({
  camera,
  nodeCount,
  edgeCount,
}: {
  camera: { zoom: number };
  nodeCount: number;
  edgeCount: number;
}) {
  return (
    <div className="canvas-corner">
      <div className="hdr">
        <span>SCENE · 2.5D</span>
        <span style={{ color: 'var(--neon)' }}>●</span>
      </div>
      <div className="row">
        <span>Camera</span>
        <span className="v">iso · 30°</span>
      </div>
      <div className="row">
        <span>Zoom</span>
        <span className="v">{Math.round(camera.zoom * 100)}%</span>
      </div>
      <div className="row">
        <span>Nodes</span>
        <span className="v">{nodeCount}</span>
      </div>
      <div className="row">
        <span>Edges</span>
        <span className="v">{edgeCount}</span>
      </div>
    </div>
  );
}

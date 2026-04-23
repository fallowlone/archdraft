import { memo, useEffect, useRef } from 'react';
import type { EdgeSpec, NodeSpec } from '$domain/types';
import { project } from './iso2d';

interface Props {
  nodes: Record<string, NodeSpec>;
  edges: EdgeSpec[];
  running: boolean;
  speed: number;
  loadByNode: Record<string, number>;
  loadMultiplier: number;
  sceneW: number;
  sceneH: number;
}

interface Particle {
  t: number;
}

/**
 * Canvas-2D particle renderer. Mutable inputs (edges/nodes/load/speed/multiplier) live in refs
 * so the RAF loop is created once per mount and survives the ~60Hz parent re-renders caused by
 * sim metrics updates. Without this, a deps array including those inputs cancels and recreates
 * the loop every tick — producing zero particles under load.
 */
export const ParticleLayer = memo(function ParticleLayer({
  nodes,
  edges,
  running,
  speed,
  loadByNode,
  loadMultiplier,
  sceneW,
  sceneH,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Record<string, Particle[]>>({});
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef(performance.now());

  // Mirror props into refs so the RAF loop reads the freshest values without re-subscribing.
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  const speedRef = useRef(speed);
  const loadRef = useRef(loadByNode);
  const multRef = useRef(loadMultiplier);
  const sizeRef = useRef({ w: sceneW, h: sceneH });

  nodesRef.current = nodes;
  edgesRef.current = edges;
  speedRef.current = speed;
  loadRef.current = loadByNode;
  multRef.current = loadMultiplier;
  sizeRef.current = { w: sceneW, h: sceneH };

  useEffect(() => {
    if (!running) {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      return;
    }

    const loop = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }
      const dt = Math.min(0.05, (now - lastRef.current) / 1000);
      lastRef.current = now;

      const edges = edgesRef.current;
      const nodes = nodesRef.current;
      const loadByNode = loadRef.current;
      const loadMultiplier = multRef.current;
      const speed = speedRef.current;
      const { w, h } = sizeRef.current;

      // Advance + spawn
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i]!;
        const a = nodes[e.from];
        const b = nodes[e.to];
        if (!a || !b) continue;
        const arr = (particlesRef.current[e.id] ||= []);
        for (let j = arr.length - 1; j >= 0; j--) {
          arr[j]!.t += dt * 0.6 * speed;
          if (arr[j]!.t >= 1) arr.splice(j, 1);
        }
        const aLoad = loadByNode[a.id] ?? 0.3;
        const spawnRate = Math.max(0.2, aLoad) * loadMultiplier * 6 * speed;
        if (Math.random() < spawnRate * dt) arr.push({ t: 0 });
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }
      const dpr = window.devicePixelRatio || 1;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);
      ctx.translate(w / 2, h / 2);

      for (let i = 0; i < edges.length; i++) {
        const e = edges[i]!;
        const a = nodes[e.from];
        const b = nodes[e.to];
        if (!a || !b) continue;
        const pa = project(a.pos.x, a.pos.y);
        const pb = project(b.pos.x, b.pos.y);
        const ax = pa.sx;
        const ay = pa.sy - 20;
        const bx = pb.sx;
        const by = pb.sy - 20;
        const mx = (ax + bx) / 2;
        const my = (ay + by) / 2 - Math.abs(bx - ax) * 0.08 - 12;
        const aLoad = loadByNode[a.id] ?? 0.3;
        const isHot = aLoad > 0.8;
        const color = isHot ? '#ef4444' : '#3b82f6';

        const arr = particlesRef.current[e.id] ?? [];
        for (let p = 0; p < arr.length; p++) {
          const t = arr[p]!.t;
          const omt = 1 - t;
          const x = omt * omt * ax + 2 * omt * t * mx + t * t * bx;
          const y = omt * omt * ay + 2 * omt * t * my + t * t * by;
          ctx.beginPath();
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.25;
          ctx.arc(x, y, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.95;
          ctx.beginPath();
          ctx.arc(x, y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      rafRef.current = requestAnimationFrame(loop);
    };

    lastRef.current = performance.now();
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [running]);

  // HiDPI sizing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = sceneW * dpr;
    canvas.height = sceneH * dpr;
    canvas.style.width = `${sceneW}px`;
    canvas.style.height = `${sceneH}px`;
  }, [sceneW, sceneH]);

  // Clean up stale particle buckets when edges disappear (O(edges) not O(freq))
  useEffect(() => {
    const live = new Set(edges.map((e) => e.id));
    for (const key of Object.keys(particlesRef.current)) {
      if (!live.has(key)) delete particlesRef.current[key];
    }
  }, [edges]);

  return (
    <canvas
      ref={canvasRef}
      className="particle-canvas"
      style={{ left: -sceneW / 2, top: -sceneH / 2, position: 'absolute' }}
    />
  );
});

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
 * Canvas-2D particle renderer. DOM stays flat — we paint particles inside one canvas,
 * advancing them on each RAF tick. Keeps 400+ simultaneous particles cheap.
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

      // Advance + spawn
      for (const e of edges) {
        const a = nodes[e.from];
        const b = nodes[e.to];
        if (!a || !b) continue;
        const arr = (particlesRef.current[e.id] ||= []);
        for (let i = arr.length - 1; i >= 0; i--) {
          arr[i]!.t += dt * 0.6 * speed;
          if (arr[i]!.t >= 1) arr.splice(i, 1);
        }
        const aLoad = loadByNode[a.id] ?? 0.3;
        const spawnRate = Math.max(0.2, aLoad) * loadMultiplier * 6 * speed;
        if (Math.random() < spawnRate * dt) arr.push({ t: 0 });
      }

      // Paint
      const dpr = window.devicePixelRatio || 1;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }
      // The canvas sits at scene origin: translate so (0,0) is middle of logical scene
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, sceneW, sceneH);
      ctx.translate(sceneW / 2, sceneH / 2);

      for (const e of edges) {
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
        for (const p of arr) {
          const t = p.t;
          const x = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * mx + t * t * bx;
          const y = (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * my + t * t * by;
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
  }, [running, speed, edges, nodes, loadByNode, loadMultiplier, sceneW, sceneH]);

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

  return (
    <canvas
      ref={canvasRef}
      className="particle-canvas"
      style={{ left: -sceneW / 2, top: -sceneH / 2, position: 'absolute' }}
    />
  );
});

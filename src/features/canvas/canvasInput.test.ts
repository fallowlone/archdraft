import { describe, expect, it } from 'vitest';
import type { NodeSpec } from '$domain/types';
import { isBackgroundTarget, nodesInsideBox } from './canvasInput';

function el(html: string): Element {
  const host = document.createElement('div');
  host.innerHTML = html;
  return host.firstElementChild!;
}

describe('isBackgroundTarget', () => {
  it('returns false for null / non-element', () => {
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

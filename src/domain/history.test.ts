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

import { beforeEach, describe, expect, it } from 'vitest';
import { createGraph, addNode, connect } from './graph';
import {
  addToGroup,
  createGroup,
  effectiveNodePos,
  isHiddenByGroup,
  moveGroup,
  removeFromGroup,
  removeGroup,
  renameGroup,
  toggleGroup,
} from './group';
import type { Graph } from './types';

let g: Graph;
let nA: string;
let nB: string;
let nC: string;

beforeEach(() => {
  g = createGraph({ name: 'T' });
  ({ graph: g, id: nA } = addNode(g, { kind: 'server', pos: { x: 0, y: 0 } }));
  ({ graph: g, id: nB } = addNode(g, { kind: 'server', pos: { x: 100, y: 0 } }));
  ({ graph: g, id: nC } = addNode(g, { kind: 'server', pos: { x: 50, y: 80 } }));
});

describe('createGroup', () => {
  it('creates a group and stamps parentGroupId on members', () => {
    const { graph, id } = createGroup(g, { memberIds: [nA, nB] });
    expect(graph.groups[id]).toBeDefined();
    expect(graph.groups[id]!.memberIds).toEqual([nA, nB]);
    expect(graph.nodes[nA]!.parentGroupId).toBe(id);
    expect(graph.nodes[nB]!.parentGroupId).toBe(id);
  });

  it('rejects < 2 members', () => {
    expect(() => createGroup(g, { memberIds: [nA] })).toThrow(/at least 2/);
  });

  it('rejects already-grouped node', () => {
    const { graph } = createGroup(g, { memberIds: [nA, nB] });
    expect(() => createGroup(graph, { memberIds: [nA, nC] })).toThrow(/already grouped/);
  });

  it('centroid is average of member positions', () => {
    const { graph, id } = createGroup(g, { memberIds: [nA, nB] });
    expect(graph.groups[id]!.pos).toEqual({ x: 50, y: 0 });
  });
});

describe('removeGroup dissolves and clears parentGroupId', () => {
  it('removes group + unsets parent', () => {
    const { graph, id } = createGroup(g, { memberIds: [nA, nB] });
    const after = removeGroup(graph, id);
    expect(after.groups[id]).toBeUndefined();
    expect(after.nodes[nA]!.parentGroupId).toBeUndefined();
    expect(after.nodes[nB]!.parentGroupId).toBeUndefined();
  });
});

describe('toggleGroup flips collapsed', () => {
  it('flips state', () => {
    const { graph, id } = createGroup(g, { memberIds: [nA, nB] });
    expect(graph.groups[id]!.collapsed).toBe(true);
    const toggled = toggleGroup(graph, id);
    expect(toggled.groups[id]!.collapsed).toBe(false);
  });
});

describe('moveGroup shifts members by delta', () => {
  it('members shift by same delta', () => {
    const { graph, id } = createGroup(g, { memberIds: [nA, nB] });
    const moved = moveGroup(graph, id, { x: 200, y: 100 });
    // original centroid was (50, 0); delta = (150, 100)
    expect(moved.nodes[nA]!.pos).toEqual({ x: 150, y: 100 });
    expect(moved.nodes[nB]!.pos).toEqual({ x: 250, y: 100 });
    expect(moved.groups[id]!.pos).toEqual({ x: 200, y: 100 });
  });
});

describe('addToGroup + removeFromGroup', () => {
  it('adds a third member', () => {
    const { graph, id } = createGroup(g, { memberIds: [nA, nB] });
    const added = addToGroup(graph, id, [nC]);
    expect(added.groups[id]!.memberIds).toContain(nC);
    expect(added.nodes[nC]!.parentGroupId).toBe(id);
  });

  it('removes a member; group survives with 2+ remaining', () => {
    let gr = createGroup(g, { memberIds: [nA, nB, nC] }).graph;
    gr = removeFromGroup(gr, [nC]);
    expect(gr.nodes[nC]!.parentGroupId).toBeUndefined();
    const gid = Object.keys(gr.groups)[0]!;
    expect(gr.groups[gid]!.memberIds).toEqual([nA, nB]);
  });

  it('auto-dissolves when < 2 remain', () => {
    const { graph, id } = createGroup(g, { memberIds: [nA, nB] });
    const after = removeFromGroup(graph, [nB]);
    expect(after.groups[id]).toBeUndefined();
    expect(after.nodes[nA]!.parentGroupId).toBeUndefined();
  });
});

describe('renameGroup', () => {
  it('updates label', () => {
    const { graph, id } = createGroup(g, { memberIds: [nA, nB] });
    const renamed = renameGroup(graph, id, 'Web cluster');
    expect(renamed.groups[id]!.label).toBe('Web cluster');
  });
});

describe('helpers', () => {
  it('isHiddenByGroup respects collapsed flag', () => {
    const { graph, id } = createGroup(g, { memberIds: [nA, nB] });
    expect(isHiddenByGroup(graph, graph.nodes[nA]!)).toBe(true);
    const toggled = toggleGroup(graph, id);
    expect(isHiddenByGroup(toggled, toggled.nodes[nA]!)).toBe(false);
  });

  it('effectiveNodePos returns group pos when collapsed', () => {
    const { graph, id } = createGroup(g, { memberIds: [nA, nB] });
    expect(effectiveNodePos(graph, graph.nodes[nA]!)).toEqual(graph.groups[id]!.pos);
  });

  it('connect still works across nodes regardless of grouping', () => {
    const { graph } = createGroup(g, { memberIds: [nA, nB] });
    const { graph: afterConnect, id: eid } = connect(graph, { from: nA, to: nC });
    expect(afterConnect.edges[eid]).toBeDefined();
  });
});

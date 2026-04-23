import { newId } from './ids';
import type { Graph, GroupSpec, NodeSpec } from './types';

interface CreateGroupInput {
  memberIds: string[];
  label?: string;
  collapsed?: boolean;
}

/** Create a group from existing nodes. Rejects when < 2 members or any member already belongs to another group. */
export function createGroup(g: Graph, input: CreateGroupInput): { graph: Graph; id: string } {
  if (input.memberIds.length < 2) throw new Error('group needs at least 2 members');
  for (const mid of input.memberIds) {
    const n = g.nodes[mid];
    if (!n) throw new Error(`member missing: ${mid}`);
    if (n.parentGroupId) throw new Error(`node already grouped: ${mid}`);
  }

  const id = newId('grp');
  const centroid = computeCentroid(g, input.memberIds);
  const group: GroupSpec = {
    id,
    label: input.label ?? `Group (${input.memberIds.length})`,
    pos: centroid,
    memberIds: [...input.memberIds],
    collapsed: input.collapsed ?? true,
  };

  const nodes = { ...g.nodes };
  for (const mid of input.memberIds) nodes[mid] = { ...nodes[mid]!, parentGroupId: id };

  return { graph: touch({ ...g, nodes, groups: { ...g.groups, [id]: group } }), id };
}

/** Dissolve a group: remove parentGroupId from all members, drop the group. */
export function removeGroup(g: Graph, id: string): Graph {
  const group = g.groups[id];
  if (!group) return g;
  const nodes = { ...g.nodes };
  for (const mid of group.memberIds) {
    const n = nodes[mid];
    if (!n) continue;
    const { parentGroupId: _omit, ...rest } = n;
    void _omit;
    nodes[mid] = rest;
  }
  const groups = { ...g.groups };
  delete groups[id];
  return touch({ ...g, nodes, groups });
}

export function toggleGroup(g: Graph, id: string): Graph {
  const group = g.groups[id];
  if (!group) return g;
  return touch({
    ...g,
    groups: { ...g.groups, [id]: { ...group, collapsed: !group.collapsed } },
  });
}

export function renameGroup(g: Graph, id: string, label: string): Graph {
  const group = g.groups[id];
  if (!group) return g;
  return touch({ ...g, groups: { ...g.groups, [id]: { ...group, label } } });
}

/**
 * Move a collapsed group by delta; also shifts all member positions by the same delta,
 * so when the group is expanded the members stay in a sensible layout.
 */
export function moveGroup(g: Graph, id: string, pos: { x: number; y: number }): Graph {
  const group = g.groups[id];
  if (!group) return g;
  const dx = pos.x - group.pos.x;
  const dy = pos.y - group.pos.y;
  const nodes = { ...g.nodes };
  for (const mid of group.memberIds) {
    const n = nodes[mid];
    if (!n) continue;
    nodes[mid] = { ...n, pos: { x: n.pos.x + dx, y: n.pos.y + dy } };
  }
  return touch({
    ...g,
    nodes,
    groups: { ...g.groups, [id]: { ...group, pos } },
  });
}

/** Add more members into an existing group. Rejects already-grouped nodes. */
export function addToGroup(g: Graph, groupId: string, memberIds: string[]): Graph {
  const group = g.groups[groupId];
  if (!group) return g;
  for (const mid of memberIds) {
    const n = g.nodes[mid];
    if (!n) throw new Error(`member missing: ${mid}`);
    if (n.parentGroupId && n.parentGroupId !== groupId) throw new Error(`already grouped: ${mid}`);
  }
  const nodes = { ...g.nodes };
  for (const mid of memberIds) nodes[mid] = { ...nodes[mid]!, parentGroupId: groupId };
  const newMembers = Array.from(new Set([...group.memberIds, ...memberIds]));
  return touch({
    ...g,
    nodes,
    groups: { ...g.groups, [groupId]: { ...group, memberIds: newMembers } },
  });
}

export function removeFromGroup(g: Graph, memberIds: string[]): Graph {
  const nodes = { ...g.nodes };
  const groupsByMember: Record<string, string[]> = {};
  for (const mid of memberIds) {
    const n = nodes[mid];
    if (!n?.parentGroupId) continue;
    (groupsByMember[n.parentGroupId] ??= []).push(mid);
    const { parentGroupId: _omit, ...rest } = n;
    void _omit;
    nodes[mid] = rest;
  }

  const groups = { ...g.groups };
  for (const [gid, removed] of Object.entries(groupsByMember)) {
    const gr = groups[gid];
    if (!gr) continue;
    const remaining = gr.memberIds.filter((x) => !removed.includes(x));
    if (remaining.length < 2) {
      // auto-dissolve group that would have < 2 members
      for (const survivor of remaining) {
        const n = nodes[survivor];
        if (!n) continue;
        const { parentGroupId: _omit, ...rest } = n;
        void _omit;
        nodes[survivor] = rest;
      }
      delete groups[gid];
    } else {
      groups[gid] = { ...gr, memberIds: remaining };
    }
  }
  return touch({ ...g, nodes, groups });
}

/** Helper: is a node hidden because its group is collapsed? */
export function isHiddenByGroup(g: Graph, n: NodeSpec): boolean {
  if (!n.parentGroupId) return false;
  return g.groups[n.parentGroupId]?.collapsed === true;
}

/** Helper: for an edge endpoint, return either the node's own pos or the group pos if hidden. */
export function effectiveNodePos(g: Graph, n: NodeSpec): { x: number; y: number } {
  if (n.parentGroupId) {
    const gr = g.groups[n.parentGroupId];
    if (gr?.collapsed) return gr.pos;
  }
  return n.pos;
}

function computeCentroid(g: Graph, memberIds: string[]): { x: number; y: number } {
  let sx = 0;
  let sy = 0;
  let count = 0;
  for (const mid of memberIds) {
    const n = g.nodes[mid];
    if (!n) continue;
    sx += n.pos.x;
    sy += n.pos.y;
    count++;
  }
  if (!count) return { x: 0, y: 0 };
  return { x: sx / count, y: sy / count };
}

function touch(g: Graph): Graph {
  return { ...g, updatedAt: Date.now() };
}

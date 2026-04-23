import { newId } from './ids';
import type { EdgeSpec, Graph, Issue, NodeKind, NodeMetrics, NodeSpec } from './types';

const MEDIA_LABEL_RE = /video|media|static/i;
const DB_KINDS: NodeKind[] = ['db_sql', 'db_nosql', 'redis'];

export function validateStatic(g: Graph): Issue[] {
  const issues: Issue[] = [];
  const nodes = Object.values(g.nodes);
  const byId = g.nodes;

  const incoming = buildIncoming(g);
  const outgoing = buildOutgoing(g);

  for (const n of nodes) {
    if (n.kind !== 'client' && (incoming[n.id]?.length ?? 0) === 0 && (outgoing[n.id]?.length ?? 0) === 0) {
      issues.push(issue('unreachable', 'warn', `${n.label} is unreachable`, { nodeId: n.id }));
    } else if (n.kind !== 'client' && (incoming[n.id]?.length ?? 0) === 0) {
      issues.push(issue('unreachable', 'warn', `${n.label} has no incoming connections`, { nodeId: n.id }));
    }

    if (DB_KINDS.includes(n.kind) && n.instances === 1 && (incoming[n.id]?.length ?? 0) >= 2) {
      issues.push(issue('spof', 'error', `${n.label} is a single point of failure`, { nodeId: n.id }));
    }

    if (n.instances > 1 && !hasUpstreamKind(g, incoming, n.id, 'lb')) {
      issues.push(issue('no-lb', 'warn', `${n.label} is scaled but has no LB upstream`, { nodeId: n.id }));
    }

    if ((n.kind === 'gateway' || n.kind === 'server' || n.kind === 'microservice') && isReachableFromClient(g, incoming, n.id)) {
      if (!hasAuthBetweenClient(g, incoming, byId, n.id)) {
        issues.push(issue('no-auth', 'warn', `${n.label} lacks auth between client`, { nodeId: n.id }));
      }
    }

    const isMedia = n.kind === 's3' || (n.kind === 'server' && MEDIA_LABEL_RE.test(n.label));
    if (isMedia && isReachableFromClient(g, incoming, n.id)) {
      if (!hasCdnBetween(g, incoming, byId, n.id)) {
        issues.push(issue('no-cdn', 'info', `${n.label} serves media without CDN`, { nodeId: n.id }));
      }
    }
  }

  return issues;
}

export function validateRuntime(g: Graph, metrics: Record<string, NodeMetrics>): Issue[] {
  const issues: Issue[] = [];
  for (const [nid, m] of Object.entries(metrics)) {
    if (m.status === 'over' || m.status === 'fail') {
      const n = g.nodes[nid];
      if (!n) continue;
      issues.push(issue('overload', m.status === 'fail' ? 'error' : 'warn', `${n.label} overloaded (${Math.round(m.loadPct * 100)}%)`, { nodeId: nid }));
    }
    if (m.cascadeFromId) {
      const from = g.nodes[m.cascadeFromId];
      const to = g.nodes[nid];
      if (from && to) {
        issues.push(issue('cascade', 'error', `${to.label} cascade failure from ${from.label}`, { nodeId: nid }));
      }
    }
  }
  return issues;
}

function issue(kind: Issue['kind'], severity: Issue['severity'], message: string, extra: { nodeId?: string; edgeId?: string } = {}): Issue {
  return { id: newId('iss'), kind, severity, message, ...extra };
}

function buildIncoming(g: Graph): Record<string, EdgeSpec[]> {
  const m: Record<string, EdgeSpec[]> = {};
  for (const e of Object.values(g.edges)) (m[e.to] ??= []).push(e);
  return m;
}

function buildOutgoing(g: Graph): Record<string, EdgeSpec[]> {
  const m: Record<string, EdgeSpec[]> = {};
  for (const e of Object.values(g.edges)) (m[e.from] ??= []).push(e);
  return m;
}

function hasUpstreamKind(g: Graph, incoming: Record<string, EdgeSpec[]>, nid: string, kind: NodeKind): boolean {
  for (const e of incoming[nid] ?? []) {
    if (g.nodes[e.from]?.kind === kind) return true;
  }
  return false;
}

function isReachableFromClient(g: Graph, incoming: Record<string, EdgeSpec[]>, nid: string, seen = new Set<string>()): boolean {
  if (seen.has(nid)) return false;
  seen.add(nid);
  for (const e of incoming[nid] ?? []) {
    const from = g.nodes[e.from];
    if (!from) continue;
    if (from.kind === 'client') return true;
    if (isReachableFromClient(g, incoming, from.id, seen)) return true;
  }
  return false;
}

function hasAuthBetweenClient(g: Graph, incoming: Record<string, EdgeSpec[]>, byId: Record<string, NodeSpec>, nid: string, seen = new Set<string>()): boolean {
  if (seen.has(nid)) return false;
  seen.add(nid);
  for (const e of incoming[nid] ?? []) {
    const from = byId[e.from];
    if (!from) continue;
    if (from.kind === 'auth') return true;
    if (from.kind === 'client') return false;
    if (hasAuthBetweenClient(g, incoming, byId, from.id, seen)) return true;
  }
  return false;
}

function isConsumedByClient(g: Graph, outgoing: Record<string, EdgeSpec[]>, byId: Record<string, NodeSpec>, nid: string, seen = new Set<string>()): boolean {
  if (seen.has(nid)) return false;
  seen.add(nid);
  for (const e of outgoing[nid] ?? []) {
    const to = byId[e.to];
    if (!to) continue;
    if (to.kind === 'client') return true;
    if (isConsumedByClient(g, outgoing, byId, to.id, seen)) return true;
  }
  return false;
}

function hasCdnBetween(g: Graph, incoming: Record<string, EdgeSpec[]>, byId: Record<string, NodeSpec>, nid: string, seen = new Set<string>()): boolean {
  if (seen.has(nid)) return false;
  seen.add(nid);
  for (const e of incoming[nid] ?? []) {
    const from = byId[e.from];
    if (!from) continue;
    if (from.kind === 'cdn') return true;
    if (from.kind === 'client') return false;
    if (hasCdnBetween(g, incoming, byId, from.id, seen)) return true;
  }
  return false;
}

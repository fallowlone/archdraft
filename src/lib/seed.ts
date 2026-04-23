import type { Graph, NodeKind } from '$domain/types';
import { newId } from '$domain/ids';
import { catalog } from '$domain/catalog';

interface SeedNode {
  id: string;
  kind: NodeKind;
  pos: { x: number; y: number };
  label: string;
  instances: number;
  capacity: number;
  cpu: number;
  ram: number;
}

interface SeedEdge {
  id: string;
  from: string;
  to: string;
  protocol: 'http' | 'grpc' | 'tcp' | 'amqp' | 'ws';
  latencyMs: number;
  rps: number;
  bandwidthMbps?: number;
}

/** Mirrors sysdes VIDEO_SCENARIO — used so the editor opens populated like the design. */
export function videoStreamingSeed(): Graph {
  const n: SeedNode[] = [
    mk('n1', 'client', -420, 0, 'Viewers', 1, 850),
    mk('n2', 'cdn', -240, -150, 'CDN Edge', 48, 720),
    mk('n3', 'lb', -60, -60, 'Load Balancer', 6, 410),
    mk('n4', 'gateway', 100, -180, 'API Gateway', 8, 380),
    mk('n5', 'auth', 260, -80, 'Auth Service', 4, 180),
    mk('n6', 'server', 100, 40, 'Stream API', 12, 340),
    mk('n7', 'microservice', 300, 80, 'Recommend', 6, 220),
    mk('n8', 'cache', -80, 160, 'Redis Cache', 3, 920),
    mk('n9', 'db_sql', 120, 230, 'Metadata DB', 3, 160),
    mk('n10', 'queue', 320, 240, 'Event Bus', 4, 410),
    mk('n11', 's3', -260, 100, 'Video Storage', 1, 680),
    mk('n12', 'monitor', 480, 0, 'Prometheus', 1, 120),
  ];

  const e: SeedEdge[] = [
    ed('e1', 'n1', 'n2', 'http', 18, 2400),
    ed('e2', 'n2', 'n3', 'http', 12, 1800),
    ed('e3', 'n3', 'n4', 'http', 3, 2000),
    ed('e4', 'n4', 'n5', 'grpc', 4, 500),
    ed('e5', 'n4', 'n6', 'grpc', 5, 1200),
    ed('e6', 'n6', 'n7', 'grpc', 6, 600),
    ed('e7', 'n6', 'n8', 'tcp', 1, 1400),
    ed('e8', 'n8', 'n9', 'tcp', 8, 400),
    ed('e9', 'n6', 'n9', 'tcp', 9, 320),
    ed('e10', 'n6', 'n10', 'amqp', 2, 800),
    ed('e11', 'n2', 'n11', 'http', 14, 3200),
    ed('e12', 'n10', 'n12', 'http', 2, 200),
    ed('e13', 'n9', 'n12', 'http', 2, 160),
    ed('e14', 'n7', 'n9', 'tcp', 10, 280),
  ];

  const now = Date.now();
  const nodes: Graph['nodes'] = {};
  for (const x of n) nodes[x.id] = x;
  const edges: Graph['edges'] = {};
  for (const x of e) edges[x.id] = { ...x, fromPort: 'E', toPort: 'W' };

  return {
    id: newId('g'),
    name: 'Video Streaming Platform',
    createdAt: now,
    updatedAt: now,
    nodes,
    edges,
    groups: {},
    viewport: { zoom: 0.85, pan: { x: 0, y: 0 } },
  };
}

function mk(
  id: string,
  kind: NodeKind,
  x: number,
  y: number,
  label: string,
  instances: number,
  rps: number,
): SeedNode {
  const d = catalog[kind];
  return {
    id,
    kind,
    pos: { x, y },
    label,
    instances,
    // derive capacity so that at multiplier=1 the n9 (db_sql) is near overload, matching design
    capacity: Math.max(100, Math.round((rps * 1.2) / instances)),
    cpu: d.cpu,
    ram: d.ram,
  };
}

function ed(
  id: string,
  from: string,
  to: string,
  protocol: SeedEdge['protocol'],
  latencyMs: number,
  rps: number,
): SeedEdge {
  return { id, from, to, protocol, latencyMs, rps };
}

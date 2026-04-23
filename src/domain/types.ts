export type NodeKind =
  | 'client'
  | 'cdn'
  | 'lb'
  | 'gateway'
  | 'auth'
  | 'server'
  | 'microservice'
  | 'cache'
  | 'redis'
  | 'queue'
  | 'db_sql'
  | 'db_nosql'
  | 's3'
  | 'monitor'
  | 'nextjs'
  | 'react'
  | 'vue'
  | 'angular'
  | 'nodejs'
  | 'go'
  | 'python';

export type NodeCategory = 'infra' | 'data' | 'frontend' | 'backend';
export type Port = 'N' | 'E' | 'S' | 'W';
export type NodeStatus = 'ok' | 'warn' | 'over' | 'fail';
export type Protocol = 'http' | 'grpc' | 'ws' | 'tcp' | 'amqp';

export interface NodeSpec {
  id: string;
  kind: NodeKind;
  label: string;
  pos: { x: number; y: number };
  instances: number;
  capacity: number;
  cpu?: number;
  ram?: number;
  notes?: string;
  parentGroupId?: string;
}

export interface GroupSpec {
  id: string;
  label: string;
  pos: { x: number; y: number };
  memberIds: string[];
  collapsed: boolean;
}

export interface EdgeSpec {
  id: string;
  from: string;
  to: string;
  fromPort: Port;
  toPort: Port;
  protocol: Protocol;
  latencyMs: number;
  rps: number;
  bandwidthMbps?: number;
}

export interface Graph {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  nodes: Record<string, NodeSpec>;
  edges: Record<string, EdgeSpec>;
  groups: Record<string, GroupSpec>;
  viewport: { zoom: number; pan: { x: number; y: number } };
}

export interface NodeMetrics {
  loadPct: number;
  status: NodeStatus;
  cascadeFromId?: string;
}

export interface SimState {
  running: boolean;
  speed: number;
  tick: number;
  metrics: Record<string, NodeMetrics>;
  overloadedEdges: Set<string>;
}

export type IssueKind = 'spof' | 'unreachable' | 'no-auth' | 'no-cdn' | 'no-lb' | 'overload' | 'cascade';

export interface Issue {
  id: string;
  severity: 'info' | 'warn' | 'error';
  kind: IssueKind;
  nodeId?: string;
  edgeId?: string;
  message: string;
}

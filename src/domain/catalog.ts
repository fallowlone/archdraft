import type { NodeKind, NodeCategory } from './types';

export interface CatalogEntry {
  label: string;
  category: NodeCategory;
  capacity: number;
  cpu: number;
  ram: number;
  color: string;
  iconKey: string;
}

export const catalog: Record<NodeKind, CatalogEntry> = {
  client:       { label: 'Client',       category: 'infra',    capacity: 10000, cpu: 5,  ram: 64,   color: '#3b82f6', iconKey: 'client' },
  cdn:          { label: 'CDN',          category: 'infra',    capacity: 50000, cpu: 10, ram: 128,  color: '#06b6d4', iconKey: 'cdn' },
  lb:           { label: 'Load Balancer',category: 'infra',    capacity: 20000, cpu: 20, ram: 256,  color: '#8b5cf6', iconKey: 'lb' },
  gateway:      { label: 'API Gateway',  category: 'infra',    capacity: 8000,  cpu: 30, ram: 512,  color: '#3b82f6', iconKey: 'gateway' },
  auth:         { label: 'Auth',         category: 'infra',    capacity: 5000,  cpu: 25, ram: 256,  color: '#10b981', iconKey: 'auth' },
  server:       { label: 'Server',       category: 'backend',  capacity: 3000,  cpu: 50, ram: 1024, color: '#3b82f6', iconKey: 'server' },
  microservice: { label: 'Microservice', category: 'backend',  capacity: 2000,  cpu: 40, ram: 512,  color: '#8b5cf6', iconKey: 'microservice' },
  cache:        { label: 'Cache',        category: 'data',     capacity: 40000, cpu: 15, ram: 2048, color: '#f59e0b', iconKey: 'cache' },
  redis:        { label: 'Redis',        category: 'data',     capacity: 30000, cpu: 20, ram: 4096, color: '#dc2626', iconKey: 'redis' },
  queue:        { label: 'Queue',        category: 'data',     capacity: 20000, cpu: 20, ram: 512,  color: '#f59e0b', iconKey: 'queue' },
  db_sql:       { label: 'SQL DB',       category: 'data',     capacity: 1500,  cpu: 60, ram: 8192, color: '#06b6d4', iconKey: 'db_sql' },
  db_nosql:     { label: 'NoSQL DB',     category: 'data',     capacity: 4000,  cpu: 50, ram: 4096, color: '#10b981', iconKey: 'db_nosql' },
  s3:           { label: 'Object Store', category: 'data',     capacity: 10000, cpu: 5,  ram: 128,  color: '#8b5cf6', iconKey: 's3' },
  monitor:      { label: 'Monitor',      category: 'infra',    capacity: 8000,  cpu: 10, ram: 256,  color: '#06b6d4', iconKey: 'monitor' },
  nextjs:       { label: 'Next.js',      category: 'frontend', capacity: 2000,  cpu: 30, ram: 512,  color: '#0f172a', iconKey: 'nextjs' },
  react:        { label: 'React',        category: 'frontend', capacity: 5000,  cpu: 10, ram: 128,  color: '#06b6d4', iconKey: 'react' },
  vue:          { label: 'Vue',          category: 'frontend', capacity: 5000,  cpu: 10, ram: 128,  color: '#10b981', iconKey: 'vue' },
  angular:      { label: 'Angular',      category: 'frontend', capacity: 4000,  cpu: 15, ram: 256,  color: '#dc2626', iconKey: 'angular' },
  nodejs:       { label: 'Node.js',      category: 'backend',  capacity: 3000,  cpu: 40, ram: 512,  color: '#10b981', iconKey: 'nodejs' },
  go:           { label: 'Go',           category: 'backend',  capacity: 8000,  cpu: 30, ram: 256,  color: '#06b6d4', iconKey: 'go' },
  python:       { label: 'Python',       category: 'backend',  capacity: 1500,  cpu: 50, ram: 512,  color: '#f59e0b', iconKey: 'python' },
};

export const categoriesOrder: NodeCategory[] = ['infra', 'data', 'frontend', 'backend'];

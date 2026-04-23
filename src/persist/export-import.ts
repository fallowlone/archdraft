import type { Graph } from '$domain/types';

export function exportGraph(g: Graph): Blob {
  const json = JSON.stringify(g, null, 2);
  return new Blob([json], { type: 'application/json' });
}

export function downloadGraph(g: Graph): void {
  const blob = exportGraph(g);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${g.name.replace(/[^\w-]+/g, '_')}.archdraft.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function importGraph(file: File): Promise<Graph> {
  const text = await file.text();
  const parsed = JSON.parse(text) as unknown;
  if (!isGraph(parsed)) throw new Error('Not a valid archdraft graph JSON');
  return parsed;
}

function isGraph(v: unknown): v is Graph {
  if (!v || typeof v !== 'object') return false;
  const g = v as Partial<Graph>;
  return (
    typeof g.id === 'string' &&
    typeof g.name === 'string' &&
    typeof g.createdAt === 'number' &&
    typeof g.updatedAt === 'number' &&
    !!g.nodes &&
    typeof g.nodes === 'object' &&
    !!g.edges &&
    typeof g.edges === 'object' &&
    !!g.viewport
  );
}

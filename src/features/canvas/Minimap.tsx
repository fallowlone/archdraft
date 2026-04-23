import { memo, useMemo } from 'react';
import { useGraphStore } from '$stores/graph';
import { useSimStore } from '$stores/sim';
import { useUiStore } from '$stores/ui';
import { project } from './iso2d';

export const Minimap = memo(function Minimap() {
  const nodesMap = useGraphStore((s) => s.graph.nodes);
  const edgesMap = useGraphStore((s) => s.graph.edges);
  const metrics = useSimStore((s) => s.metrics);
  const camera = useUiStore((s) => s.camera);

  const { edges, nodes } = useMemo(
    () => ({ edges: Object.values(edgesMap), nodes: Object.values(nodesMap) }),
    [edgesMap, nodesMap],
  );

  return (
    <div className="minimap">
      <svg viewBox="0 0 180 120" width="100%" height="100%">
        <rect width="180" height="120" fill="#f0f9ff" />
        {edges.map((e) => {
          const a = nodesMap[e.from];
          const b = nodesMap[e.to];
          if (!a || !b) return null;
          const pa = project(a.pos.x, a.pos.y);
          const pb = project(b.pos.x, b.pos.y);
          return (
            <line
              key={e.id}
              x1={90 + pa.sx * 0.12}
              y1={60 + pa.sy * 0.12}
              x2={90 + pb.sx * 0.12}
              y2={60 + pb.sy * 0.12}
              stroke="rgba(59,130,246,0.45)"
              strokeWidth="0.4"
            />
          );
        })}
        {nodes.map((n) => {
          const p = project(n.pos.x, n.pos.y);
          const l = metrics[n.id]?.loadPct ?? 0;
          const hot = l > 0.85;
          return (
            <circle
              key={n.id}
              cx={90 + p.sx * 0.12}
              cy={60 + p.sy * 0.12}
              r={hot ? 2.5 : 1.5}
              fill={hot ? '#ef4444' : '#3b82f6'}
              style={{ filter: `drop-shadow(0 0 2px ${hot ? '#ef4444' : '#3b82f6'})` }}
            />
          );
        })}
        <rect
          x={90 - 40 - camera.x * 0.08}
          y={60 - 25 - camera.y * 0.08}
          width={(80 / camera.zoom) * 0.7}
          height={(50 / camera.zoom) * 0.7}
          fill="none"
          stroke="rgba(59,130,246,0.6)"
          strokeWidth="0.8"
          rx="2"
        />
      </svg>
    </div>
  );
});

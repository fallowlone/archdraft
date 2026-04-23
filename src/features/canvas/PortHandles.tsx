import { memo } from 'react';
import type { Port } from '$domain/types';
import { portOffset } from './iso2d';

const PORTS: Port[] = ['N', 'E', 'S', 'W'];

interface Props {
  onPortMouseDown: (port: Port, e: React.MouseEvent) => void;
  visible: boolean;
}

/**
 * Renders 4 port handles at N/E/S/W relative to the node's iso center.
 * Coordinates are relative to the SceneNode wrapper (which is already translated to baseX/baseY).
 * The node body wrapper has width 110, height 90; its center sits at (55, 30) in local coords
 * because the plinth anchor in Node2D5 is at y=64 in svg-space = ~y=30 in local render.
 * We offset ports from the plinth center: (55, 60).
 */
const NODE_CENTER = { x: 55, y: 60 };

export const PortHandles = memo(function PortHandles({ onPortMouseDown, visible }: Props) {
  if (!visible) return null;
  return (
    <>
      {PORTS.map((p) => {
        const off = portOffset(p);
        const cx = NODE_CENTER.x + off.dx * 0.4;
        const cy = NODE_CENTER.y + off.dy * 0.4;
        return (
          <div
            key={p}
            className="port-handle"
            data-port={p}
            style={{ left: cx - 6, top: cy - 6 }}
            onMouseDown={(e) => {
              e.stopPropagation();
              onPortMouseDown(p, e);
            }}
          />
        );
      })}
    </>
  );
});

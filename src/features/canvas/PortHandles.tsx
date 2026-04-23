import { memo } from 'react';
import type { Port } from '$domain/types';
import { portOffset } from './iso2d';

interface Props {
  onPortMouseDown: (port: Port, e: React.MouseEvent) => void;
  port: Port | null;
}

/**
 * Renders a single port handle at the specified N/E/S/W position, or nothing.
 * Coordinates are relative to the SceneNode wrapper (110×90 local box).
 * Port anchor sits on the projected iso plinth center at (55, 60).
 */
const NODE_CENTER = { x: 55, y: 60 };

export const PortHandles = memo(function PortHandles({ onPortMouseDown, port }: Props) {
  if (!port) return null;
  const off = portOffset(port);
  const cx = NODE_CENTER.x + off.dx * 0.4;
  const cy = NODE_CENTER.y + off.dy * 0.4;
  return (
    <div
      className="port-handle"
      data-port={port}
      style={{ left: cx - 4, top: cy - 4 }}
      onMouseDown={(e) => {
        e.stopPropagation();
        onPortMouseDown(port, e);
      }}
    />
  );
});

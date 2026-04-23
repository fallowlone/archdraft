import { useGraphStore } from '$stores/graph';
import { useToastStore } from '$lib/toasts';
import { useUiStore } from '$stores/ui';

export function CanvasTools() {
  const camera = useUiStore((s) => s.camera);
  const setCamera = useUiStore((s) => s.setCamera);
  const showHeat = useUiStore((s) => s.showHeat);
  const show3DBars = useUiStore((s) => s.show3DBars);
  const toggleHeat = useUiStore((s) => s.toggleHeat);
  const toggle3DBars = useUiStore((s) => s.toggle3DBars);
  const selectedNodeIds = useUiStore((s) => s.selectedNodeIds);
  const createGroup = useGraphStore((s) => s.createGroup);
  const undo = useGraphStore((s) => s.undo);
  const redo = useGraphStore((s) => s.redo);
  const pushToast = useToastStore((s) => s.push);
  const canGroup = selectedNodeIds.length >= 2;

  const doGroup = () => {
    if (!canGroup) {
      pushToast('Select 2+ nodes with Shift', 'warn');
      return;
    }
    try {
      createGroup(selectedNodeIds);
      pushToast('Grouped', 'ok');
    } catch (err) {
      pushToast((err as Error).message || 'Failed', 'err');
    }
  };

  return (
    <div className="canvas-tools">
      <Btn title="Zoom in" onClick={() => setCamera({ zoom: Math.min(2.4, camera.zoom * 1.2) })}>
        <path d="M8 3v10M3 8h10" />
      </Btn>
      <Btn title="Zoom out" onClick={() => setCamera({ zoom: Math.max(0.3, camera.zoom / 1.2) })}>
        <path d="M3 8h10" />
      </Btn>
      <Btn title="Reset" onClick={() => setCamera({ x: 0, y: 0, zoom: 1 })}>
        <path d="M3 8a5 5 0 1 0 1.5-3.5M3 3v3h3" />
      </Btn>
      <div className="sep" />
      <Btn
        title={canGroup ? 'Group selected (G)' : 'Group — shift-click 2+ nodes'}
        active={canGroup}
        onClick={doGroup}
      >
        <path d="M3 3h5v5H3zM8 8h5v5H8z" />
      </Btn>
      <div className="sep" />
      <Btn title="Heatmap" active={showHeat} onClick={toggleHeat}>
        <path d="M4 11c0-2 1-3 2-3s2 1 2-1 1-3 2-3 2 1 2 3M3 13h10" />
      </Btn>
      <Btn title="Load bars" active={show3DBars} onClick={toggle3DBars}>
        <path d="M3 13V9M7 13V5M11 13V7" />
      </Btn>
      <div className="sep" />
      <Btn
        title="Undo"
        onClick={() => {
          undo();
          pushToast('Undo', 'ok');
        }}
      >
        <path d="M6 4L3 7l3 3M3 7h7a3 3 0 0 1 0 6H7" />
      </Btn>
      <Btn
        title="Redo"
        onClick={() => {
          redo();
          pushToast('Redo', 'ok');
        }}
      >
        <path d="M10 4l3 3-3 3M13 7H6a3 3 0 0 0 0 6h3" />
      </Btn>
    </div>
  );
}

function Btn({
  title,
  active,
  onClick,
  children,
}: {
  title: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button className={active ? 'active' : ''} onClick={onClick} title={title}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
          {children}
        </g>
      </svg>
    </button>
  );
}

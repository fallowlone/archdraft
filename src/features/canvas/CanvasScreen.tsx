import { Scene } from './Scene';
import { Palette } from './Palette';
import { Inspector } from './Inspector';
import { CanvasTools } from './CanvasTools';
import { SelectionActionBar } from './SelectionActionBar';
import { Minimap } from './Minimap';
import { Playback } from './Playback';

interface Props {
  sim: boolean;
}

export function CanvasScreen({ sim }: Props) {
  return (
    <div className="editor">
      <Palette />
      <div className="canvas-col">
        <Scene simForcedOn={sim} highlightChain={null} />
        <CanvasTools />
        <SelectionActionBar />
        <Minimap />
        <Playback />
      </div>
      <Inspector />
    </div>
  );
}

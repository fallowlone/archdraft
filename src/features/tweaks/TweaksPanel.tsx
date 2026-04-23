import type { AccentName, GridStyle, TrafficStyle } from '$stores/tweaks';
import { useTweaksStore } from '$stores/tweaks';

export function TweaksPanel() {
  const s = useTweaksStore();
  return (
    <div className={`tweaks ${s.open ? '' : 'hidden'}`}>
      <div className="th">
        <div className="t">Tweaks</div>
        <button className="btn sm ghost" style={{ padding: '3px 7px' }} onClick={s.toggleOpen}>
          ✕
        </button>
      </div>
      <div className="body">
        <Row label="Accent palette">
          <Seg<AccentName>
            options={['blue', 'cyan', 'purple', 'pink']}
            value={s.accent}
            onChange={(v) => s.set('accent', v)}
          />
        </Row>
        <Row label={`Iso angle: ${s.isoAngle}°`}>
          <input
            type="range"
            min={15}
            max={45}
            value={s.isoAngle}
            onChange={(e) => s.set('isoAngle', +e.target.value)}
          />
        </Row>
        <Row label="Traffic density">
          <input
            type="range"
            min={20}
            max={300}
            value={s.density}
            onChange={(e) => s.set('density', +e.target.value)}
          />
          <div style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 3 }}>{s.density}% spawn rate</div>
        </Row>
        <Row label="Traffic style">
          <Seg<TrafficStyle>
            options={['dots', 'comets', 'waves']}
            value={s.trafficStyle}
            onChange={(v) => s.set('trafficStyle', v)}
          />
        </Row>
        <Row label="Grid">
          <Seg<GridStyle>
            options={['iso', 'square', 'none']}
            value={s.grid}
            onChange={(v) => s.set('grid', v)}
          />
        </Row>
        <Row label="Scanlines">
          <Seg<boolean>
            options={[true, false]}
            labels={['on', 'off']}
            value={s.scanlines}
            onChange={(v) => s.set('scanlines', v)}
          />
        </Row>
        <Row label="Shake overloaded nodes">
          <Seg<boolean>
            options={[true, false]}
            labels={['on', 'off']}
            value={s.shake}
            onChange={(v) => s.set('shake', v)}
          />
        </Row>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="row">
      <div className="lb">{label}</div>
      {children}
    </div>
  );
}

function Seg<T>({
  options,
  labels,
  value,
  onChange,
}: {
  options: T[];
  labels?: string[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="seg">
      {options.map((o, i) => (
        <button key={String(o)} className={value === o ? 'active' : ''} onClick={() => onChange(o)}>
          {labels?.[i] ?? String(o)}
        </button>
      ))}
    </div>
  );
}

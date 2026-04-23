import { memo } from 'react';

interface Props {
  variant: string;
  status: 'ok' | 'warn' | 'err';
}

const PALETTES: Record<string, string[]> = {
  p1: ['#3b82f6', '#06b6d4', '#8b5cf6'],
  p2: ['#f59e0b', '#3b82f6', '#06b6d4'],
  p3: ['#ef4444', '#f97316', '#f59e0b'],
  p4: ['#8b5cf6', '#06b6d4', '#3b82f6'],
  p5: ['#06b6d4', '#10b981', '#8b5cf6'],
  p6: ['#10b981', '#f59e0b', '#06b6d4'],
};

const POSITIONS: [number, number][] = [
  [-60, -30],
  [30, -40],
  [-10, 10],
  [50, 30],
  [-50, 40],
];

export const ProjectThumbnail = memo(function ProjectThumbnail({ variant, status }: Props) {
  const palette = PALETTES[variant] ?? ['#3b82f6', '#06b6d4', '#8b5cf6'];
  const hot = status === 'err';
  const rgId = `rg_${variant}`;

  return (
    <svg viewBox="0 0 300 170" width="100%" height="100%">
      <defs>
        <radialGradient id={rgId} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={palette[0]} stopOpacity="0.2" />
          <stop offset="1" stopColor={palette[0]} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={150} cy={90} rx={120} ry={60} fill={`url(#${rgId})`} />
      {Array.from({ length: 8 }).map((_, i) => (
        <g key={i} opacity="0.2">
          <line
            x1={30 + i * 35}
            y1={60}
            x2={30 + i * 35 - 40}
            y2={140}
            stroke={palette[0]}
            strokeWidth="0.3"
          />
          <line
            x1={30 + i * 35}
            y1={60}
            x2={30 + i * 35 + 40}
            y2={140}
            stroke={palette[0]}
            strokeWidth="0.3"
          />
        </g>
      ))}
      {POSITIONS.slice(0, -1).map((p, i) => {
        const next = POSITIONS[i + 1]!;
        return (
          <line
            key={i}
            x1={150 + p[0]}
            y1={90 + p[1]}
            x2={150 + next[0]}
            y2={90 + next[1]}
            stroke={palette[i % 3]}
            strokeWidth="0.8"
            opacity="0.7"
            style={{ filter: `drop-shadow(0 0 2px ${palette[i % 3]})` }}
          />
        );
      })}
      {POSITIONS.map((p, i) => {
        const c = palette[i % 3]!;
        const isHot = hot && i === 2;
        return (
          <g key={i} transform={`translate(${150 + p[0]}, ${90 + p[1]})`}>
            <ellipse cx={0} cy={8} rx={12} ry={3} fill="rgba(0,0,0,0.5)" />
            <path d="M-10,-4 L0,-10 L10,-4 L0,2 Z" fill={isHot ? '#ff3a5e' : c} opacity={0.95} />
            <path d="M-10,-4 L-10,4 L0,10 L0,2 Z" fill={isHot ? '#ff3a5e' : c} opacity={0.4} />
            <path d="M10,-4 L10,4 L0,10 L0,2 Z" fill={isHot ? '#ff3a5e' : c} opacity={0.6} />
            {isHot && (
              <circle cx={0} cy={-4} r={14} fill="#ff3a5e" opacity="0.25">
                <animate attributeName="opacity" values="0.25;0.6;0.25" dur="1.2s" repeatCount="indefinite" />
              </circle>
            )}
          </g>
        );
      })}
      <circle r="1.5" fill={palette[0]}>
        <animateMotion
          dur="3s"
          repeatCount="indefinite"
          path={`M ${150 + POSITIONS[0]![0]} ${90 + POSITIONS[0]![1]} L ${150 + POSITIONS[1]![0]} ${90 + POSITIONS[1]![1]} L ${150 + POSITIONS[2]![0]} ${90 + POSITIONS[2]![1]} L ${150 + POSITIONS[3]![0]} ${90 + POSITIONS[3]![1]}`}
        />
      </circle>
    </svg>
  );
});

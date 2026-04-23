import type { NodeKind } from '$domain/types';

/**
 * Port of sysdes/project/components.js — keeps the exact 2.5D iso glyphs.
 * Only the NodeKind → iconKey mapping is adjusted to match this project's domain.
 */

interface CatalogEntry {
  short: string;
  color: string;
  kind: string;
}

export const ICON_CATALOG: Record<NodeKind, CatalogEntry> = {
  client: { short: 'CLI', color: '#06b6d4', kind: 'monitor' },
  cdn: { short: 'CDN', color: '#0ea5e9', kind: 'globe' },
  lb: { short: 'LB', color: '#8b5cf6', kind: 'balance' },
  gateway: { short: 'GW', color: '#a855f7', kind: 'gateway' },
  auth: { short: 'JWT', color: '#ec4899', kind: 'shield' },
  server: { short: 'SVR', color: '#3b82f6', kind: 'service' },
  microservice: { short: 'µSVC', color: '#2563eb', kind: 'service' },
  monitor: { short: 'MON', color: '#10b981', kind: 'chart' },
  cache: { short: 'CCH', color: '#f59e0b', kind: 'lightning' },
  redis: { short: 'RDS', color: '#dc2626', kind: 'redis' },
  db_sql: { short: 'SQL', color: '#0284c7', kind: 'cylinder' },
  db_nosql: { short: 'NO·SQL', color: '#0891b2', kind: 'stack' },
  queue: { short: 'MQ', color: '#f97316', kind: 'queue' },
  s3: { short: 'OBJ', color: '#0d9488', kind: 'stack' },
  nextjs: { short: 'NXT', color: '#0f172a', kind: 'nextjs' },
  react: { short: 'RCT', color: '#06b6d4', kind: 'react' },
  vue: { short: 'VUE', color: '#10b981', kind: 'vue' },
  angular: { short: 'NG', color: '#dc2626', kind: 'angular' },
  nodejs: { short: 'NODE', color: '#16a34a', kind: 'node' },
  go: { short: 'GO', color: '#06b6d4', kind: 'go' },
  python: { short: 'PY', color: '#3b82f6', kind: 'python' },
};

function shade(hex: string, pct: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 0xff;
  let g = (n >> 8) & 0xff;
  let b = n & 0xff;
  const f = 1 + pct / 100;
  r = Math.max(0, Math.min(255, Math.round(r * f)));
  g = Math.max(0, Math.min(255, Math.round(g * f)));
  b = Math.max(0, Math.min(255, Math.round(b * f)));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

function flatGlyph(kind: string, c: string): string {
  switch (kind) {
    case 'cylinder':
      return `
        <ellipse cx="20" cy="10" rx="12" ry="3.5" fill="${c}"/>
        <path d="M8,10 L8,28 A12,3.5 0 0 0 32,28 L32,10" fill="${c}" opacity="0.25" stroke="${c}" stroke-width="1.2"/>
        <ellipse cx="20" cy="10" rx="12" ry="3.5" fill="none" stroke="${c}" stroke-width="1.2"/>
        <ellipse cx="20" cy="19" rx="12" ry="3.5" fill="none" stroke="${c}" stroke-width="0.8" opacity="0.55"/>
      `;
    case 'stack':
      return `
        <path d="M6,20 L20,26 L34,20 L20,14 Z" fill="${c}" opacity="0.35" stroke="${c}" stroke-width="1"/>
        <path d="M6,14 L20,20 L34,14 L20,8 Z" fill="${c}" opacity="0.85" stroke="${c}" stroke-width="1"/>
        <circle cx="26" cy="14" r="1.5" fill="white"/>
      `;
    case 'queue':
      return `
        <rect x="5" y="15" width="30" height="10" rx="5" fill="none" stroke="${c}" stroke-width="1.3"/>
        <rect x="8" y="17" width="4" height="6" rx="1" fill="${c}"/>
        <rect x="14" y="17" width="4" height="6" rx="1" fill="${c}" opacity="0.75"/>
        <rect x="20" y="17" width="4" height="6" rx="1" fill="${c}" opacity="0.5"/>
        <rect x="26" y="17" width="4" height="6" rx="1" fill="${c}" opacity="0.25"/>
        <path d="M33,20 L37,20 M35,18 L37,20 L35,22" stroke="${c}" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      `;
    case 'lightning':
      return `<path d="M22,5 L10,22 L18,22 L14,35 L30,16 L22,16 Z" fill="${c}" stroke="${c}" stroke-width="1" stroke-linejoin="round"/>`;
    case 'redis':
      return `
        <path d="M20,4 L34,9 L34,15 L20,21 L6,15 L6,9 Z" fill="${c}" opacity="0.9"/>
        <path d="M6,9 L20,15 L34,9" stroke="white" stroke-width="1" fill="none"/>
        <path d="M6,15 L20,21 L34,15 L34,21 L20,27 L6,21 Z" fill="${c}" opacity="0.65"/>
        <path d="M6,21 L20,27 L34,21 L34,27 L20,33 L6,27 Z" fill="${c}" opacity="0.45"/>
      `;
    case 'balance':
      return `
        <circle cx="20" cy="20" r="14" fill="none" stroke="${c}" stroke-width="1.3"/>
        <path d="M20,6 L20,34 M6,20 L34,20" stroke="${c}" stroke-width="1" opacity="0.5"/>
        <circle cx="20" cy="20" r="5" fill="${c}"/>
        <path d="M20,9 L23,6 M20,31 L17,34 M9,20 L6,23 M31,20 L34,17" stroke="${c}" stroke-width="1.2" stroke-linecap="round"/>
      `;
    case 'gateway':
      return `
        <path d="M20,6 L34,13 L34,27 L20,34 L6,27 L6,13 Z" fill="none" stroke="${c}" stroke-width="1.3"/>
        <path d="M13,20 L27,20 M18,15 L13,20 L18,25 M22,15 L27,20 L22,25" stroke="${c}" stroke-width="1.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      `;
    case 'shield':
      return `
        <path d="M20,5 L32,10 L32,20 C32,27 26,33 20,35 C14,33 8,27 8,20 L8,10 Z" fill="${c}" opacity="0.2" stroke="${c}" stroke-width="1.3"/>
        <path d="M14,20 L18,24 L26,16" stroke="${c}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      `;
    case 'monitor':
      return `
        <rect x="4" y="8" width="32" height="20" rx="2" fill="none" stroke="${c}" stroke-width="1.3"/>
        <path d="M7,22 L13,16 L17,19 L23,12 L28,16 L33,12" stroke="${c}" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M16,32 L24,32 M20,28 L20,32" stroke="${c}" stroke-width="1.3" stroke-linecap="round"/>
      `;
    case 'globe':
      return `
        <circle cx="20" cy="20" r="14" fill="none" stroke="${c}" stroke-width="1.3"/>
        <ellipse cx="20" cy="20" rx="6" ry="14" fill="none" stroke="${c}" stroke-width="1"/>
        <path d="M6,20 L34,20 M8,13 L32,13 M8,27 L32,27" stroke="${c}" stroke-width="1" opacity="0.6"/>
      `;
    case 'chart':
      return `
        <rect x="5" y="5" width="30" height="30" rx="3" fill="none" stroke="${c}" stroke-width="1.3"/>
        <rect x="10" y="22" width="4" height="9" fill="${c}" opacity="0.8"/>
        <rect x="17" y="16" width="4" height="15" fill="${c}" opacity="0.65"/>
        <rect x="24" y="11" width="4" height="20" fill="${c}"/>
      `;
    case 'service':
      return `
        <rect x="7" y="10" width="26" height="6" rx="1.2" fill="${c}" opacity="0.85"/>
        <rect x="7" y="18" width="26" height="6" rx="1.2" fill="${c}" opacity="0.55"/>
        <rect x="7" y="26" width="26" height="6" rx="1.2" fill="${c}" opacity="0.3"/>
        <circle cx="11" cy="13" r="1" fill="white"/>
        <circle cx="11" cy="21" r="1" fill="white"/>
        <circle cx="11" cy="29" r="1" fill="white"/>
      `;
    case 'nextjs':
      return `
        <circle cx="20" cy="20" r="15" fill="${c}"/>
        <path d="M12,12 L12,28 M12,12 L27,28" stroke="white" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <rect x="25" y="12" width="2" height="12" fill="white"/>
      `;
    case 'react':
      return `
        <circle cx="20" cy="20" r="2.5" fill="${c}"/>
        <ellipse cx="20" cy="20" rx="13" ry="5" fill="none" stroke="${c}" stroke-width="1.3"/>
        <ellipse cx="20" cy="20" rx="13" ry="5" fill="none" stroke="${c}" stroke-width="1.3" transform="rotate(60 20 20)"/>
        <ellipse cx="20" cy="20" rx="13" ry="5" fill="none" stroke="${c}" stroke-width="1.3" transform="rotate(120 20 20)"/>
      `;
    case 'vue':
      return `
        <path d="M5,8 L14,8 L20,17 L26,8 L35,8 L20,32 Z" fill="${c}" opacity="0.85"/>
        <path d="M14,8 L20,17 L26,8 L22,8 L20,11 L18,8 Z" fill="${c}"/>
      `;
    case 'angular':
      return `
        <path d="M20,4 L34,10 L32,28 L20,35 L8,28 L6,10 Z" fill="${c}"/>
        <path d="M20,10 L13,27 L16,27 L17.5,23 L22.5,23 L24,27 L27,27 Z M18.5,20 L20,15 L21.5,20 Z" fill="white"/>
      `;
    case 'node':
      return `
        <path d="M20,4 L34,12 L34,28 L20,36 L6,28 L6,12 Z" fill="${c}" opacity="0.9"/>
        <text x="20" y="25" text-anchor="middle" font-family="JetBrains Mono" font-size="11" font-weight="700" fill="white">N</text>
      `;
    case 'go':
      return `
        <ellipse cx="20" cy="20" rx="15" ry="12" fill="${c}"/>
        <circle cx="14" cy="17" r="3" fill="white"/>
        <circle cx="14" cy="17" r="1.2" fill="${c}"/>
        <circle cx="24" cy="17" r="3" fill="white"/>
        <circle cx="24" cy="17" r="1.2" fill="${c}"/>
        <path d="M4,22 L11,22 M5,25 L10,25 M6,28 L9,28" stroke="${c}" stroke-width="1.3" stroke-linecap="round"/>
      `;
    case 'python':
      return `
        <path d="M13,5 Q13,3 16,3 L24,3 Q27,3 27,6 L27,13 L13,13 Q10,13 10,16 L10,22 L6,22 Q4,22 4,19 L4,11 Q4,8 7,8 L13,8 Z" fill="${c}"/>
        <path d="M27,35 Q27,37 24,37 L16,37 Q13,37 13,34 L13,27 L27,27 Q30,27 30,24 L30,18 L34,18 Q36,18 36,21 L36,29 Q36,32 33,32 L27,32 Z" fill="#f59e0b"/>
        <circle cx="16" cy="8" r="1" fill="white"/>
        <circle cx="24" cy="32" r="1" fill="white"/>
      `;
    default:
      return `<circle cx="20" cy="20" r="12" fill="${c}" opacity="0.3" stroke="${c}" stroke-width="1.3"/>`;
  }
}

export function renderPaletteIcon(kind: NodeKind): string {
  const t = ICON_CATALOG[kind];
  return `<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">${flatGlyph(t.kind, t.color)}</svg>`;
}

function glyph2D5(kind: string, c: string, stroke: string): string {
  const light = shade(c, 20);
  const dark = shade(c, -25);
  const plinthTop = `
    <ellipse cx="50" cy="64" rx="30" ry="7" fill="rgba(15,23,42,0.18)"/>
    <path d="M22,42 L50,28 L78,42 L50,56 Z" fill="${c}" opacity="0.92" stroke="${stroke}" stroke-width="1.1"/>
    <path d="M22,42 L22,52 L50,66 L50,56 Z" fill="${dark}" opacity="0.55" stroke="${stroke}" stroke-width="0.9"/>
    <path d="M78,42 L78,52 L50,66 L50,56 Z" fill="${dark}" opacity="0.75" stroke="${stroke}" stroke-width="0.9"/>
  `;

  let top: string;
  switch (kind) {
    case 'cylinder':
      top = `
        <ellipse cx="50" cy="50" rx="18" ry="5" fill="${dark}" opacity="0.9"/>
        <path d="M32,22 L32,50 A18,5 0 0 0 68,50 L68,22" fill="${c}" opacity="0.85" stroke="${stroke}" stroke-width="1"/>
        <ellipse cx="50" cy="22" rx="18" ry="5" fill="${light}" stroke="${stroke}" stroke-width="1"/>
        <ellipse cx="50" cy="36" rx="18" ry="5" fill="none" stroke="${stroke}" stroke-width="0.7" opacity="0.4"/>
      `;
      break;
    case 'stack':
      top = `
        <path d="M20,46 L50,58 L80,46 L50,34 Z" fill="${c}" opacity="0.5" stroke="${stroke}" stroke-width="1"/>
        <path d="M20,38 L50,50 L80,38 L50,26 Z" fill="${c}" opacity="0.75" stroke="${stroke}" stroke-width="1"/>
        <path d="M20,30 L50,42 L80,30 L50,18 Z" fill="${light}" stroke="${stroke}" stroke-width="1"/>
        <circle cx="68" cy="32" r="1.6" fill="white"/>
      `;
      break;
    case 'queue':
      top = `
        <path d="M18,40 L50,54 L82,40 L82,28 L50,42 L18,28 Z" fill="${c}" opacity="0.5" stroke="${stroke}" stroke-width="0.9"/>
        <path d="M18,28 L50,42 L82,28 L50,14 Z" fill="${light}" stroke="${stroke}" stroke-width="1"/>
        <circle cx="34" cy="28" r="2" fill="${dark}"/>
        <circle cx="50" cy="36" r="2" fill="${dark}"/>
        <circle cx="66" cy="28" r="2" fill="${dark}"/>
      `;
      break;
    case 'lightning':
      top = `<path d="M52,10 L32,36 L46,36 L40,54 L68,24 L54,24 Z" fill="${light}" stroke="${stroke}" stroke-width="1.2" stroke-linejoin="round"/>`;
      break;
    case 'redis':
      top = `
        <path d="M22,32 L50,42 L78,32 L78,24 L50,34 L22,24 Z" fill="${c}" opacity="0.55" stroke="${stroke}" stroke-width="0.9"/>
        <path d="M22,24 L50,34 L78,24 L78,16 L50,26 L22,16 Z" fill="${c}" opacity="0.75" stroke="${stroke}" stroke-width="0.9"/>
        <path d="M22,16 L50,26 L78,16 L50,6 Z" fill="${light}" stroke="${stroke}" stroke-width="1"/>
        <path d="M22,16 L50,26 L78,16" stroke="white" stroke-width="0.7" fill="none" opacity="0.8"/>
      `;
      break;
    case 'balance':
      top = `
        <path d="M22,30 L50,16 L78,30 L50,44 Z" fill="${light}" stroke="${stroke}" stroke-width="1.2"/>
        <path d="M22,30 L22,44 L50,58 L50,44 Z" fill="${dark}" opacity="0.6" stroke="${stroke}" stroke-width="1"/>
        <path d="M78,30 L78,44 L50,58 L50,44 Z" fill="${dark}" opacity="0.85" stroke="${stroke}" stroke-width="1"/>
        <circle cx="50" cy="30" r="5" fill="white" stroke="${stroke}" stroke-width="1.2"/>
        <circle cx="50" cy="30" r="2.5" fill="${c}"/>
        <path d="M50,22 L50,18 M58,30 L62,30 M50,38 L50,42 M42,30 L38,30" stroke="${stroke}" stroke-width="1.1" stroke-linecap="round"/>
      `;
      break;
    case 'gateway':
      top = `
        <path d="M22,30 L50,16 L78,30 L50,44 Z" fill="${light}" stroke="${stroke}" stroke-width="1.2"/>
        <path d="M22,30 L22,44 L50,58 L50,44 Z" fill="${dark}" opacity="0.6" stroke="${stroke}" stroke-width="1"/>
        <path d="M78,30 L78,44 L50,58 L50,44 Z" fill="${dark}" opacity="0.85" stroke="${stroke}" stroke-width="1"/>
        <path d="M36,30 L64,30 M44,26 L36,30 L44,34 M56,26 L64,30 L56,34" stroke="${stroke}" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      `;
      break;
    case 'shield':
      top = `
        <path d="M50,8 L72,18 L72,34 C72,44 62,52 50,56 C38,52 28,44 28,34 L28,18 Z" fill="${c}" opacity="0.85" stroke="${stroke}" stroke-width="1.2"/>
        <path d="M50,8 L72,18 L50,28 L28,18 Z" fill="${light}" stroke="${stroke}" stroke-width="0.9"/>
        <path d="M40,32 L46,38 L60,24" stroke="white" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      `;
      break;
    case 'monitor':
      top = `
        <rect x="20" y="10" width="60" height="36" rx="3" fill="${light}" stroke="${stroke}" stroke-width="1.2"/>
        <rect x="23" y="13" width="54" height="26" fill="white"/>
        <path d="M27,34 L37,22 L44,28 L54,14 L63,22 L73,16" stroke="${c}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="37" cy="22" r="1.8" fill="${c}"/>
        <circle cx="54" cy="14" r="1.8" fill="${c}"/>
        <rect x="42" y="48" width="16" height="3" rx="1" fill="${dark}"/>
      `;
      break;
    case 'globe':
      top = `
        <circle cx="50" cy="28" r="22" fill="${light}" stroke="${stroke}" stroke-width="1.2"/>
        <ellipse cx="50" cy="28" rx="22" ry="9" fill="none" stroke="${stroke}" stroke-width="0.9" opacity="0.7"/>
        <ellipse cx="50" cy="28" rx="9" ry="22" fill="none" stroke="${stroke}" stroke-width="0.9" opacity="0.7"/>
        <ellipse cx="50" cy="28" rx="16" ry="22" fill="none" stroke="${stroke}" stroke-width="0.7" opacity="0.5"/>
        <path d="M30,22 Q40,18 50,22 T70,22" stroke="${c}" stroke-width="0.9" fill="none" opacity="0.6"/>
      `;
      break;
    case 'chart':
      top = `
        <rect x="22" y="10" width="56" height="40" rx="3" fill="${light}" stroke="${stroke}" stroke-width="1.2"/>
        <rect x="26" y="14" width="48" height="32" fill="white"/>
        <rect x="30" y="34" width="7" height="10" fill="${c}" opacity="0.75"/>
        <rect x="40" y="26" width="7" height="18" fill="${c}" opacity="0.85"/>
        <rect x="50" y="20" width="7" height="24" fill="${c}"/>
        <rect x="60" y="30" width="7" height="14" fill="${c}" opacity="0.6"/>
      `;
      break;
    case 'service':
      top = `
        <rect x="22" y="12" width="56" height="10" rx="1.5" fill="${light}" stroke="${stroke}" stroke-width="1"/>
        <rect x="22" y="24" width="56" height="10" rx="1.5" fill="${c}" opacity="0.7" stroke="${stroke}" stroke-width="1"/>
        <rect x="22" y="36" width="56" height="10" rx="1.5" fill="${c}" opacity="0.4" stroke="${stroke}" stroke-width="1"/>
        <circle cx="28" cy="17" r="1.3" fill="${c}"/>
        <circle cx="28" cy="29" r="1.3" fill="white"/>
        <circle cx="28" cy="41" r="1.3" fill="white" opacity="0.8"/>
        <rect x="34" y="16" width="12" height="2" fill="${stroke}" opacity="0.4"/>
        <rect x="34" y="28" width="18" height="2" fill="white"/>
        <rect x="34" y="40" width="14" height="2" fill="white" opacity="0.7"/>
      `;
      break;
    case 'nextjs':
      top = `
        <circle cx="50" cy="28" r="22" fill="${c}" stroke="${stroke}" stroke-width="1.2"/>
        <path d="M38,18 L38,40 M38,18 L59,40" stroke="white" stroke-width="2.6" fill="none" stroke-linecap="round"/>
        <rect x="56" y="18" width="3" height="17" fill="white"/>
      `;
      break;
    case 'react':
      top = `
        <circle cx="50" cy="28" r="4" fill="${c}"/>
        <ellipse cx="50" cy="28" rx="20" ry="7.5" fill="none" stroke="${c}" stroke-width="2"/>
        <ellipse cx="50" cy="28" rx="20" ry="7.5" fill="none" stroke="${c}" stroke-width="2" transform="rotate(60 50 28)"/>
        <ellipse cx="50" cy="28" rx="20" ry="7.5" fill="none" stroke="${c}" stroke-width="2" transform="rotate(120 50 28)"/>
      `;
      break;
    case 'vue':
      top = `
        <path d="M22,8 L36,8 L50,30 L64,8 L78,8 L50,52 Z" fill="${c}" opacity="0.9" stroke="${stroke}" stroke-width="1"/>
        <path d="M36,8 L50,30 L64,8 L58,8 L50,20 L42,8 Z" fill="${dark}"/>
      `;
      break;
    case 'angular':
      top = `
        <path d="M50,6 L76,14 L72,44 L50,54 L28,44 L24,14 Z" fill="${c}" stroke="${stroke}" stroke-width="1.2"/>
        <path d="M50,14 L37,42 L42,42 L44.5,36 L55.5,36 L58,42 L63,42 Z M46,32 L50,22 L54,32 Z" fill="white"/>
      `;
      break;
    case 'node':
      top = `
        <path d="M50,6 L74,18 L74,38 L50,50 L26,38 L26,18 Z" fill="${c}" opacity="0.95" stroke="${stroke}" stroke-width="1.2"/>
        <path d="M50,6 L74,18 L50,30 L26,18 Z" fill="${light}" stroke="${stroke}" stroke-width="0.9"/>
        <text x="50" y="42" text-anchor="middle" font-family="JetBrains Mono" font-size="14" font-weight="800" fill="white">N</text>
      `;
      break;
    case 'go':
      top = `
        <ellipse cx="50" cy="28" rx="24" ry="18" fill="${c}" stroke="${stroke}" stroke-width="1.2"/>
        <circle cx="40" cy="22" r="4.5" fill="white"/>
        <circle cx="40" cy="22" r="1.8" fill="${dark}"/>
        <circle cx="58" cy="22" r="4.5" fill="white"/>
        <circle cx="58" cy="22" r="1.8" fill="${dark}"/>
        <path d="M14,28 L26,28 M15,33 L24,33 M17,38 L22,38" stroke="${c}" stroke-width="2" stroke-linecap="round"/>
      `;
      break;
    case 'python':
      top = `
        <path d="M34,6 Q34,2 40,2 L58,2 Q64,2 64,8 L64,22 L34,22 Q28,22 28,28 L28,40 L20,40 Q14,40 14,34 L14,18 Q14,12 20,12 L34,12 Z" fill="${c}" stroke="${stroke}" stroke-width="1"/>
        <path d="M66,50 Q66,54 60,54 L42,54 Q36,54 36,48 L36,34 L66,34 Q72,34 72,28 L72,16 L80,16 Q86,16 86,22 L86,38 Q86,44 80,44 L66,44 Z" fill="#f59e0b" stroke="${stroke}" stroke-width="1"/>
        <circle cx="40" cy="12" r="1.8" fill="white"/>
        <circle cx="60" cy="44" r="1.8" fill="white"/>
      `;
      break;
    default:
      top = `<circle cx="50" cy="30" r="18" fill="${c}" stroke="${stroke}" stroke-width="1.2"/>`;
  }

  return plinthTop + top;
}

export interface Node2D5Opts {
  selected?: boolean;
  overloaded?: boolean;
  load?: number;
}

export function renderNode2D5(nodeKind: NodeKind, opts: Node2D5Opts = {}): string {
  const t = ICON_CATALOG[nodeKind];
  const c = t.color;
  const stroke = opts.selected ? '#3b82f6' : shade(c, -15);
  const load = opts.load ?? 0;
  const sheen =
    load > 0.15
      ? `<ellipse cx="50" cy="12" rx="20" ry="5" fill="${c}" opacity="${Math.min(load, 1) * 0.5}"/>`
      : '';
  const labelColor = opts.overloaded ? '#ef4444' : shade(c, -25);
  const badge = `<text x="50" y="76" text-anchor="middle" font-family="JetBrains Mono" font-size="7" fill="${labelColor}" font-weight="700" letter-spacing="1" opacity="0.9">${t.short}</text>`;
  return `<svg viewBox="0 0 100 90" xmlns="http://www.w3.org/2000/svg" style="overflow:visible">${sheen}${glyph2D5(t.kind, c, stroke)}${badge}</svg>`;
}

export function shortLabel(kind: NodeKind): string {
  return ICON_CATALOG[kind].short;
}

export function kindColor(kind: NodeKind): string {
  return ICON_CATALOG[kind].color;
}

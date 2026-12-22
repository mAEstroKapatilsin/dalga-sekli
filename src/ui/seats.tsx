/* Per-player identity for FFA: colour AND shape AND a short label, so needles never rely on colour alone. */
import type { Player } from '../game';

export const SEAT_COLORS = [
  '#1fc2ff', // lane cyan
  '#ffd23f', // lamp yellow
  '#ff7ab5', // pink
  '#8cf06a', // lime
  '#ff9a52', // orange
  '#c3a6ff', // lilac
  '#f4f1e6', // cream
  '#3df2d0', // aqua
  '#ff6b6b', // coral
  '#8fbcff', // sky
  '#e8c36a', // brass
  '#ffb3de', // rose
] as const;

export type SeatShape = 'circle' | 'square' | 'diamond' | 'triangle' | 'hexagon' | 'shield';
const SHAPES: SeatShape[] = ['circle', 'square', 'diamond', 'triangle', 'hexagon', 'shield'];

export interface SeatStyle {
  color: string;
  shape: SeatShape;
  /** Second lap of seats uses a hollow badge so 12 players stay distinct. */
  hollow: boolean;
}

export function seatStyle(seat: number): SeatStyle {
  return {
    color: SEAT_COLORS[seat % SEAT_COLORS.length] as string,
    shape: SHAPES[seat % SHAPES.length] as SeatShape,
    hollow: Math.floor(seat / SHAPES.length) % 2 === 1,
  };
}

/** Unique 1–2 character labels per player: first letter, then two letters, then letter + seat number. */
export function shortLabels(players: Player[]): Record<string, string> {
  const out: Record<string, string> = {};
  const clean = (n: string) => n.trim().toUpperCase();
  const firstCount = new Map<string, number>();
  for (const p of players) {
    const k = [...clean(p.name)][0] ?? '?';
    firstCount.set(k, (firstCount.get(k) ?? 0) + 1);
  }
  const used = new Set<string>();
  for (const p of players) {
    const chars = [...clean(p.name).replace(/\s+/g, '')];
    const one = chars[0] ?? '?';
    let label = one;
    if ((firstCount.get(one) ?? 0) > 1) {
      label = one + (chars[1] ?? '');
      if (used.has(label) || label.length < 2) label = one + String(p.seat + 1);
    }
    if (used.has(label)) label = one + String(p.seat + 1);
    used.add(label);
    out[p.id] = label;
  }
  return out;
}

/** Path for a badge shape centred on (0,0) with radius r. */
export function shapePath(shape: SeatShape, r: number): string {
  const pt = (a: number, rr = r) => `${(Math.cos(a) * rr).toFixed(2)},${(Math.sin(a) * rr).toFixed(2)}`;
  switch (shape) {
    case 'circle':
      return `M${-r},0a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0z`;
    case 'square': {
      const s = r * 0.88;
      return `M${-s},${-s}H${s}V${s}H${-s}z`;
    }
    case 'diamond': {
      const s = r * 1.18;
      return `M0,${-s}L${s},0L0,${s}L${-s},0z`;
    }
    case 'triangle': {
      const s = r * 1.3;
      return `M${pt(-Math.PI / 2, s)}L${pt(Math.PI / 6, s)}L${pt((5 * Math.PI) / 6, s)}z`;
    }
    case 'hexagon': {
      const s = r * 1.05;
      return 'M' + [0, 1, 2, 3, 4, 5].map((i) => pt((Math.PI / 3) * i, s)).join('L') + 'z';
    }
    case 'shield': {
      const s = r * 0.95;
      return `M${-s},${-s}H${s}V${s * 0.2}Q${s},${s * 0.9} 0,${s * 1.2}Q${-s},${s * 0.9} ${-s},${s * 0.2}z`;
    }
  }
}

/** SVG badge group content (no outer <svg>); place with a transform. */
export function SeatBadgeShape({ seat, label, r = 13 }: { seat: number; label: string; r?: number }) {
  const st = seatStyle(seat);
  const fontSize = label.length > 1 ? r * 0.78 : r * 0.98;
  const ty = st.shape === 'triangle' ? r * 0.28 : 0;
  return (
    <g>
      <path
        d={shapePath(st.shape, r)}
        fill={st.hollow ? 'var(--ink)' : st.color}
        stroke={st.hollow ? st.color : 'var(--ink)'}
        strokeWidth={st.hollow ? 3 : 2}
        strokeLinejoin="round"
      />
      <text
        x={0}
        y={ty}
        dy="0.36em"
        textAnchor="middle"
        fontFamily="Figtree, system-ui, sans-serif"
        fontWeight={900}
        fontSize={fontSize}
        fill={st.hollow ? st.color : 'var(--ink)'}
      >
        {label}
      </text>
    </g>
  );
}

/** Standalone inline badge, for lists and legends. */
export function SeatBadge({ seat, label, size = 32 }: { seat: number; label: string; size?: number }) {
  return (
    <svg className="seat-badge" width={size} height={size} viewBox="-18 -18 36 36" aria-hidden="true" focusable="false">
      <SeatBadgeShape seat={seat} label={label} r={13} />
    </svg>
  );
}

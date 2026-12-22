import { useCallback, useEffect, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { DIAL_MAX, DIAL_MIN } from '../config';
import { SeatBadgeShape } from './seats';
import { useSettings } from './settings';

/* Playfield geometry (SVG user units). The arch of the playfield frame is concentric with the dial. */
const W = 360;
const H = 320;
const CX = 180;
const CY = 200;
const R_LANE = 148;
const R_INSERT = 116;
const R_BAND_IN = 38;
const R_BAND_OUT = 168;
const R_NEEDLE = 158;
const INSERT_STEP = 5;
const INSERTS = Array.from({ length: (DIAL_MAX - DIAL_MIN) / INSERT_STEP + 1 }, (_, i) => i * INSERT_STEP);

const clamp = (v: number) => Math.min(DIAL_MAX, Math.max(DIAL_MIN, v));
const angleOf = (v: number) => Math.PI * (1 - (v - DIAL_MIN) / (DIAL_MAX - DIAL_MIN));
function at(r: number, v: number): [number, number] {
  const a = angleOf(v);
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)];
}
const f = (n: number) => n.toFixed(2);

function sector(v1: number, v2: number, ri: number, ro: number): string {
  const [ox1, oy1] = at(ro, v1);
  const [ox2, oy2] = at(ro, v2);
  const [ix2, iy2] = at(ri, v2);
  const [ix1, iy1] = at(ri, v1);
  return `M${f(ox1)},${f(oy1)}A${ro},${ro} 0 0 1 ${f(ox2)},${f(oy2)}L${f(ix2)},${f(iy2)}A${ri},${ri} 0 0 0 ${f(ix1)},${f(iy1)}z`;
}

function insertPath(v: number): string {
  // A small arrow insert pointing outward along the radius.
  const a = angleOf(v);
  const ux = Math.cos(a);
  const uy = -Math.sin(a);
  const px = -uy;
  const py = ux;
  const tip: [number, number] = [CX + (R_INSERT + 10) * ux, CY + (R_INSERT + 10) * uy];
  const bl: [number, number] = [CX + (R_INSERT - 6) * ux + 6 * px, CY + (R_INSERT - 6) * uy + 6 * py];
  const br: [number, number] = [CX + (R_INSERT - 6) * ux - 6 * px, CY + (R_INSERT - 6) * uy - 6 * py];
  return `M${f(tip[0])},${f(tip[1])}L${f(bl[0])},${f(bl[1])}L${f(br[0])},${f(br[1])}z`;
}

export interface DialNeedle {
  id: string;
  value: number;
  seat: number;
  label: string;
  name: string;
}

interface DialProps {
  left: string;
  right: string;
  /** Main (team / own) needle. Null hides it. */
  value: number | null;
  /** When set, the dial is an interactive slider. */
  onChange?: (v: number) => void;
  /** Only pass when mayShowTarget allows AND the screen has uncovered it. */
  target?: number | null;
  /** How many scoring bands are lit: 0 none, 1 = the 2s, 2 = 2s+3s, 3 = all. */
  bandsLit?: number;
  /** FFA reveal: every player's needle, labelled. */
  needles?: DialNeedle[];
  /** Chase the inserts (attract mode / reveal flourish). */
  attract?: boolean;
  /** Accessible name for the slider or picture. */
  label: string;
  /** HTML overlay inside the playfield frame (the cover). */
  overlay?: ReactNode;
  /** Print 4/3/2 on the bands (peek). Off at reveal so needles and markers stay readable. */
  bandDigits?: boolean;
  className?: string;
}

const R_BADGE = 160;
const R_TIP = 132;
const BADGE_GAP = 6.2; // dial units between badge centres at R_BADGE (badge is ~26px wide)
const BADGE_LO = 6;
const BADGE_HI = 94;

/** Seat every badge on one outer radius; spread clustered guesses apart along the arc. */
function placeBadges(needles: DialNeedle[]): Map<string, number> {
  const sorted = [...needles].sort((a, b) => a.value - b.value);
  const pos = sorted.map((n) => Math.min(BADGE_HI, Math.max(BADGE_LO, n.value)));
  for (let it = 0; it < 300; it++) {
    let moved = false;
    for (let i = 1; i < pos.length; i++) {
      const d = (pos[i] as number) - (pos[i - 1] as number);
      if (d < BADGE_GAP - 0.01) {
        const push = (BADGE_GAP - d) / 2;
        pos[i - 1] = (pos[i - 1] as number) - push;
        pos[i] = (pos[i] as number) + push;
        moved = true;
      }
    }
    for (let i = 0; i < pos.length; i++) pos[i] = Math.min(BADGE_HI, Math.max(BADGE_LO, pos[i] as number));
    if (!moved) break;
  }
  const out = new Map<string, number>();
  sorted.forEach((n, i) => out.set(n.id, pos[i] as number));
  return out;
}

export function Dial({
  left,
  right,
  value,
  onChange,
  target = null,
  bandsLit = 0,
  needles,
  attract = false,
  label,
  overlay,
  bandDigits = true,
  className,
}: DialProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const { fx } = useSettings();
  const interactive = !!onChange;
  const hot = value === null ? -1 : Math.round(value / INSERT_STEP);
  const lastHot = useRef(hot);
  const latest = useRef(value);
  latest.current = value;

  useEffect(() => {
    if (interactive && hot !== lastHot.current && hot >= 0) fx.tick();
    lastHot.current = hot;
  }, [hot, interactive, fx]);

  const valueFromEvent = useCallback((clientX: number, clientY: number): number | null => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const pt = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
    const dx = pt.x - CX;
    const dy = CY - pt.y;
    let a = Math.atan2(dy, dx);
    if (dy < 0) a = dx < 0 ? Math.PI : 0;
    return clamp(Math.round((1 - a / Math.PI) * (DIAL_MAX - DIAL_MIN) + DIAL_MIN));
  }, []);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onChange || e.button > 0) return;
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const v = valueFromEvent(e.clientX, e.clientY);
    if (v !== null) onChange(v);
    svgRef.current?.focus({ preventScroll: true });
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!onChange || !dragging.current) return;
    const v = valueFromEvent(e.clientX, e.clientY);
    if (v !== null) onChange(v);
  };
  const endDrag = () => {
    dragging.current = false;
  };

  const onKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    const cur = latest.current;
    if (!onChange || cur === null) return;
    let next: number | null = null;
    switch (e.key) {
      case 'ArrowLeft':
      case 'ArrowDown':
        next = cur - (e.shiftKey ? 10 : 1);
        break;
      case 'ArrowRight':
      case 'ArrowUp':
        next = cur + (e.shiftKey ? 10 : 1);
        break;
      case 'PageDown':
        next = cur - 10;
        break;
      case 'PageUp':
        next = cur + 10;
        break;
      case 'Home':
        next = DIAL_MIN;
        break;
      case 'End':
        next = DIAL_MAX;
        break;
    }
    if (next !== null) {
      e.preventDefault();
      latest.current = clamp(next);
      onChange(latest.current);
    }
  };

  const valueText =
    value === null
      ? undefined
      : `${value} of 100, ${value < 50 ? `towards ${left}` : value > 50 ? `towards ${right}` : 'right in the middle'}`;

  const showTarget = target !== null && target !== undefined;
  const bands = showTarget
    ? ([
        { pts: 2, lo: target - 12.5, hi: target + 12.5, step: 1 },
        { pts: 3, lo: target - 7.5, hi: target + 7.5, step: 2 },
        { pts: 4, lo: target - 2.5, hi: target + 2.5, step: 3 },
      ] as const)
    : [];
  const badgeAt = needles ? placeBadges(needles) : null;

  return (
    <div
      className={`playfield${interactive ? ' is-live' : ''}${attract ? ' is-attract' : ''}${className ? ` ${className}` : ''}`}
      onPointerDown={interactive ? onPointerDown : undefined}
      onPointerMove={interactive ? onPointerMove : undefined}
      onPointerUp={interactive ? endDrag : undefined}
      onPointerCancel={interactive ? endDrag : undefined}
    >
      <svg
        ref={svgRef}
        className="playfield-svg"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        {...(interactive
          ? {
              role: 'slider',
              tabIndex: 0,
              'aria-label': label,
              'aria-valuemin': DIAL_MIN,
              'aria-valuemax': DIAL_MAX,
              'aria-valuenow': value ?? undefined,
              'aria-valuetext': valueText,
              'aria-orientation': 'horizontal' as const,
              onKeyDown,
            }
          : { role: 'img', 'aria-label': label })}
      >
        {/* lane */}
        <path
          className="lane"
          d={`M${CX - R_LANE},${CY}A${R_LANE},${R_LANE} 0 0 1 ${CX + R_LANE},${CY}`}
          fill="none"
          strokeWidth={24}
          strokeLinecap="round"
        />
        <path
          className="lane-guide"
          d={`M${CX - R_LANE},${CY}A${R_LANE},${R_LANE} 0 0 1 ${CX + R_LANE},${CY}`}
          fill="none"
          strokeWidth={2}
          strokeDasharray="2 10"
          strokeLinecap="round"
        />

        {/* scoring bands: only ever rendered when the target may be shown */}
        {showTarget && (
          <g className="bands">
            {bands.map((b) => {
              const lo = Math.max(DIAL_MIN, b.lo);
              const hi = Math.min(DIAL_MAX, b.hi);
              return (
                <path
                  key={b.pts}
                  className={`band band-${b.pts}${bandsLit >= b.step ? ' is-lit' : ''}`}
                  d={sector(lo, hi, R_BAND_IN, R_BAND_OUT)}
                />
              );
            })}
            {bandDigits &&
              (
              [
                [2, -10, 1],
                [3, -5, 2],
                [4, 0, 3],
                [3, 5, 2],
                [2, 10, 1],
              ] as const
            ).map(([pts, off, step]) => {
              const v = target + off;
              if (v < DIAL_MIN + 1.5 || v > DIAL_MAX - 1.5) return null;
              const [x, y] = at(R_BAND_OUT - 16, v);
              return (
                <text
                  key={off}
                  className={`band-num band-num-${pts}${bandsLit >= step ? ' is-lit' : ''}`}
                  x={x}
                  y={y}
                  dy="0.36em"
                  textAnchor="middle"
                >
                  {pts}
                </text>
              );
            })}
          </g>
        )}

        {/* inserts */}
        <g className="inserts">
          {INSERTS.map((v, i) => (
            <path
              key={v}
              className={`insert${i === hot ? ' is-hot' : ''}${value !== null && v <= value ? ' is-on' : ''}`}
              style={{ ['--i' as string]: i }}
              d={insertPath(v)}
            />
          ))}
        </g>

        {/* FFA needles */}
        {needles &&
          needles.map((n, i) => {
            const p = badgeAt?.get(n.id) ?? n.value;
            const [tx, ty] = at(R_TIP, n.value);
            const [lx, ly] = at(R_BADGE - 13, p);
            const [bx, by] = at(R_BADGE, p);
            return (
              <g key={n.id} className="needle-player" style={{ ['--i' as string]: i }}>
                <line x1={CX} y1={CY} x2={tx} y2={ty} className="needle-player-line" />
                <line x1={tx} y1={ty} x2={lx} y2={ly} className="needle-player-leader" />
                <g transform={`translate(${f(bx)} ${f(by)})`}>
                  <title>{`${n.name}: ${n.value}`}</title>
                  <SeatBadgeShape seat={n.seat} label={n.label} r={12} />
                </g>
              </g>
            );
          })}

        {/* main needle */}
        {value !== null && !needles && (
          <g className="needle" style={{
              transform: `rotate(${f(90 - (angleOf(value) * 180) / Math.PI)}deg)`,
              transformOrigin: `${CX}px ${CY}px`,
            }}
          >
            <path
              className="needle-body"
              d={`M${CX - 5},${CY} L${CX - 2},${CY - R_NEEDLE + 10} L${CX},${CY - R_NEEDLE} L${CX + 2},${CY - R_NEEDLE + 10} L${CX + 5},${CY}z`}
            />
          </g>
        )}

        {/* target line, only in DOM when allowed */}
        {showTarget && bandsLit >= 3 && (
          <line
            className="target-line"
            x1={at(R_BAND_IN, target)[0]}
            y1={at(R_BAND_IN, target)[1]}
            x2={at(R_BAND_OUT, target)[0]}
            y2={at(R_BAND_OUT, target)[1]}
          />
        )}

        {/* hub */}
        <circle cx={CX} cy={CY} r={21} className="hub-ring" />
        <circle cx={CX} cy={CY} r={12} className="hub-cap" />
      </svg>

      <div className="poles" aria-hidden="true">
        <span className="pole pole-left">{left}</span>
        <span className="pole pole-right">{right}</span>
      </div>
      {overlay}
    </div>
  );
}

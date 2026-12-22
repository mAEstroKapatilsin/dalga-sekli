import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Icon, type IconName } from '../icons';
import { useSettings } from '../settings';

type Tone = 'hot' | 'lit';

/**
 * Buttons sit where the previous screen's buttons were, so a quick double-tap would land on the
 * next screen (skipping a hand-off, making the other team's call, skipping the reveal).
 * Ignore clicks for a moment after a button appears.
 */
const ARM_DELAY_MS = 600;
function useArmed() {
  const armed = useRef(false);
  useEffect(() => {
    const t = window.setTimeout(() => (armed.current = true), ARM_DELAY_MS);
    return () => window.clearTimeout(t);
  }, []);
  return armed;
}

/** Big round flipper button. It sinks on press and snaps back. */
export function Flipper({
  tone = 'hot',
  icon,
  children,
  onClick,
  className,
  ...rest
}: { tone?: Tone; icon?: IconName; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const { fx } = useSettings();
  const armed = useArmed();
  return (
    <button
      type="button"
      className={`flipper flipper-${tone}${className ? ` ${className}` : ''}`}
      onClick={(e) => {
        if (!armed.current) return;
        fx.thunk();
        onClick?.(e);
      }}
      {...rest}
    >
      <span className="flipper-cap">
        {icon && <Icon name={icon} size={26} />}
        <span className="flipper-label">{children}</span>
      </span>
    </button>
  );
}

/** Wide chrome-railed button for menus and secondary actions. */
export function RailButton({
  tone = 'plain',
  icon,
  children,
  className,
  onClick,
  ...rest
}: { tone?: 'plain' | 'hot' | 'lit' | 'danger'; icon?: IconName; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const armed = useArmed();
  return (
    <button
      type="button"
      className={`rail-btn rail-btn-${tone}${className ? ` ${className}` : ''}`}
      onClick={(e) => armed.current && onClick?.(e)}
      {...rest}
    >
      {icon && <Icon name={icon} />}
      <span>{children}</span>
    </button>
  );
}

/** The hot-pink clue plate across the width. */
export function Plate({ title, sub, tone = 'hot' }: { title: ReactNode; sub?: ReactNode; tone?: 'hot' | 'lane' }) {
  return (
    <div className={`plate plate-${tone}`}>
      <p className="plate-title">{title}</p>
      {sub && <p className="plate-sub">{sub}</p>}
    </div>
  );
}

/** A name in lights: marquee bulbs chase around the frame. */
export function Marquee({ children, size, sub }: { children: ReactNode; size?: number; sub?: ReactNode }) {
  return (
    <div className="marquee">
      <svg className="marquee-bulbs" aria-hidden="true" focusable="false" preserveAspectRatio="none">
        <rect className="bulbs-dim" />
        <rect className="bulbs-lit" />
      </svg>
      <p className="marquee-name" style={size ? { fontSize: `${size}px` } : undefined}>
        {children}
      </p>
      {sub && <p className="marquee-sub">{sub}</p>}
    </div>
  );
}

/** Font size so a name up to 20 characters stays on one or two lines in the marquee. */
export function nameSize(name: string, max = 56): number {
  const n = [...name].length;
  return Math.round(Math.max(26, Math.min(max, 300 / Math.max(1, n * 0.78))));
}

/** Screen wrapper: the table column, with the heading focused on arrival for screen readers. */
export function Table({ children, className, label }: { children: ReactNode; className?: string; label: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [label]);
  return (
    <main ref={ref} className={`table${className ? ` ${className}` : ''}`} aria-label={label} tabIndex={-1}>
      {children}
    </main>
  );
}

/** A lamp-lit slider row, in the same rhythm as Toggle. Value 0–1. */
export function Slider({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  const pct = Math.round(value * 100);
  return (
    <label className={`slider${disabled ? ' is-off' : ''}`}>
      <span className="slider-head">
        <span className="toggle-label">{label}</span>
        <span className="slider-value">{disabled ? 'Off' : `${pct}%`}</span>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={pct}
        disabled={disabled}
        style={{ ['--fill' as string]: `${pct}%` }}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
      />
    </label>
  );
}

export function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="toggle">
      <span className="toggle-text">
        <span className="toggle-label">{label}</span>
        {hint && <span className="toggle-hint">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle-track" aria-hidden="true">
        <span className="toggle-lamp" />
      </span>
    </label>
  );
}

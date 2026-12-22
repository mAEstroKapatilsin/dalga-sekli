import type { ReactNode } from 'react';
import { APP_NAME } from '../../config';
import { Icon } from '../icons';

/** One score reel: cream windows with navy digits that roll digit by digit. */
export function Reel({ value, digits = 2 }: { value: number; digits?: number }) {
  const text = String(Math.max(0, Math.min(10 ** digits - 1, value))).padStart(digits, '0');
  return (
    <span className="reel-windows" aria-hidden="true">
      {[...text].map((d, i) => (
        <span className="reel-window" key={i}>
          <span
            className="reel-strip"
            style={{ transform: `translateY(${-Number(d) * 10}%)`, transitionDelay: `${(digits - 1 - i) * 140}ms` }}
          >
            {'0123456789'.split('').map((n) => (
              <span key={n}>{n}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

export interface ReelEntry {
  id: string;
  name: string;
  value: number;
  /** Optional colour cue for the name plate (always paired with the name). */
  accent?: string;
  /** Marks the team / player whose turn it is. */
  active?: boolean;
}

export function ReelBank({ entries, label = 'Scores' }: { entries: ReelEntry[]; label?: string }) {
  return (
    <ul className="reels" aria-label={label}>
      {entries.map((e) => (
        <li key={e.id} className={`reel${e.active ? ' is-active' : ''}`} style={e.accent ? { ['--accent' as string]: e.accent } : undefined}>
          <span className="reel-name">{e.name}</span>
          <Reel value={e.value} />
          <span className="sr-only">{`${e.name}: ${e.value} points`}</span>
        </li>
      ))}
    </ul>
  );
}

/** The backglass: chrome-railed panel at the top of every screen. */
/** Display form of the app name: Bungee is caps-only and draws a lowercase i as a dotless I. */
export const APP_TITLE = APP_NAME.replace(/i/g, 'İ').toUpperCase();

export function Backglass({
  title = APP_TITLE,
  children,
  onMenu,
  onBack,
  compact = false,
  as: Tag = 'header',
}: {
  title?: ReactNode;
  children?: ReactNode;
  onMenu?: () => void;
  onBack?: () => void;
  compact?: boolean;
  as?: 'header' | 'div';
}) {
  return (
    <Tag className={`backglass${compact ? ' is-compact' : ''}`}>
      <div className="backglass-top">
        {onBack && (
          <button type="button" className="icon-btn backglass-back" onClick={onBack} aria-label="Go back">
            <Icon name="back" />
          </button>
        )}
        <h1 className="backglass-title">{title}</h1>
        {onMenu && (
          <button type="button" className="icon-btn backglass-menu" onClick={onMenu} aria-label="Open settings">
            <Icon name="menu" />
          </button>
        )}
      </div>
      {children}
    </Tag>
  );
}

import { scoresById, standings, type GameState } from '../game';
import type { ReelEntry } from './components/Backglass';
import { seatStyle } from './seats';

export const TEAM_ACCENTS = ['#1fc2ff', '#ffd23f'] as const;

/**
 * Reels for the backglass. `minus` lets the reveal show the totals from before this turn
 * so the reels can roll up to the new ones.
 */
export function reelEntries(game: GameState, opts: { minus?: Record<string, number>; max?: number } = {}): ReelEntry[] {
  const minus = opts.minus ?? {};
  if (game.mode === 'team') {
    const activeId = game.round?.teamId ?? null;
    return game.teams.map((t, i) => ({
      id: t.id,
      name: t.name,
      value: t.score - (minus[t.id] ?? 0),
      accent: TEAM_ACCENTS[i],
      active: t.id === activeId,
    }));
  }
  const scores = scoresById(game);
  const giver = game.round?.clueGiverId ?? null;
  const max = opts.max ?? 4;
  // Order by the totals the reels show, so the order can't give away this turn's results early.
  const shown = (id: string) => (scores[id] ?? 0) - (minus[id] ?? 0);
  let rows = standings(game).sort((a, b) => shown(b.id) - shown(a.id) || a.seat - b.seat);
  if (rows.length > max) {
    // Keep the leaders plus the clue-giver in view.
    const top = rows.slice(0, max - 1);
    const g = rows.find((r) => r.id === giver);
    rows = g && !top.includes(g) ? [...top, g] : rows.slice(0, max);
  }
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    value: (scores[r.id] ?? 0) - (minus[r.id] ?? 0),
    accent: seatStyle(r.seat).color,
    active: r.id === giver,
  }));
}

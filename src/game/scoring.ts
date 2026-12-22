import type { FfaTurnResult, PlayerId, Side, TeamTurnResult } from './types';

export const BULLSEYE = 4;

/** Zone points for a needle at distance `d` from the target center. */
export function zonePoints(d: number): number {
  const a = Math.abs(d);
  if (a <= 2.5) return 4;
  if (a <= 7.5) return 3;
  if (a <= 12.5) return 2;
  return 0;
}

export function distance(guess: number, target: number): number {
  return Math.abs(guess - target);
}

/** Where the target is relative to the needle. */
export function targetSide(guess: number, target: number): Side | 'exact' {
  if (target < guess) return 'left';
  if (target > guess) return 'right';
  return 'exact';
}

/** Average of integer points, rounded to nearest integer with ties rounding up. Empty → 0. */
export function averageRoundHalfUp(points: readonly number[]): number {
  if (points.length === 0) return 0;
  const sum = points.reduce((a, b) => a + b, 0);
  const n = points.length;
  // floor(sum/n + 1/2) computed in integers to avoid float error.
  return Math.floor((2 * sum + n) / (2 * n));
}

export interface TeamTurnInput {
  teamId: string;
  opponentTeamId: string;
  guess: number;
  target: number;
  call: Side;
}

/** Scores one Team Battle turn. `catchUp` is left false; the reducer decides it with the scores. */
export function teamTurnResult(input: TeamTurnInput): TeamTurnResult {
  const d = distance(input.guess, input.target);
  const activePoints = zonePoints(d);
  const side = targetSide(input.guess, input.target);
  const callCorrect = side === input.call;
  const opponentPoints = activePoints === BULLSEYE ? 0 : callCorrect ? 1 : 0;
  return {
    mode: 'team',
    teamId: input.teamId,
    opponentTeamId: input.opponentTeamId,
    guess: input.guess,
    target: input.target,
    distance: d,
    activePoints,
    targetSide: side,
    call: input.call,
    callCorrect,
    opponentPoints,
    catchUp: false,
  };
}

/** Scores one Free-for-all turn. */
export function ffaRoundResult(
  clueGiverId: PlayerId,
  target: number,
  guesses: Record<PlayerId, number>,
): FfaTurnResult {
  const out: FfaTurnResult['guesses'] = {};
  const pts: number[] = [];
  for (const [id, guess] of Object.entries(guesses)) {
    const d = distance(guess, target);
    const points = zonePoints(d);
    out[id] = { guess, distance: d, points };
    pts.push(points);
  }
  return { mode: 'ffa', clueGiverId, target, guesses: out, clueGiverPoints: averageRoundHalfUp(pts) };
}

/**
 * Winner check at the end of a turn: the single highest score wins if it is at least `targetScore`.
 * If the top score is shared, nobody wins yet (play continues).
 */
export function decideWinner(scores: Record<string, number>, targetScore: number): string | null {
  let best = -Infinity;
  let leaders: string[] = [];
  for (const [id, s] of Object.entries(scores)) {
    if (s > best) {
      best = s;
      leaders = [id];
    } else if (s === best) {
      leaders.push(id);
    }
  }
  if (best >= targetScore && leaders.length === 1) return leaders[0] ?? null;
  return null;
}

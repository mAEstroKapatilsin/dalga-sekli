import { scoresById, upcomingTurn } from './reducer';
import type { Card, GameState, Phase, Player, PlayerId, Team } from './types';

export function getPlayer(state: GameState, id: PlayerId): Player | undefined {
  return state.players.find((p) => p.id === id);
}

export function playerName(state: GameState, id: PlayerId): string {
  return getPlayer(state, id)?.name ?? '';
}

export function getTeam(state: GameState, id: string): Team | undefined {
  return state.mode === 'team' ? state.teams.find((t) => t.id === id) : undefined;
}

/** Team mode: the team a player belongs to. */
export function teamOfPlayer(state: GameState, id: PlayerId): Team | undefined {
  return state.mode === 'team' ? state.teams.find((t) => t.playerIds.includes(id)) : undefined;
}

/** True for phases whose screen holds a secret (or precedes one) for a single person. */
export function isPrivatePhase(phase: Phase, mode: GameState['mode']): boolean {
  if (phase.kind === 'pickCard' || phase.kind === 'peek') return true;
  if (phase.kind === 'guess') return mode === 'ffa';
  return false;
}

/** The current turn's clue-giver (null before the first turn). */
export function currentClueGiver(state: GameState): Player | null {
  return state.round ? (getPlayer(state, state.round.clueGiverId) ?? null) : null;
}

/** Team mode: the team playing the current turn. */
export function activeTeam(state: GameState): Team | null {
  if (state.mode !== 'team' || !state.round) return null;
  return getTeam(state, state.round.teamId) ?? null;
}

/** Team mode: the team that makes the LEFT/RIGHT counter-call this turn. */
export function opposingTeam(state: GameState): Team | null {
  if (state.mode !== 'team' || !state.round) return null;
  const id = state.round.teamId;
  return state.teams.find((t) => t.id !== id) ?? null;
}

/** The chosen card for this turn (null before PICK_CARD). */
export function currentCard(state: GameState): Card | null {
  return state.round?.card ?? null;
}

/** FFA: the player whose private guess is on screen right now (guess phase only). */
export function currentGuesser(state: GameState): Player | null {
  if (state.mode !== 'ffa' || state.phase.kind !== 'guess' || !state.phase.guesserId) return null;
  return getPlayer(state, state.phase.guesserId) ?? null;
}

/** FFA: the next player who still has to guess this turn (null if all locked or not FFA). */
export function nextPlayerToGuess(state: GameState): Player | null {
  if (state.mode !== 'ffa' || !state.round) return null;
  const round = state.round;
  const id = round.guessOrder.find((g) => !(g in round.guesses));
  return id ? (getPlayer(state, id) ?? null) : null;
}

/** FFA: how many guesses are locked out of how many expected this turn. */
export function guessProgress(state: GameState): { locked: number; total: number } {
  if (state.mode !== 'ffa' || !state.round) return { locked: 0, total: 0 };
  return { locked: Object.keys(state.round.guesses).length, total: state.round.guessOrder.length };
}

/** Name to show on the hand-off screen ("Pass to ___"): a player or team name. */
export function handoffRecipientName(state: GameState): string {
  const ph = state.phase;
  if (ph.kind !== 'handoff') return '';
  if (ph.to.type === 'player') return playerName(state, ph.to.playerId);
  return getTeam(state, ph.to.teamId)?.name ?? '';
}

export interface Standing {
  /** Team id (team) or player id (ffa). */
  id: string;
  name: string;
  score: number;
  /** 1-based competition rank (ties share a rank: 1, 1, 3). */
  rank: number;
  /** Seat index for FFA players (color), team index for teams. */
  seat: number;
}

/** Standings sorted by score desc, then seat order. */
export function standings(state: GameState): Standing[] {
  const scores = scoresById(state);
  const rows =
    state.mode === 'team'
      ? state.teams.map((t, i) => ({ id: t.id, name: t.name, score: t.score, seat: i }))
      : state.players.map((p) => ({ id: p.id, name: p.name, score: scores[p.id] ?? 0, seat: p.seat }));
  rows.sort((a, b) => b.score - a.score || a.seat - b.seat);
  let rank = 0;
  return rows.map((r, i) => {
    if (i === 0 || r.score !== (rows[i - 1] as (typeof rows)[number]).score) rank = i + 1;
    return { ...r, rank };
  });
}

/** Who plays next (for the scoreboard "who's next"). Null once the game is over. */
export function nextTurnPreview(
  state: GameState,
): { clueGiver: Player; team: Team | null; catchUp: boolean } | null {
  if (state.winnerId) return null;
  const up = upcomingTurn(state);
  const clueGiver = getPlayer(state, up.clueGiverId);
  if (!clueGiver) return null;
  const team = up.teamId ? (getTeam(state, up.teamId) ?? null) : null;
  const catchUp = state.mode === 'team' && !!state.lastResult?.catchUp;
  return { clueGiver, team, catchUp };
}

/** Display name of the winner (team or player), or null. */
export function winnerName(state: GameState): string | null {
  if (!state.winnerId) return null;
  if (state.mode === 'team') return getTeam(state, state.winnerId)?.name ?? null;
  return playerName(state, state.winnerId) || null;
}

/** True while the target may be drawn on screen (peek and reveal only). */
export function mayShowTarget(state: GameState): boolean {
  return state.phase.kind === 'peek' || state.phase.kind === 'reveal';
}

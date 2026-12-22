import {
  DIAL_MAX,
  DIAL_MIN,
  FFA_MAX_PLAYERS,
  FFA_MIN_PLAYERS,
  NAME_MAX_LENGTH,
  TARGET_MAX,
  TARGET_MIN,
  TEAM_MAX_PLAYERS,
  TEAM_MIN_PLAYERS,
} from '../config';
import { createDeck, draw2, randomInt } from './deck';
import { decideWinner, ffaRoundResult, teamTurnResult, BULLSEYE } from './scoring';
import type {
  Action,
  Card,
  FfaGameState,
  FfaRound,
  GameSetup,
  GameState,
  Player,
  PlayerId,
  Team,
  TeamGameState,
  TeamRound,
} from './types';

export type GameReducer = (state: GameState | null, action: Action) => GameState | null;

/* ---------- Setup validation ---------- */

/** Returns a list of human-readable problems; empty means the setup is valid. */
export function validateSetup(setup: GameSetup): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(setup.targetScore) || setup.targetScore < 1) {
    errors.push('Target score must be a positive whole number.');
  }
  const checkNames = (names: string[]) => {
    for (const n of names) {
      const t = n.trim();
      if (t.length === 0) errors.push('Player names cannot be empty.');
      else if (t.length > NAME_MAX_LENGTH) errors.push(`"${t}" is too long (max ${NAME_MAX_LENGTH}).`);
    }
    const seen = new Set<string>();
    for (const n of names) {
      const key = n.trim().toLowerCase();
      if (key && seen.has(key)) errors.push(`Two players are called "${n.trim()}".`);
      seen.add(key);
    }
  };
  if (setup.mode === 'team') {
    if (setup.teams.length !== 2) errors.push('Team Battle needs exactly 2 teams.');
    const teamNames = new Set<string>();
    for (const team of setup.teams) {
      const tn = team.name.trim();
      if (!tn) errors.push('Team names cannot be empty.');
      else if (tn.length > NAME_MAX_LENGTH) errors.push(`"${tn}" is too long (max ${NAME_MAX_LENGTH}).`);
      if (tn && teamNames.has(tn.toLowerCase())) errors.push('The two teams need different names.');
      teamNames.add(tn.toLowerCase());
      if (team.players.length < TEAM_MIN_PLAYERS) {
        errors.push(`${tn || 'Each team'} needs at least ${TEAM_MIN_PLAYERS} players.`);
      }
      if (team.players.length > TEAM_MAX_PLAYERS) {
        errors.push(`${tn || 'A team'} can have at most ${TEAM_MAX_PLAYERS} players.`);
      }
    }
    checkNames(setup.teams.flatMap((t) => t.players));
  } else {
    if (setup.players.length < FFA_MIN_PLAYERS) errors.push(`Free-for-all needs at least ${FFA_MIN_PLAYERS} players.`);
    if (setup.players.length > FFA_MAX_PLAYERS) errors.push(`Free-for-all allows at most ${FFA_MAX_PLAYERS} players.`);
    checkNames(setup.players);
  }
  return [...new Set(errors)];
}

/* ---------- Helpers ---------- */

function clampGuess(v: number): number {
  return Math.round(Math.min(DIAL_MAX, Math.max(DIAL_MIN, v)));
}

/** FFA guess order: everyone except the clue-giver, seat order starting after the clue-giver. */
export function ffaGuessOrder(players: readonly Player[], clueGiverSeat: number): PlayerId[] {
  const n = players.length;
  const out: PlayerId[] = [];
  for (let k = 1; k < n; k++) out.push((players[(clueGiverSeat + k) % n] as Player).id);
  return out;
}

/** Who gives the clue on the upcoming turn (and, in team mode, for which team). */
export function upcomingTurn(state: GameState): { clueGiverId: PlayerId; teamId: string | null } {
  if (state.mode === 'team') {
    const team = state.teams[state.nextTeamIndex];
    const giver = team.playerIds[team.nextGiverIndex % team.playerIds.length] as PlayerId;
    return { clueGiverId: giver, teamId: team.id };
  }
  const p = state.players[state.nextGiverIndex % state.players.length] as Player;
  return { clueGiverId: p.id, teamId: null };
}

export function scoresById(state: GameState): Record<string, number> {
  if (state.mode === 'team') {
    return { [state.teams[0].id]: state.teams[0].score, [state.teams[1].id]: state.teams[1].score };
  }
  return state.scores;
}

/* ---------- Turn start ---------- */

function beginTurn(state: GameState, cards: readonly Card[]): GameState {
  const { options, deck, rng: r1 } = draw2(state.deck, cards, state.rng);
  const [target, rng] = randomInt(r1, TARGET_MIN, TARGET_MAX);
  const turnNumber = state.turnNumber + 1;

  if (state.mode === 'team') {
    const ti = state.nextTeamIndex;
    const team = state.teams[ti];
    const giverIdx = team.nextGiverIndex % team.playerIds.length;
    const clueGiverId = team.playerIds[giverIdx] as PlayerId;
    const teams = state.teams.map((t, i) =>
      i === ti ? { ...t, nextGiverIndex: (giverIdx + 1) % t.playerIds.length } : t,
    ) as [Team, Team];
    const round: TeamRound = {
      mode: 'team',
      turnNumber,
      clueGiverId,
      teamId: team.id,
      options,
      card: null,
      target,
      guess: null,
      call: null,
    };
    return {
      ...state,
      teams,
      deck,
      rng,
      turnNumber,
      round,
      phase: { kind: 'handoff', to: { type: 'player', playerId: clueGiverId }, next: 'pickCard' },
    };
  }

  const n = state.players.length;
  const seat = state.nextGiverIndex % n;
  const clueGiverId = (state.players[seat] as Player).id;
  const round: FfaRound = {
    mode: 'ffa',
    turnNumber,
    clueGiverId,
    options,
    card: null,
    target,
    guessOrder: ffaGuessOrder(state.players, seat),
    guesses: {},
  };
  return {
    ...state,
    nextGiverIndex: (seat + 1) % n,
    deck,
    rng,
    turnNumber,
    round,
    phase: { kind: 'handoff', to: { type: 'player', playerId: clueGiverId }, next: 'pickCard' },
  };
}

function buildGame(setup: GameSetup, seed: number, cards: readonly Card[]): GameState {
  const [deck, rng] = createDeck(cards, seed >>> 0);
  const common = {
    targetScore: setup.targetScore,
    deck,
    rng,
    turnNumber: 0,
    phase: { kind: 'scoreboard' } as const,
    winnerId: null,
  };
  if (setup.mode === 'team') {
    const players: Player[] = [];
    const teams = setup.teams.map((t, ti) => {
      const ids = t.players.map((name) => {
        const p: Player = { id: `p${players.length + 1}`, name: name.trim(), seat: players.length };
        players.push(p);
        return p.id;
      });
      return { id: `t${ti + 1}`, name: t.name.trim(), playerIds: ids, score: 0, nextGiverIndex: 0 };
    }) as [Team, Team];
    const s: TeamGameState = {
      ...common,
      mode: 'team',
      players,
      teams,
      nextTeamIndex: 0,
      round: null,
      lastResult: null,
    };
    return beginTurn(s, cards);
  }
  const players: Player[] = setup.players.map((name, i) => ({ id: `p${i + 1}`, name: name.trim(), seat: i }));
  const s: FfaGameState = {
    ...common,
    mode: 'ffa',
    players,
    scores: Object.fromEntries(players.map((p) => [p.id, 0])),
    nextGiverIndex: 0,
    round: null,
    lastResult: null,
  };
  return beginTurn(s, cards);
}

/* ---------- Scoring transitions ---------- */

function finishTeamTurn(state: TeamGameState, call: TeamRound['call'] & {}): TeamGameState {
  const round = state.round as TeamRound;
  const ai = state.teams[0].id === round.teamId ? 0 : 1;
  const oi = ai === 0 ? 1 : 0;
  const base = teamTurnResult({
    teamId: round.teamId,
    opponentTeamId: state.teams[oi].id,
    guess: round.guess as number,
    target: round.target,
    call,
  });
  const teams = state.teams.map((t, i) =>
    i === ai ? { ...t, score: t.score + base.activePoints } : i === oi ? { ...t, score: t.score + base.opponentPoints } : t,
  ) as [Team, Team];
  const winnerId = decideWinner({ [teams[0].id]: teams[0].score, [teams[1].id]: teams[1].score }, state.targetScore);
  const catchUp = winnerId === null && base.activePoints === BULLSEYE && teams[ai].score < teams[oi].score;
  return {
    ...state,
    teams,
    round: { ...round, call },
    lastResult: { ...base, catchUp },
    nextTeamIndex: (catchUp ? ai : oi) as 0 | 1,
    winnerId,
    phase: { kind: 'reveal' },
  };
}

function finishFfaTurn(state: FfaGameState, round: FfaRound): FfaGameState {
  const result = ffaRoundResult(round.clueGiverId, round.target, round.guesses);
  const scores = { ...state.scores };
  for (const [id, g] of Object.entries(result.guesses)) scores[id] = (scores[id] ?? 0) + g.points;
  scores[round.clueGiverId] = (scores[round.clueGiverId] ?? 0) + result.clueGiverPoints;
  return {
    ...state,
    scores,
    round,
    lastResult: result,
    // The winner is decided only at the end of a lap (every player has given a clue the same number
    // of times), so later seats never miss a clue-giver turn. beginTurn already advanced the index.
    winnerId: state.nextGiverIndex === 0 ? decideWinner(scores, state.targetScore) : null,
    phase: { kind: 'reveal' },
  };
}

/* ---------- Reducer ---------- */

/**
 * Build the pure game reducer around a card list (injected so tests can use a fixture deck).
 * Invalid actions for the current phase return the same state object unchanged.
 */
export function createGameReducer(cards: readonly Card[]): GameReducer {
  if (cards.length < 2) throw new Error('Deck needs at least 2 cards');

  return function gameReducer(state, action) {
    if (action.type === 'START_GAME') {
      if (validateSetup(action.setup).length > 0) return state;
      return buildGame(action.setup, action.seed, cards);
    }
    if (action.type === 'ABANDON') return null;
    if (!state) return state;

    const phase = state.phase;
    switch (action.type) {
      case 'CONFIRM_HANDOFF': {
        if (phase.kind !== 'handoff') return state;
        if (phase.next === 'pickCard') return { ...state, phase: { kind: 'pickCard' } };
        if (phase.next === 'peek') return { ...state, phase: { kind: 'peek' } };
        // next === 'guess'
        const guesserId = phase.to.type === 'player' && state.mode === 'ffa' ? phase.to.playerId : null;
        return { ...state, phase: { kind: 'guess', guesserId } };
      }

      case 'PICK_CARD': {
        if (phase.kind !== 'pickCard' || !state.round) return state;
        if (action.index !== 0 && action.index !== 1) return state;
        const card = state.round.options[action.index];
        if (state.mode === 'team') {
          return { ...state, round: { ...(state.round as TeamRound), card }, phase: { kind: 'peek' } };
        }
        return { ...state, round: { ...(state.round as FfaRound), card }, phase: { kind: 'peek' } };
      }

      case 'HIDE_AND_PASS': {
        if (phase.kind !== 'peek' || !state.round) return state;
        if (state.mode === 'team') {
          const round = state.round as TeamRound;
          return { ...state, phase: { kind: 'handoff', to: { type: 'team', teamId: round.teamId }, next: 'guess' } };
        }
        const first = (state.round as FfaRound).guessOrder[0] as PlayerId;
        return { ...state, phase: { kind: 'handoff', to: { type: 'player', playerId: first }, next: 'guess' } };
      }

      case 'LOCK_GUESS': {
        if (phase.kind !== 'guess' || !state.round) return state;
        if (typeof action.value !== 'number' || !Number.isFinite(action.value)) return state;
        const value = clampGuess(action.value);
        if (state.mode === 'team') {
          const round = state.round as TeamRound;
          return { ...state, round: { ...round, guess: value }, phase: { kind: 'counterCall' } };
        }
        const round = state.round as FfaRound;
        const gid = phase.guesserId;
        if (!gid || !round.guessOrder.includes(gid) || gid in round.guesses) return state;
        const next: FfaRound = { ...round, guesses: { ...round.guesses, [gid]: value } };
        const pending = next.guessOrder.find((id) => !(id in next.guesses));
        if (pending) {
          return {
            ...state,
            round: next,
            phase: { kind: 'handoff', to: { type: 'player', playerId: pending }, next: 'guess' },
          };
        }
        return finishFfaTurn(state, next);
      }

      case 'COUNTER_CALL': {
        if (state.mode !== 'team' || phase.kind !== 'counterCall' || !state.round) return state;
        if (action.side !== 'left' && action.side !== 'right') return state;
        if (state.round.guess === null) return state;
        return finishTeamTurn(state, action.side);
      }

      case 'FINISH_REVEAL': {
        if (phase.kind !== 'reveal') return state;
        return { ...state, phase: { kind: state.winnerId ? 'gameOver' : 'scoreboard' } };
      }

      case 'NEXT_TURN': {
        if (phase.kind !== 'scoreboard' || state.winnerId) return state;
        return beginTurn(state, cards);
      }

      case 'REMATCH': {
        if (phase.kind !== 'gameOver') return state;
        // Same players/teams/target; scores and rotations reset; deck and RNG continue (no early repeats).
        const reset =
          state.mode === 'team'
            ? ({
                ...state,
                teams: state.teams.map((t) => ({ ...t, score: 0, nextGiverIndex: 0 })) as [Team, Team],
                nextTeamIndex: 0,
                round: null,
                lastResult: null,
                turnNumber: 0,
                winnerId: null,
              } satisfies TeamGameState)
            : ({
                ...state,
                scores: Object.fromEntries(state.players.map((p) => [p.id, 0])),
                nextGiverIndex: 0,
                round: null,
                lastResult: null,
                turnNumber: 0,
                winnerId: null,
              } satisfies FfaGameState);
        return beginTurn(reset, cards);
      }

      default:
        return state;
    }
  };
}


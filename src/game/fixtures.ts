import { createGameReducer } from './reducer';
import type { Action, Card, FfaGameState, GameState, TeamGameState } from './types';

export const FIXTURE_CARDS: Card[] = [
  { id: 'a', left: 'Cold', right: 'Hot' },
  { id: 'b', left: 'Small', right: 'Big' },
  { id: 'c', left: 'Slow', right: 'Fast' },
  { id: 'd', left: 'Quiet', right: 'Loud' },
  { id: 'e', left: 'Cheap', right: 'Expensive' },
];

export const reduce = createGameReducer(FIXTURE_CARDS);

export function run(state: GameState | null, ...actions: Action[]): GameState | null {
  return actions.reduce<GameState | null>((s, a) => reduce(s, a), state);
}

export function startTeam(targetScore = 10, seed = 42): TeamGameState {
  return reduce(null, {
    type: 'START_GAME',
    seed,
    setup: {
      mode: 'team',
      targetScore,
      teams: [
        { name: 'Owls', players: ['Ann', 'Bob'] },
        { name: 'Foxes', players: ['Cem', 'Dee', 'Eda'] },
      ],
    },
  }) as TeamGameState;
}

export function startFfa(names = ['Ann', 'Bob', 'Cem', 'Dee'], targetScore = 15, seed = 7): FfaGameState {
  return reduce(null, { type: 'START_GAME', seed, setup: { mode: 'ffa', targetScore, players: names } }) as FfaGameState;
}

/** Force the current round's target (tests need deterministic distances). */
export function withTarget<S extends GameState>(s: S, target: number): S {
  return { ...s, round: s.round ? { ...s.round, target } : null } as S;
}

/** Team: from the start-of-turn hand-off, play one turn up to the reveal. */
export function playTeamTurn(
  s: TeamGameState,
  target: number,
  guess: number,
  call: 'left' | 'right',
): TeamGameState {
  let x = run(s, { type: 'CONFIRM_HANDOFF' }, { type: 'PICK_CARD', index: 0 }) as TeamGameState;
  x = withTarget(x, target);
  return run(
    x,
    { type: 'HIDE_AND_PASS' },
    { type: 'CONFIRM_HANDOFF' },
    { type: 'LOCK_GUESS', value: guess },
    { type: 'COUNTER_CALL', side: call },
  ) as TeamGameState;
}

/** FFA: from the start-of-turn hand-off, play one turn up to the reveal. guesses keyed by player id. */
export function playFfaTurn(s: FfaGameState, target: number, guesses: Record<string, number>): FfaGameState {
  let x = run(s, { type: 'CONFIRM_HANDOFF' }, { type: 'PICK_CARD', index: 1 }) as FfaGameState;
  x = withTarget(x, target);
  x = run(x, { type: 'HIDE_AND_PASS' }) as FfaGameState;
  while (x.phase.kind === 'handoff') {
    x = run(x, { type: 'CONFIRM_HANDOFF' }) as FfaGameState;
    if (x.phase.kind !== 'guess' || !x.phase.guesserId) throw new Error('expected private guess');
    const v = guesses[x.phase.guesserId];
    if (v === undefined) throw new Error(`no guess for ${x.phase.guesserId}`);
    x = run(x, { type: 'LOCK_GUESS', value: v }) as FfaGameState;
  }
  return x;
}

/** Reveal → scoreboard → next turn hand-off. */
export function advance<S extends GameState>(s: S): S {
  return run(s, { type: 'FINISH_REVEAL' }, { type: 'NEXT_TURN' }) as S;
}

import { describe, expect, it } from 'vitest';
import { advance, playTeamTurn, reduce, run, startTeam } from './fixtures';
import {
  activeTeam,
  currentClueGiver,
  handoffRecipientName,
  isPrivatePhase,
  mayShowTarget,
  nextTurnPreview,
  opposingTeam,
  standings,
} from './selectors';
import type { Action, Team, TeamGameState } from './types';

function setScores(s: TeamGameState, a: number, b: number): TeamGameState {
  return { ...s, teams: [{ ...s.teams[0], score: a }, { ...s.teams[1], score: b }] as [Team, Team] };
}

describe('Team Battle: start and turn flow', () => {
  it('starts at a hand-off to the first clue-giver of team 1', () => {
    const s = startTeam();
    expect(s.mode).toBe('team');
    expect(s.phase).toEqual({ kind: 'handoff', to: { type: 'player', playerId: 'p1' }, next: 'pickCard' });
    expect(handoffRecipientName(s)).toBe('Ann');
    expect(s.teams.map((t) => t.score)).toEqual([0, 0]);
    expect(s.round?.options[0].id).not.toBe(s.round?.options[1].id);
    expect(s.round!.target).toBeGreaterThanOrEqual(6);
    expect(s.round!.target).toBeLessThanOrEqual(94);
    expect(Number.isInteger(s.round!.target)).toBe(true);
    expect(s.turnNumber).toBe(1);
  });

  it('is deterministic for a seed', () => {
    expect(startTeam(10, 5)).toEqual(startTeam(10, 5));
  });

  it('walks through every phase in order', () => {
    let s = startTeam();
    const kinds: string[] = [s.phase.kind];
    const step = (a: Action) => {
      s = reduce(s, a) as TeamGameState;
      kinds.push(s.phase.kind);
    };
    step({ type: 'CONFIRM_HANDOFF' });
    expect(isPrivatePhase(s.phase, s.mode)).toBe(true);
    expect(mayShowTarget(s)).toBe(false);
    step({ type: 'PICK_CARD', index: 1 });
    expect(s.round!.card).toEqual(s.round!.options[1]);
    expect(mayShowTarget(s)).toBe(true);
    step({ type: 'HIDE_AND_PASS' });
    expect(s.phase).toEqual({ kind: 'handoff', to: { type: 'team', teamId: 't1' }, next: 'guess' });
    expect(handoffRecipientName(s)).toBe('Owls');
    step({ type: 'CONFIRM_HANDOFF' });
    expect(s.phase).toEqual({ kind: 'guess', guesserId: null });
    expect(isPrivatePhase(s.phase, s.mode)).toBe(false);
    expect(mayShowTarget(s)).toBe(false);
    step({ type: 'LOCK_GUESS', value: 50 });
    expect(activeTeam(s)?.name).toBe('Owls');
    expect(opposingTeam(s)?.name).toBe('Foxes');
    step({ type: 'COUNTER_CALL', side: 'left' });
    expect(mayShowTarget(s)).toBe(true);
    step({ type: 'FINISH_REVEAL' });
    step({ type: 'NEXT_TURN' });
    expect(kinds).toEqual([
      'handoff', 'pickCard', 'peek', 'handoff', 'guess', 'counterCall', 'reveal', 'scoreboard', 'handoff',
    ]);
    expect(s.turnNumber).toBe(2);
  });

  it('ignores actions that do not fit the phase (same object returned)', () => {
    const s = startTeam();
    expect(reduce(s, { type: 'LOCK_GUESS', value: 50 })).toBe(s);
    expect(reduce(s, { type: 'PICK_CARD', index: 0 })).toBe(s);
    expect(reduce(s, { type: 'COUNTER_CALL', side: 'left' })).toBe(s);
    expect(reduce(s, { type: 'NEXT_TURN' })).toBe(s);
    expect(reduce(s, { type: 'REMATCH' })).toBe(s);
    expect(reduce(s, { type: 'FINISH_REVEAL' })).toBe(s);
    expect(reduce(s, { type: 'HIDE_AND_PASS' })).toBe(s);
    expect(reduce(null, { type: 'CONFIRM_HANDOFF' })).toBeNull();
  });

  it('clamps the guess to 0-100 and rejects non-numbers', () => {
    let s = run(
      startTeam(),
      { type: 'CONFIRM_HANDOFF' },
      { type: 'PICK_CARD', index: 0 },
      { type: 'HIDE_AND_PASS' },
      { type: 'CONFIRM_HANDOFF' },
    ) as TeamGameState;
    expect(reduce(s, { type: 'LOCK_GUESS', value: Number.NaN })).toBe(s);
    s = reduce(s, { type: 'LOCK_GUESS', value: 140 }) as TeamGameState;
    expect(s.round!.guess).toBe(100);
  });

  it('rejects an invalid setup', () => {
    const prev = startTeam();
    const bad = reduce(prev, {
      type: 'START_GAME',
      seed: 1,
      setup: {
        mode: 'team',
        targetScore: 10,
        teams: [
          { name: 'A', players: ['x'] },
          { name: 'B', players: ['y', 'z'] },
        ],
      },
    });
    expect(bad).toBe(prev);
  });

  it('ABANDON clears the game', () => {
    expect(reduce(startTeam(), { type: 'ABANDON' })).toBeNull();
  });
});

describe('Team Battle: scoring and counter-call', () => {
  it('active team gets zone points, opponents 1 for a correct call', () => {
    const s = playTeamTurn(startTeam(), 60, 50, 'right');
    expect(s.phase.kind).toBe('reveal');
    expect(s.teams[0].score).toBe(2);
    expect(s.teams[1].score).toBe(1);
    expect(s.lastResult).toMatchObject({ activePoints: 2, callCorrect: true, opponentPoints: 1, catchUp: false });
  });

  it('wrong call gives opponents nothing', () => {
    const s = playTeamTurn(startTeam(), 60, 55, 'left');
    expect(s.teams.map((t) => t.score)).toEqual([3, 0]);
  });

  it('bullseye blocks the counter-call point', () => {
    const s = playTeamTurn(startTeam(), 60, 59, 'right');
    expect(s.teams.map((t) => t.score)).toEqual([4, 0]);
    expect(s.lastResult?.callCorrect).toBe(true);
    expect(s.lastResult?.opponentPoints).toBe(0);
  });
});

describe('Team Battle: rotation', () => {
  it('teams alternate and the clue-giver rotates within each team', () => {
    let s = startTeam(99);
    const givers: string[] = [];
    for (let i = 0; i < 8; i++) {
      givers.push(currentClueGiver(s)!.name);
      s = advance(playTeamTurn(s, 90, 10, 'left')); // miss + wrong call: 0 points
    }
    expect(givers).toEqual(['Ann', 'Cem', 'Bob', 'Dee', 'Ann', 'Eda', 'Bob', 'Cem']);
  });

  it('scoreboard previews who is next', () => {
    const s = run(playTeamTurn(startTeam(), 90, 10, 'left'), { type: 'FINISH_REVEAL' }) as TeamGameState;
    expect(s.phase.kind).toBe('scoreboard');
    const next = nextTurnPreview(s)!;
    expect(next.clueGiver.name).toBe('Cem');
    expect(next.team?.name).toBe('Foxes');
    expect(next.catchUp).toBe(false);
  });
});

describe('Team Battle: catch-up', () => {
  it('bullseye while still behind: same team goes again, next player gives the clue', () => {
    const s = playTeamTurn(setScores(startTeam(), 0, 6), 50, 50, 'left');
    expect(s.teams.map((t) => t.score)).toEqual([4, 6]);
    expect(s.lastResult?.catchUp).toBe(true);
    const sb = run(s, { type: 'FINISH_REVEAL' }) as TeamGameState;
    const prev = nextTurnPreview(sb)!;
    expect(prev.team?.id).toBe('t1');
    expect(prev.clueGiver.name).toBe('Bob');
    expect(prev.catchUp).toBe(true);
    const n = run(sb, { type: 'NEXT_TURN' }) as TeamGameState;
    expect(currentClueGiver(n)?.name).toBe('Bob');
    expect(activeTeam(n)?.id).toBe('t1');
  });

  it('bullseye that ties the score: no extra turn', () => {
    const s = playTeamTurn(setScores(startTeam(), 2, 6), 50, 50, 'left');
    expect(s.teams.map((t) => t.score)).toEqual([6, 6]);
    expect(s.lastResult?.catchUp).toBe(false);
    expect(s.nextTeamIndex).toBe(1);
  });

  it('bullseye that takes the lead: no extra turn', () => {
    const s = playTeamTurn(setScores(startTeam(), 3, 5), 50, 50, 'left');
    expect(s.lastResult?.catchUp).toBe(false);
    expect(s.nextTeamIndex).toBe(1);
  });

  it('3 points while behind: no extra turn', () => {
    const s = playTeamTurn(setScores(startTeam(), 0, 6), 50, 55, 'left');
    expect(s.teams[0].score).toBe(3);
    expect(s.lastResult?.catchUp).toBe(false);
    expect(s.nextTeamIndex).toBe(1);
  });

  it('catch-up can chain', () => {
    let s = playTeamTurn(setScores(startTeam(), 0, 9), 50, 50, 'left');
    expect(s.lastResult?.catchUp).toBe(true);
    s = playTeamTurn(advance(s), 30, 30, 'left');
    expect(s.teams.map((t) => t.score)).toEqual([8, 9]);
    expect(s.lastResult?.catchUp).toBe(true);
    expect(currentClueGiver(s)?.name).toBe('Bob');
    s = advance(s);
    expect(currentClueGiver(s)?.name).toBe('Ann');
  });

  it('works for the second team too', () => {
    let s = advance(playTeamTurn(setScores(startTeam(), 6, 0), 90, 10, 'left')); // Foxes' turn
    s = playTeamTurn(s, 40, 41, 'left');
    expect(s.teams.map((t) => t.score)).toEqual([6, 4]);
    expect(s.lastResult?.catchUp).toBe(true);
    expect(s.nextTeamIndex).toBe(1);
  });
});

describe('Team Battle: win and tie', () => {
  it('reaching the target wins; reveal leads to game over', () => {
    let s = playTeamTurn(setScores(startTeam(), 8, 3), 60, 50, 'left');
    expect(s.teams[0].score).toBe(10);
    expect(s.winnerId).toBe('t1');
    s = run(s, { type: 'FINISH_REVEAL' }) as TeamGameState;
    expect(s.phase.kind).toBe('gameOver');
    expect(reduce(s, { type: 'NEXT_TURN' })).toBe(s);
    expect(nextTurnPreview(s)).toBeNull();
    expect(standings(s)[0]).toMatchObject({ id: 't1', rank: 1, score: 10 });
  });

  it('opponents can win off a counter-call point', () => {
    const s = playTeamTurn(setScores(startTeam(), 2, 9), 90, 10, 'right');
    expect(s.teams.map((t) => t.score)).toEqual([2, 10]);
    expect(s.winnerId).toBe('t2');
  });

  it('both reach the target in the same turn: higher wins', () => {
    const s = playTeamTurn(setScores(startTeam(), 9, 9), 60, 50, 'right'); // Owls +2 = 11, Foxes +1 = 10
    expect(s.teams.map((t) => t.score)).toEqual([11, 10]);
    expect(s.winnerId).toBe('t1');
  });

  it('tied at or above the target: play continues until one team leads at the end of a turn', () => {
    let s = playTeamTurn(setScores(startTeam(), 8, 9), 60, 50, 'right'); // 10-10
    expect(s.teams.map((t) => t.score)).toEqual([10, 10]);
    expect(s.winnerId).toBeNull();
    s = run(s, { type: 'FINISH_REVEAL' }) as TeamGameState;
    expect(s.phase.kind).toBe('scoreboard');
    s = run(s, { type: 'NEXT_TURN' }) as TeamGameState;
    expect(activeTeam(s)?.id).toBe('t2');
    s = playTeamTurn(s, 90, 10, 'left'); // Foxes 0, Owls call wrong: still 10-10
    expect(s.winnerId).toBeNull();
    s = playTeamTurn(advance(s), 90, 10, 'left'); // still tied
    expect(s.winnerId).toBeNull();
    s = playTeamTurn(advance(s), 50, 45, 'left'); // Foxes +3: 13-10
    expect(s.winnerId).toBe('t2');
    expect(standings(s).map((r) => r.name)).toEqual(['Foxes', 'Owls']);
  });

  it('tied standings share a rank', () => {
    const s = setScores(startTeam(), 4, 4);
    expect(standings(s).map((r) => r.rank)).toEqual([1, 1]);
  });

  it('target score option is respected', () => {
    const s = playTeamTurn(setScores(startTeam(7), 4, 0), 50, 45, 'left');
    expect(s.winnerId).toBe('t1');
  });
});

describe('Team Battle: rematch', () => {
  it('resets scores and rotation, keeps players/teams/target, continues the deck', () => {
    let s = run(playTeamTurn(setScores(startTeam(15), 14, 3), 50, 50, 'left'), {
      type: 'FINISH_REVEAL',
    }) as TeamGameState;
    expect(s.phase.kind).toBe('gameOver');
    const deckBefore = s.deck;
    s = reduce(s, { type: 'REMATCH' }) as TeamGameState;
    expect(s.winnerId).toBeNull();
    expect(s.lastResult).toBeNull();
    expect(s.teams.map((t) => t.score)).toEqual([0, 0]);
    expect(s.targetScore).toBe(15);
    expect(s.teams.map((t) => t.name)).toEqual(['Owls', 'Foxes']);
    expect(s.phase).toEqual({ kind: 'handoff', to: { type: 'player', playerId: 'p1' }, next: 'pickCard' });
    expect(s.turnNumber).toBe(1);
    expect(s.deck).not.toEqual(deckBefore);
  });
});

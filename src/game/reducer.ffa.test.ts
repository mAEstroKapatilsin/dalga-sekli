import { describe, expect, it } from 'vitest';
import { advance, playFfaTurn, reduce, run, startFfa, withTarget } from './fixtures';
import {
  currentClueGiver,
  currentGuesser,
  guessProgress,
  handoffRecipientName,
  isPrivatePhase,
  nextPlayerToGuess,
  nextTurnPreview,
  standings,
  winnerName,
} from './selectors';
import type { FfaGameState } from './types';

function setScores(s: FfaGameState, scores: Record<string, number>): FfaGameState {
  return { ...s, scores: { ...s.scores, ...scores } };
}

/** Treat the current turn as the last one of the lap (the next clue-giver is seat 0 again). */
function lastOfLap(s: FfaGameState): FfaGameState {
  return { ...s, nextGiverIndex: 0 };
}

describe('Free-for-all: flow and private guessing', () => {
  it('starts with player 1 as clue-giver and guess order following seats', () => {
    const s = startFfa();
    expect(s.phase).toEqual({ kind: 'handoff', to: { type: 'player', playerId: 'p1' }, next: 'pickCard' });
    expect(s.round!.guessOrder).toEqual(['p2', 'p3', 'p4']);
    expect(Object.values(s.scores)).toEqual([0, 0, 0, 0]);
  });

  it('passes the phone to each guesser in seat order with a hand-off between each', () => {
    let s = run(startFfa(), { type: 'CONFIRM_HANDOFF' }, { type: 'PICK_CARD', index: 0 }) as FfaGameState;
    s = withTarget(s, 40);
    s = reduce(s, { type: 'HIDE_AND_PASS' }) as FfaGameState;
    const order: string[] = [];
    while (s.phase.kind === 'handoff') {
      const name = handoffRecipientName(s);
      expect(nextPlayerToGuess(s)?.name).toBe(name);
      s = reduce(s, { type: 'CONFIRM_HANDOFF' }) as FfaGameState;
      expect(s.phase.kind).toBe('guess');
      expect(isPrivatePhase(s.phase, s.mode)).toBe(true);
      expect(currentGuesser(s)?.name).toBe(name);
      order.push(name);
      s = reduce(s, { type: 'LOCK_GUESS', value: 40 }) as FfaGameState;
    }
    expect(order).toEqual(['Bob', 'Cem', 'Dee']);
    expect(s.phase.kind).toBe('reveal');
    expect(guessProgress(s)).toEqual({ locked: 3, total: 3 });
  });

  it('a player cannot lock twice and the clue-giver cannot guess', () => {
    let s = run(
      startFfa(),
      { type: 'CONFIRM_HANDOFF' },
      { type: 'PICK_CARD', index: 0 },
      { type: 'HIDE_AND_PASS' },
      { type: 'CONFIRM_HANDOFF' },
    ) as FfaGameState;
    const forged: FfaGameState = { ...s, phase: { kind: 'guess', guesserId: 'p1' } };
    expect(reduce(forged, { type: 'LOCK_GUESS', value: 10 })).toBe(forged);
    s = reduce(s, { type: 'LOCK_GUESS', value: 10 }) as FfaGameState;
    const again: FfaGameState = { ...s, phase: { kind: 'guess', guesserId: 'p2' } };
    expect(reduce(again, { type: 'LOCK_GUESS', value: 20 })).toBe(again);
  });

  it('COUNTER_CALL is not part of FFA', () => {
    const s = startFfa();
    expect(reduce(s, { type: 'COUNTER_CALL', side: 'left' })).toBe(s);
  });

  it('rejects fewer than 3 or more than 12 players and duplicate names', () => {
    expect(reduce(null, { type: 'START_GAME', seed: 1, setup: { mode: 'ffa', targetScore: 15, players: ['a', 'b'] } })).toBeNull();
    const thirteen = Array.from({ length: 13 }, (_, i) => `P${i}`);
    expect(reduce(null, { type: 'START_GAME', seed: 1, setup: { mode: 'ffa', targetScore: 15, players: thirteen } })).toBeNull();
    expect(reduce(null, { type: 'START_GAME', seed: 1, setup: { mode: 'ffa', targetScore: 15, players: ['a', 'B', 'b'] } })).toBeNull();
    const twelve = Array.from({ length: 12 }, (_, i) => `P${i}`);
    expect(reduce(null, { type: 'START_GAME', seed: 1, setup: { mode: 'ffa', targetScore: 15, players: twelve } })).not.toBeNull();
  });
});

describe('Free-for-all: scoring and averaging', () => {
  it('guessers score their own zones; clue-giver gets the rounded-half-up average', () => {
    const s = playFfaTurn(startFfa(), 50, { p2: 50, p3: 55, p4: 90 }); // 4, 3, 0 → 7/3 = 2.33 → 2
    expect(s.scores).toEqual({ p1: 2, p2: 4, p3: 3, p4: 0 });
    expect(s.lastResult?.clueGiverPoints).toBe(2);
    expect(s.lastResult?.guesses.p3).toMatchObject({ guess: 55, distance: 5, points: 3 });
  });

  it('x.5 average rounds up', () => {
    // 5 players: 4 guessers with 4, 3, 2, 0 → 9/4 = 2.25 → 2 ; with 4, 3, 3, 0 → 10/4 = 2.5 → 3
    const names = ['A', 'B', 'C', 'D', 'E'];
    const a = playFfaTurn(startFfa(names), 50, { p2: 50, p3: 55, p4: 60, p5: 0 });
    expect(a.scores.p1).toBe(2);
    const b = playFfaTurn(startFfa(names), 50, { p2: 50, p3: 55, p4: 45, p5: 0 });
    expect(b.scores.p1).toBe(3);
  });

  it('two guessers scoring 4 and 3 give the clue-giver 4 (3.5 rounds up)', () => {
    const s = playFfaTurn(startFfa(['A', 'B', 'C']), 50, { p2: 50, p3: 56 });
    expect(s.scores).toEqual({ p1: 4, p2: 4, p3: 3 });
  });
});

describe('Free-for-all: rotation', () => {
  it('clue-giver rotates in seat order and guess order starts after the clue-giver', () => {
    let s = startFfa();
    const givers: string[] = [];
    const orders: string[][] = [];
    for (let i = 0; i < 6; i++) {
      givers.push(currentClueGiver(s)!.name);
      orders.push(s.round!.guessOrder);
      const guesses = Object.fromEntries(s.round!.guessOrder.map((id) => [id, 0]));
      s = advance(playFfaTurn(s, 90, guesses));
    }
    expect(givers).toEqual(['Ann', 'Bob', 'Cem', 'Dee', 'Ann', 'Bob']);
    expect(orders[1]).toEqual(['p3', 'p4', 'p1']);
    expect(orders[3]).toEqual(['p1', 'p2', 'p3']);
  });

  it('scoreboard previews the next clue-giver', () => {
    const s = run(playFfaTurn(startFfa(), 90, { p2: 0, p3: 0, p4: 0 }), { type: 'FINISH_REVEAL' }) as FfaGameState;
    expect(nextTurnPreview(s)?.clueGiver.name).toBe('Bob');
    expect(nextTurnPreview(s)?.team).toBeNull();
  });
});

describe('Free-for-all: win and tie', () => {
  it('first to the target wins', () => {
    let s = playFfaTurn(lastOfLap(setScores(startFfa(), { p2: 12 })), 50, { p2: 50, p3: 90, p4: 90 });
    expect(s.scores.p2).toBe(16);
    expect(s.winnerId).toBe('p2');
    expect(winnerName(s)).toBe('Bob');
    s = run(s, { type: 'FINISH_REVEAL' }) as FfaGameState;
    expect(s.phase.kind).toBe('gameOver');
  });

  it('several pass the target in one round: highest total wins', () => {
    const s = playFfaTurn(lastOfLap(setScores(startFfa(), { p2: 13, p3: 12 })), 50, { p2: 60, p3: 50, p4: 90 });
    expect(s.scores.p2).toBe(15);
    expect(s.scores.p3).toBe(16);
    expect(s.winnerId).toBe('p3');
  });

  it('tie for the lead at/over the target: play continues until a single leader', () => {
    let s = playFfaTurn(lastOfLap(setScores(startFfa(), { p2: 13, p3: 13 })), 50, { p2: 60, p3: 60, p4: 90 }); // both 15
    expect(s.winnerId).toBeNull();
    s = run(s, { type: 'FINISH_REVEAL' }) as FfaGameState;
    expect(s.phase.kind).toBe('scoreboard');
    s = run(s, { type: 'NEXT_TURN' }) as FfaGameState; // the lap ended, so Ann gives the clue again
    s = playFfaTurn(lastOfLap(s), 50, { p2: 90, p3: 50, p4: 90 }); // Cem +4 = 19, Ann +1 = 2, Bob stays 15
    expect(s.winnerId).toBe('p3');
    expect(standings(s).map((r) => [r.name, r.score, r.rank])).toEqual([
      ['Cem', 19, 1],
      ['Bob', 15, 2],
      ['Ann', 2, 3],
      ['Dee', 0, 4],
    ]);
  });

  it('a target reached mid-lap only wins once every player has given a clue', () => {
    let s = playFfaTurn(setScores(startFfa(), { p2: 14 }), 50, { p2: 50, p3: 90, p4: 90 }); // Ann gives, Bob 18
    expect(s.scores.p2).toBe(18);
    expect(s.winnerId).toBeNull();
    for (const target of [50, 50, 50]) {
      // Bob, Cem, then Dee give the clue; nobody scores.
      s = run(s, { type: 'FINISH_REVEAL' }, { type: 'NEXT_TURN' }) as FfaGameState;
      expect(s.winnerId).toBeNull();
      const guesses = Object.fromEntries(s.round!.guessOrder.map((id) => [id, 0]));
      s = playFfaTurn(s, target, guesses);
    }
    expect(s.round!.clueGiverId).toBe('p4');
    expect(s.winnerId).toBe('p2');
  });

  it('the clue-giver can win off their average', () => {
    const s = playFfaTurn(lastOfLap(setScores(startFfa(), { p1: 14 })), 50, { p2: 50, p3: 50, p4: 50 });
    expect(s.scores.p1).toBe(18);
    expect(s.scores.p2).toBe(4);
    expect(s.winnerId).toBe('p1');
  });
});

describe('Free-for-all: rematch', () => {
  it('resets scores and seat rotation', () => {
    let s = run(playFfaTurn(lastOfLap(setScores(startFfa(), { p3: 14 })), 50, { p2: 90, p3: 50, p4: 90 }), {
      type: 'FINISH_REVEAL',
    }) as FfaGameState;
    expect(s.phase.kind).toBe('gameOver');
    s = reduce(s, { type: 'REMATCH' }) as FfaGameState;
    expect(Object.values(s.scores)).toEqual([0, 0, 0, 0]);
    expect(currentClueGiver(s)?.name).toBe('Ann');
    expect(s.players.map((p) => p.name)).toEqual(['Ann', 'Bob', 'Cem', 'Dee']);
    expect(s.winnerId).toBeNull();
  });
});

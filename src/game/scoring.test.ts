import { describe, expect, it } from 'vitest';
import { averageRoundHalfUp, decideWinner, ffaRoundResult, targetSide, teamTurnResult, zonePoints } from './scoring';

describe('zonePoints', () => {
  it.each([
    [0, 4], [1, 4], [2.5, 4],
    [2.51, 3], [5, 3], [7.5, 3],
    [7.51, 2], [10, 2], [12.5, 2],
    [12.51, 0], [13, 0], [50, 0], [100, 0],
  ])('d=%s → %s', (d, pts) => {
    expect(zonePoints(d)).toBe(pts);
  });

  it('uses absolute distance', () => {
    expect(zonePoints(-2)).toBe(4);
    expect(zonePoints(-10)).toBe(2);
  });
});

describe('targetSide', () => {
  it('reports where the target is relative to the needle', () => {
    expect(targetSide(50, 30)).toBe('left');
    expect(targetSide(50, 70)).toBe('right');
    expect(targetSide(50, 50)).toBe('exact');
  });
});

describe('teamTurnResult (counter-call)', () => {
  const base = { teamId: 't1', opponentTeamId: 't2' };
  it('correct call scores 1 for the opponents', () => {
    const r = teamTurnResult({ ...base, guess: 50, target: 60, call: 'right' });
    expect(r.activePoints).toBe(2);
    expect(r.callCorrect).toBe(true);
    expect(r.opponentPoints).toBe(1);
  });
  it('wrong call scores 0', () => {
    const r = teamTurnResult({ ...base, guess: 50, target: 60, call: 'left' });
    expect(r.callCorrect).toBe(false);
    expect(r.opponentPoints).toBe(0);
  });
  it('correct call on a total miss still scores 1', () => {
    const r = teamTurnResult({ ...base, guess: 10, target: 90, call: 'right' });
    expect(r.activePoints).toBe(0);
    expect(r.opponentPoints).toBe(1);
  });
  it('bullseye exception: correct call scores 0 when the active team hits 4', () => {
    const r = teamTurnResult({ ...base, guess: 50, target: 52, call: 'right' });
    expect(r.activePoints).toBe(4);
    expect(r.callCorrect).toBe(true);
    expect(r.opponentPoints).toBe(0);
  });
  it('exact hit: neither call is correct, opponents score 0', () => {
    const r = teamTurnResult({ ...base, guess: 40, target: 40, call: 'left' });
    expect(r.targetSide).toBe('exact');
    expect(r.callCorrect).toBe(false);
    expect(r.opponentPoints).toBe(0);
  });
  it('3-point zone with correct call gives the opponents 1', () => {
    const r = teamTurnResult({ ...base, guess: 50, target: 45, call: 'left' });
    expect(r.activePoints).toBe(3);
    expect(r.opponentPoints).toBe(1);
  });
});

describe('averageRoundHalfUp (FFA clue-giver)', () => {
  it.each([
    [[4, 3], 4], // 3.5 → 4 (tie rounds up)
    [[2, 3], 3], // 2.5 → 3
    [[0, 1], 1], // 0.5 → 1
    [[4, 0, 0], 1], // 1.33 → 1
    [[4, 4, 0], 3], // 2.67 → 3
    [[2, 2, 3], 2], // 2.33 → 2
    [[3, 3, 2, 2], 3], // 2.5 → 3
    [[0, 0, 0], 0],
    [[4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4], 4],
    [[], 0],
  ])('%j → %s', (pts, want) => {
    expect(averageRoundHalfUp(pts)).toBe(want);
  });
});

describe('ffaRoundResult', () => {
  it('scores each guesser and gives the clue-giver the rounded average', () => {
    const r = ffaRoundResult('p1', 50, { p2: 50, p3: 56, p4: 90 });
    expect(r.guesses.p2?.points).toBe(4);
    expect(r.guesses.p3?.points).toBe(3);
    expect(r.guesses.p4?.points).toBe(0);
    expect(r.clueGiverPoints).toBe(2); // 7/3 = 2.33
  });
});

describe('decideWinner', () => {
  it('nobody below the target', () => {
    expect(decideWinner({ a: 9, b: 8 }, 10)).toBeNull();
  });
  it('single leader at/over target wins', () => {
    expect(decideWinner({ a: 10, b: 8 }, 10)).toBe('a');
  });
  it('both over target: higher wins', () => {
    expect(decideWinner({ a: 11, b: 13 }, 10)).toBe('b');
  });
  it('tie at the top over target: no winner yet', () => {
    expect(decideWinner({ a: 12, b: 12, c: 3 }, 10)).toBeNull();
  });
  it('tie below the leader does not matter', () => {
    expect(decideWinner({ a: 16, b: 15, c: 15 }, 15)).toBe('a');
  });
});

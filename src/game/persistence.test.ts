import { describe, expect, it } from 'vitest';
import { reduce, run, startFfa, startTeam } from './fixtures';
import {
  DEFAULT_SETTINGS,
  GAME_KEY,
  clearGame,
  loadGame,
  loadSettings,
  resumeState,
  saveGame,
  saveSettings,
  type KeyValueStorage,
} from './persistence';
import { isPrivatePhase } from './selectors';
import type { FfaGameState, GameState, TeamGameState } from './types';

function memoryStorage(): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

function roundTrip(s: GameState): GameState | null {
  const st = memoryStorage();
  saveGame(s, st);
  return loadGame(st);
}

describe('save / load', () => {
  it('round-trips a public phase unchanged', () => {
    const s = startTeam();
    expect(roundTrip(s)).toEqual(s);
  });

  it('saving null clears; clearGame clears', () => {
    const st = memoryStorage();
    saveGame(startTeam(), st);
    saveGame(null, st);
    expect(loadGame(st)).toBeNull();
    saveGame(startTeam(), st);
    clearGame(st);
    expect(st.data.has(GAME_KEY)).toBe(false);
  });

  it('returns null for missing, corrupt, wrong-version or malformed data', () => {
    const st = memoryStorage();
    expect(loadGame(st)).toBeNull();
    st.setItem(GAME_KEY, '{not json');
    expect(loadGame(st)).toBeNull();
    st.setItem(GAME_KEY, JSON.stringify({ v: 999, state: startTeam() }));
    expect(loadGame(st)).toBeNull();
    st.setItem(GAME_KEY, JSON.stringify({ v: 1, state: { mode: 'team' } }));
    expect(loadGame(st)).toBeNull();
  });

  it('never throws when storage throws', () => {
    const broken: KeyValueStorage = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {
        throw new Error('denied');
      },
    };
    expect(() => saveGame(startTeam(), broken)).not.toThrow();
    expect(loadGame(broken)).toBeNull();
    expect(loadSettings(broken)).toEqual(DEFAULT_SETTINGS);
    expect(() => saveSettings(DEFAULT_SETTINGS, broken)).not.toThrow();
  });

  it('works with no storage at all', () => {
    expect(loadGame(null)).toBeNull();
    expect(() => saveGame(startTeam(), null)).not.toThrow();
  });
});

describe('resume-to-handoff safety', () => {
  it('card pick resumes at the clue-giver hand-off', () => {
    const s = reduce(startTeam(), { type: 'CONFIRM_HANDOFF' }) as TeamGameState;
    expect(s.phase.kind).toBe('pickCard');
    const r = roundTrip(s)!;
    expect(r.phase).toEqual({ kind: 'handoff', to: { type: 'player', playerId: 'p1' }, next: 'pickCard' });
    const back = reduce(r, { type: 'CONFIRM_HANDOFF' })!;
    expect(back.phase.kind).toBe('pickCard');
    expect(back.round!.options).toEqual(s.round!.options); // same two cards, no redraw
  });

  it('target peek resumes at the clue-giver hand-off, then returns to peek with the same card and target', () => {
    const s = run(startTeam(), { type: 'CONFIRM_HANDOFF' }, { type: 'PICK_CARD', index: 1 }) as TeamGameState;
    expect(s.phase.kind).toBe('peek');
    const r = roundTrip(s)!;
    expect(r.phase).toEqual({ kind: 'handoff', to: { type: 'player', playerId: 'p1' }, next: 'peek' });
    expect(isPrivatePhase(r.phase, r.mode)).toBe(false);
    const back = reduce(r, { type: 'CONFIRM_HANDOFF' })!;
    expect(back.phase.kind).toBe('peek');
    expect(back.round!.card).toEqual(s.round!.card);
    expect(back.round!.target).toBe(s.round!.target);
  });

  it('FFA private guess resumes at that same guesser hand-off and keeps earlier locked guesses', () => {
    let s = run(
      startFfa(),
      { type: 'CONFIRM_HANDOFF' },
      { type: 'PICK_CARD', index: 0 },
      { type: 'HIDE_AND_PASS' },
      { type: 'CONFIRM_HANDOFF' },
      { type: 'LOCK_GUESS', value: 33 },
      { type: 'CONFIRM_HANDOFF' },
    ) as FfaGameState;
    expect(s.phase).toEqual({ kind: 'guess', guesserId: 'p3' });
    const r = roundTrip(s) as FfaGameState;
    expect(r.phase).toEqual({ kind: 'handoff', to: { type: 'player', playerId: 'p3' }, next: 'guess' });
    expect(r.round!.guesses).toEqual({ p2: 33 });
    s = reduce(r, { type: 'CONFIRM_HANDOFF' }) as FfaGameState;
    expect(s.phase).toEqual({ kind: 'guess', guesserId: 'p3' });
  });

  it('public phases resume where they were', () => {
    const teamGuess = run(
      startTeam(),
      { type: 'CONFIRM_HANDOFF' },
      { type: 'PICK_CARD', index: 0 },
      { type: 'HIDE_AND_PASS' },
      { type: 'CONFIRM_HANDOFF' },
    ) as TeamGameState;
    expect(resumeState(teamGuess)).toBe(teamGuess);
    const counter = reduce(teamGuess, { type: 'LOCK_GUESS', value: 20 })!;
    expect(roundTrip(counter)!.phase.kind).toBe('counterCall');
    const reveal = reduce(counter, { type: 'COUNTER_CALL', side: 'left' })!;
    expect(roundTrip(reveal)!.phase.kind).toBe('reveal');
    const sb = reduce(reveal, { type: 'FINISH_REVEAL' })!;
    expect(roundTrip(sb)!.phase.kind).toBe('scoreboard');
  });

  it('no resumed state is ever in a private phase', () => {
    const states: GameState[] = [];
    let t: GameState = startTeam();
    let f: GameState = startFfa();
    const teamActions = [
      { type: 'CONFIRM_HANDOFF' },
      { type: 'PICK_CARD', index: 0 },
      { type: 'HIDE_AND_PASS' },
      { type: 'CONFIRM_HANDOFF' },
      { type: 'LOCK_GUESS', value: 50 },
      { type: 'COUNTER_CALL', side: 'right' },
    ] as const;
    for (const a of teamActions) {
      t = reduce(t, a)!;
      states.push(t);
    }
    const ffaActions = [
      { type: 'CONFIRM_HANDOFF' },
      { type: 'PICK_CARD', index: 0 },
      { type: 'HIDE_AND_PASS' },
      { type: 'CONFIRM_HANDOFF' },
      { type: 'LOCK_GUESS', value: 50 },
      { type: 'CONFIRM_HANDOFF' },
      { type: 'LOCK_GUESS', value: 50 },
      { type: 'CONFIRM_HANDOFF' },
    ] as const;
    for (const a of ffaActions) {
      f = reduce(f, a)!;
      states.push(f);
    }
    for (const s of states) {
      const r = resumeState(s);
      expect(isPrivatePhase(r.phase, r.mode)).toBe(false);
    }
  });
});

describe('settings', () => {
  it('defaults and round-trips', () => {
    const st = memoryStorage();
    expect(loadSettings(st)).toEqual(DEFAULT_SETTINGS);
    const custom = { haptics: false, sound: true, reducedMotion: true, music: false, musicVolume: 0.25 };
    saveSettings(custom, st);
    expect(loadSettings(st)).toEqual(custom);
  });

  it('fills in music settings missing from an older save, and rejects an out-of-range volume', () => {
    const st = memoryStorage();
    st.setItem('dalga-sekli/settings', JSON.stringify({ v: 1, settings: { haptics: false, sound: false, reducedMotion: false } }));
    expect(loadSettings(st)).toMatchObject({ haptics: false, music: true, musicVolume: 0.5 });
    saveSettings({ ...DEFAULT_SETTINGS, musicVolume: 7 }, st);
    expect(loadSettings(st).musicVolume).toBe(0.5);
  });
});

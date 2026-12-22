import type { GameState, Phase } from './types';

export const SCHEMA_VERSION = 1;
export const GAME_KEY = 'dalga-sekli/game';
export const SETTINGS_KEY = 'dalga-sekli/settings';

/** Minimal storage interface so tests can pass a fake. */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function defaultStorage(): KeyValueStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/**
 * Map a state to the step it should resume at. Private steps (card pick, target peek, FFA private
 * guess) resume at their hand-off screen so no secret shows to whoever opens the app.
 */
export function resumeState(state: GameState): GameState {
  const ph = state.phase;
  const round = state.round;
  if (!round) return state;
  let phase: Phase | null = null;
  if (ph.kind === 'pickCard') {
    phase = { kind: 'handoff', to: { type: 'player', playerId: round.clueGiverId }, next: 'pickCard' };
  } else if (ph.kind === 'peek') {
    phase = { kind: 'handoff', to: { type: 'player', playerId: round.clueGiverId }, next: 'peek' };
  } else if (ph.kind === 'guess' && state.mode === 'ffa' && ph.guesserId) {
    phase = { kind: 'handoff', to: { type: 'player', playerId: ph.guesserId }, next: 'guess' };
  }
  return phase ? { ...state, phase } : state;
}

function looksLikeGame(s: unknown): s is GameState {
  if (!s || typeof s !== 'object') return false;
  const g = s as Record<string, unknown>;
  const phase = g.phase as Record<string, unknown> | undefined;
  return (
    (g.mode === 'team' || g.mode === 'ffa') &&
    Array.isArray(g.players) &&
    typeof g.targetScore === 'number' &&
    typeof g.rng === 'number' &&
    !!g.deck &&
    Array.isArray((g.deck as Record<string, unknown>).pile) &&
    !!phase &&
    typeof phase.kind === 'string' &&
    (g.mode === 'team'
      ? Array.isArray(g.teams) &&
        g.teams.length === 2 &&
        g.teams.every((t) => !!t && Array.isArray((t as Record<string, unknown>).playerIds) && (t as { playerIds: unknown[] }).playerIds.length >= 2)
      : !!g.scores && typeof g.scores === 'object' && g.players.length >= 3) &&
    // Screens past the card pick read the round; the reveal and game-over screens read the last result.
    (['handoff', 'scoreboard'].includes(phase.kind as string) || !!g.round) &&
    (!['reveal', 'gameOver'].includes(phase.kind as string) || !!g.lastResult)
  );
}

export function saveGame(state: GameState | null, storage: KeyValueStorage | null = defaultStorage()): void {
  if (!storage) return;
  try {
    if (state === null) storage.removeItem(GAME_KEY);
    else storage.setItem(GAME_KEY, JSON.stringify({ v: SCHEMA_VERSION, state }));
  } catch {
    /* storage full or unavailable: ignore */
  }
}

/** Loads the saved game, already moved to a safe resume step. Null if none or unreadable. */
export function loadGame(storage: KeyValueStorage | null = defaultStorage()): GameState | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(GAME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { v?: unknown; state?: unknown };
    if (parsed?.v !== SCHEMA_VERSION || !looksLikeGame(parsed.state)) return null;
    return resumeState(parsed.state);
  } catch {
    return null;
  }
}

export function clearGame(storage: KeyValueStorage | null = defaultStorage()): void {
  saveGame(null, storage);
}

/* ---------- Settings ---------- */

export interface Settings {
  haptics: boolean;
  sound: boolean;
  /** User override; the UI should also respect prefers-reduced-motion. */
  reducedMotion: boolean;
  /** Background music on/off, and its volume from 0 to 1. */
  music: boolean;
  musicVolume: number;
}

export const DEFAULT_SETTINGS: Settings = { haptics: true, sound: true, reducedMotion: false, music: true, musicVolume: 0.5 };

export function loadSettings(storage: KeyValueStorage | null = defaultStorage()): Settings {
  if (!storage) return { ...DEFAULT_SETTINGS };
  try {
    const raw = storage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as { v?: unknown; settings?: Partial<Settings> };
    if (parsed?.v !== SCHEMA_VERSION || !parsed.settings) return { ...DEFAULT_SETTINGS };
    const s = parsed.settings;
    return {
      haptics: typeof s.haptics === 'boolean' ? s.haptics : DEFAULT_SETTINGS.haptics,
      sound: typeof s.sound === 'boolean' ? s.sound : DEFAULT_SETTINGS.sound,
      reducedMotion: typeof s.reducedMotion === 'boolean' ? s.reducedMotion : DEFAULT_SETTINGS.reducedMotion,
      music: typeof s.music === 'boolean' ? s.music : DEFAULT_SETTINGS.music,
      musicVolume:
        typeof s.musicVolume === 'number' && s.musicVolume >= 0 && s.musicVolume <= 1 ? s.musicVolume : DEFAULT_SETTINGS.musicVolume,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings, storage: KeyValueStorage | null = defaultStorage()): void {
  if (!storage) return;
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify({ v: SCHEMA_VERSION, settings }));
  } catch {
    /* ignore */
  }
}

/** A spectrum card: two opposite poles. `left` sits at dial value 0, `right` at 100. */
export type Card = { id: string; left: string; right: string };

export type Mode = 'team' | 'ffa';

export type PlayerId = string;
export type TeamId = string;

export interface Player {
  id: PlayerId;
  name: string;
  /** Seat index (0-based) in the overall player list. Stable for the whole game; use for colors. */
  seat: number;
}

export interface Team {
  id: TeamId;
  name: string;
  /** Player ids in the order the clue-giver role rotates. */
  playerIds: PlayerId[];
  score: number;
  /** Index into `playerIds` of the player who gives the clue on this team's next turn. */
  nextGiverIndex: number;
}

export type Side = 'left' | 'right';

/** Remaining card ids; index 0 is the top of the pile. */
export interface DeckState {
  pile: string[];
  /** How many times the deck has been (re)shuffled, starting at 1. */
  shuffles: number;
}

/* ---------- Setup ---------- */

export interface TeamSetup {
  mode: 'team';
  teams: [{ name: string; players: string[] }, { name: string; players: string[] }];
  targetScore: number;
}

export interface FfaSetup {
  mode: 'ffa';
  players: string[];
  targetScore: number;
}

export type GameSetup = TeamSetup | FfaSetup;

/* ---------- Phases ---------- */

export type HandoffTo =
  | { type: 'player'; playerId: PlayerId }
  | { type: 'team'; teamId: TeamId };

/** What comes after the hand-off once the recipient confirms. */
export type HandoffNext = 'pickCard' | 'peek' | 'guess';

export type Phase =
  /** Full-screen "Pass to NAME"; dispatch CONFIRM_HANDOFF to continue. */
  | { kind: 'handoff'; to: HandoffTo; next: HandoffNext }
  /** Clue-giver chooses one of `round.options`. PRIVATE. */
  | { kind: 'pickCard' }
  /** Clue-giver may tap-to-reveal the target; "Hide & pass" dispatches HIDE_AND_PASS. PRIVATE. */
  | { kind: 'peek' }
  /**
   * Set the dial and lock. Team: `guesserId` is null (shared team guess, public).
   * FFA: `guesserId` is the player guessing privately (PRIVATE).
   */
  | { kind: 'guess'; guesserId: PlayerId | null }
  /** Team only: the opposing team calls LEFT or RIGHT. Public. */
  | { kind: 'counterCall' }
  /** Target, zones and needle(s) shown; scores already applied. Public. */
  | { kind: 'reveal' }
  /** Standings and who's next. Public. */
  | { kind: 'scoreboard' }
  /** `winnerId` on state is set. Public. */
  | { kind: 'gameOver' };

export type PhaseKind = Phase['kind'];

/* ---------- Rounds and results ---------- */

interface RoundBase {
  /** 1-based turn counter for the whole game. */
  turnNumber: number;
  clueGiverId: PlayerId;
  /** The two cards offered this turn. */
  options: [Card, Card];
  /** The chosen card, null until PICK_CARD. */
  card: Card | null;
  /** Whole number in [TARGET_MIN, TARGET_MAX]. Never render outside peek/reveal. */
  target: number;
}

export interface TeamRound extends RoundBase {
  mode: 'team';
  teamId: TeamId;
  /** Locked team guess, null until LOCK_GUESS. */
  guess: number | null;
  /** Opposing team's call, null until COUNTER_CALL. */
  call: Side | null;
}

export interface FfaRound extends RoundBase {
  mode: 'ffa';
  /** Everyone except the clue-giver, in seat order starting after the clue-giver. */
  guessOrder: PlayerId[];
  /** Locked guesses so far. Never show to anyone before reveal. */
  guesses: Record<PlayerId, number>;
}

export interface TeamTurnResult {
  mode: 'team';
  teamId: TeamId;
  opponentTeamId: TeamId;
  guess: number;
  target: number;
  distance: number;
  /** Zone points scored by the active team (0/2/3/4). */
  activePoints: number;
  /** Where the target actually is relative to the needle; 'exact' if equal. */
  targetSide: Side | 'exact';
  call: Side;
  callCorrect: boolean;
  /** Points for the opposing team (1 if call correct and no bullseye, else 0). */
  opponentPoints: number;
  /** True if the active team takes another turn immediately. */
  catchUp: boolean;
}

export interface FfaTurnResult {
  mode: 'ffa';
  clueGiverId: PlayerId;
  target: number;
  /** Per guesser: guess, distance and zone points. */
  guesses: Record<PlayerId, { guess: number; distance: number; points: number }>;
  /** Average of guessers' points, rounded half up. */
  clueGiverPoints: number;
}

/* ---------- State ---------- */

interface StateBase {
  targetScore: number;
  /** All players in seat order (team mode: team A players then team B players). */
  players: Player[];
  deck: DeckState;
  /** Seedable RNG state (mulberry32). */
  rng: number;
  /** Number of turns started so far. */
  turnNumber: number;
  phase: Phase;
  /** Team id (team) or player id (ffa) of the winner, once decided. */
  winnerId: string | null;
}

export interface TeamGameState extends StateBase {
  mode: 'team';
  teams: [Team, Team];
  /** Index of the team that plays the next turn (or is playing the current one). */
  nextTeamIndex: 0 | 1;
  round: TeamRound | null;
  lastResult: TeamTurnResult | null;
}

export interface FfaGameState extends StateBase {
  mode: 'ffa';
  scores: Record<PlayerId, number>;
  /** Seat index of the next clue-giver. */
  nextGiverIndex: number;
  round: FfaRound | null;
  lastResult: FfaTurnResult | null;
}

export type GameState = TeamGameState | FfaGameState;

/* ---------- Actions ---------- */

export type Action =
  /** Start a new game. `seed` drives the deck shuffle and targets (use newSeed()). */
  | { type: 'START_GAME'; setup: GameSetup; seed: number }
  | { type: 'CONFIRM_HANDOFF' }
  | { type: 'PICK_CARD'; index: 0 | 1 }
  | { type: 'HIDE_AND_PASS' }
  /** Value 0–100 (clamped). Team: the shared guess. FFA: the current private guesser. */
  | { type: 'LOCK_GUESS'; value: number }
  | { type: 'COUNTER_CALL'; side: Side }
  | { type: 'FINISH_REVEAL' }
  | { type: 'NEXT_TURN' }
  | { type: 'REMATCH' }
  | { type: 'ABANDON' };

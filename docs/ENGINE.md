# Game engine API (`src/game`)

Import everything from `src/game` (index.ts). The engine is pure: no DOM, no `Math.random` inside the reducer.

```ts
import { gameReducer, loadGame, saveGame, newSeed } from './game';
const [game, dispatch] = useReducer(gameReducer, null, () => loadGame());
useEffect(() => saveGame(game), [game]);   // saveGame(null) clears the save
```

`gameReducer` is `createGameReducer(CARDS)` (bound to `src/data/cards.ts`). State is `GameState | null`; `null` means no game, so show Home.
Resume is possible when `loadGame()` returns non-null at startup.

## State shape (`types.ts`)
`GameState = TeamGameState | FfaGameState`, discriminated by `mode: 'team' | 'ffa'`.

- Common: `targetScore`, `players: Player[]` (`{ id, name, seat }`; use `seat` for per-player colors), `phase`, `round`, `lastResult`, `winnerId`, `turnNumber`, plus `deck` and `rng`, which are internal.
- Team: `teams: [Team, Team]` (`{ id, name, playerIds, score, nextGiverIndex }`), `round: TeamRound` (`clueGiverId, teamId, options, card, target, guess, call`), `lastResult: TeamTurnResult`.
- FFA: `scores: Record<playerId, number>`, `round: FfaRound` (`clueGiverId, options, card, target, guessOrder, guesses`), `lastResult: FfaTurnResult`.
- `Card = { id, left, right }`. `left` is dial 0 and `right` is dial 100.

The target is **only** shown in `peek` and `reveal` (`mayShowTarget(state)`). FFA `round.guesses` are only shown in `reveal`.

## Phases (`state.phase.kind`): one screen each
| kind | Screen | Private? | Action(s) |
|---|---|---|---|
| `handoff` | "Pass to NAME" (`handoffRecipientName(state)`). `phase.to` is `{type:'player',playerId}` or `{type:'team',teamId}`. `phase.next` is `'pickCard' \| 'peek' \| 'guess'`. In FFA guess hand-offs the button reads "I'm NAME". | no | `CONFIRM_HANDOFF` |
| `pickCard` | `round.options` (2 cards) | yes | `PICK_CARD {index: 0\|1}` |
| `peek` | `round.card` and tap-to-reveal `round.target` (the cover state stays local to the UI) | yes | `HIDE_AND_PASS` |
| `guess` | Draggable dial. Team: `guesserId === null`, a shared public guess. FFA: `guesserId` is the private guesser. | FFA only | `LOCK_GUESS {value 0–100}` (clamped) |
| `counterCall` | Team only: the opposing team (`opposingTeam(state)`) picks LEFT/RIGHT of `round.guess` | no | `COUNTER_CALL {side:'left'\|'right'}` |
| `reveal` | Target, zones, needle(s) and points from `lastResult`. Scores are already applied. | no | `FINISH_REVEAL` |
| `scoreboard` | `standings(state)`, `nextTurnPreview(state)` | no | `NEXT_TURN` |
| `gameOver` | `winnerName(state)`, `standings(state)` | no | `REMATCH`, or `ABANDON` for Home |

Flow: Team is handoff(giver) → pickCard → peek → handoff(team) → guess → counterCall → reveal → scoreboard|gameOver.
FFA is handoff(giver) → pickCard → peek → [handoff(guesser) → guess] × each guesser → reveal → scoreboard|gameOver.

## Actions
- `START_GAME { setup, seed }`, where `seed = newSeed()`. Setup is either `{mode:'team', targetScore, teams:[{name, players:string[]}, {…}]}` or `{mode:'ffa', targetScore, players:string[]}`. An invalid setup is ignored (the state comes back unchanged), so call `validateSetup(setup)` first. It returns readable error strings.
- `CONFIRM_HANDOFF`, `PICK_CARD`, `HIDE_AND_PASS`, `LOCK_GUESS`, `COUNTER_CALL`, `FINISH_REVEAL`, `NEXT_TURN`. See the table above.
- `REMATCH` (from gameOver) keeps the same players, teams and target, resets the scores and the rotation, and goes back to the first hand-off.
- `ABANDON` returns `null`. Use it for "Abandon game" in Settings and for Home after game over.
- An action that does not fit the current phase returns the **same object**, so it is safe to double-tap.

## Results
- `TeamTurnResult`: `guess, target, distance, activePoints (0/2/3/4), targetSide ('left'|'right'|'exact'), call, callCorrect, opponentPoints (0/1), catchUp`.
- `FfaTurnResult`: `target, guesses: {[playerId]: {guess, distance, points}}, clueGiverId, clueGiverPoints`.

## Selectors (`selectors.ts`)
`currentClueGiver`, `activeTeam`, `opposingTeam`, `currentCard`, `currentGuesser` (FFA guess phase), `nextPlayerToGuess` (FFA), `guessProgress` (`{locked,total}`), `handoffRecipientName`, `isPrivatePhase(phase, mode)`, `mayShowTarget`, `standings` (`[{id,name,score,rank,seat}]`, sorted, with ties sharing a rank), `nextTurnPreview` (`{clueGiver, team, catchUp}` or null), `winnerName`, `getPlayer`, `playerName`, `getTeam`, `teamOfPlayer`, `upcomingTurn`, `scoresById`.

## Scoring helpers (`scoring.ts`)
`zonePoints(d)` (≤2.5 gives 4, ≤7.5 gives 3, ≤12.5 gives 2, otherwise 0). Use the same thresholds when you draw the zone bands at `target ± 2.5/7.5/12.5`. Also `averageRoundHalfUp`, `decideWinner`, `teamTurnResult`, `ffaRoundResult`.

## Persistence (`persistence.ts`)
- `saveGame(state|null)`, `loadGame()`, `clearGame()`. These use localStorage wrapped in try/catch, with a schema version (`SCHEMA_VERSION = 1`).
- `loadGame` applies `resumeState`. A `pickCard`, `peek` or FFA `guess` phase comes back as its hand-off screen, so no secret is shown on reopen. An FFA guess that was in progress but not locked is lost (the dial position stays local to the UI).
- `loadSettings()` and `saveSettings({haptics, sound, reducedMotion})` cover the Settings screen.

## Config (`src/config.ts`)
`APP_NAME`, `TEAM_TARGET_DEFAULT/OPTIONS` (10; 7/10/15), `FFA_TARGET_DEFAULT/OPTIONS` (15; 10/15/20/25), `TEAM_MIN_PLAYERS` (2), `TEAM_MAX_PLAYERS` (10), `FFA_MIN_PLAYERS` (3), `FFA_MAX_PLAYERS` (12), `NAME_MAX_LENGTH` (20), plus the dial and target ranges.

## Rule decisions
- Both offered cards are discarded after the pick, and the deck reshuffles when it runs out. A rematch keeps drawing from the same deck.
- Team: team 1 starts. Each turn a team plays moves its clue-giver to the next player, catch-up turns included.
- Catch-up happens when the active team scores 4 and is still strictly behind after scoring. It never happens on a winning turn, and it can chain.
- Exact hit (needle on the target): no LEFT/RIGHT call is correct. This is always a bullseye anyway, so the opponents score 0.
- Win check: Team checks at the end of every turn. FFA checks only at the end of a lap (the turn after which `nextGiverIndex` wraps to 0), so every seat gets the same number of clue turns. The unique top score ≥ target wins; a shared top score means play continues.
- `LOCK_GUESS` values are clamped to 0–100 and rounded to whole numbers.
- FFA clue-giver points = floor(sum/n + 0.5), computed in integers.
- Duplicate player names (case-insensitive) and duplicate team names are rejected by `validateSetup`.

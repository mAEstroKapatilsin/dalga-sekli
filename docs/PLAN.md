# Party Dial Game — Build Plan

Pass-and-play party guessing game: one clue-giver sees a hidden target on a dial spectrum
(e.g. "Cold ↔ Hot"), gives a clue out loud, and the other players try to put the needle on the target.
Mobile-first installable PWA, English UI, no backend.

App name: **Dalga Şekli** (stored once in `src/config.ts` and `public/manifest`).
All card text, art, and visual identity must be original.

## 1. Stack
- React 18 + TypeScript (strict) + Vite
- `vite-plugin-pwa` (autoUpdate, precache everything, works fully offline)
- Vitest for the engine; no UI test framework required
- Plain CSS with design tokens (CSS custom properties); no UI library
- State: a pure reducer (`useReducer`), persisted to `localStorage` after every action (wrapped in try/catch)
- Hosting: not decided yet. Output must be a static `dist/` that works under a sub-path (`base: './'`).

## 2. Core mechanics (shared)
- Dial value range **0–100** (left pole = 0, right pole = 100), shown as a semicircle.
- The target center is random in **[6, 94]** (whole numbers are fine).
- Scoring by distance `d = |guess − target|`:
  - `d ≤ 2.5` → **4** (bullseye)
  - `d ≤ 7.5` → **3**
  - `d ≤ 12.5` → **2**
  - otherwise **0**
- Card choice: each round the clue-giver sees **2 cards** and picks one. Cards come from a
  shuffled deck stored in game state, with no repeats until the deck runs out (then it reshuffles).
- The target is never on screen unless the clue-giver is actively revealing it (tap-to-reveal
  cover, with a "Hide & pass" button). Hand-off screens ("Pass the phone to ___") come between private steps.

## 3. Team Battle (standard rules)
- 2 teams, each with a name and ≥2 players (players are entered by name). Teams alternate turns;
  within a team, the clue-giver role rotates through its players.
- Turn flow: choose card → clue-giver peeks at target → hides → says clue aloud → team discusses and
  moves the dial openly → locks the guess → the **other team calls LEFT or RIGHT** (is the target
  left or right of the needle?) → reveal.
- Points: the active team scores zone points. The opposing team scores **1** if its left/right call was
  correct, **unless** the active team got a bullseye (4).
- Catch-up: if the active team scores 4 **and** still has fewer points than the other team after
  scoring, it takes another turn immediately.
- Win: first to **10** (adjustable: 7/10/15). If both teams reach the target score in the same turn,
  the higher score wins; if tied, play continues until one team leads at the end of a turn.

## 4. Free-for-all
- 3–12 players, entered by name. The clue-giver role rotates in seat order.
- Turn flow: choose card → clue-giver peeks → hides → says clue aloud → the phone goes to each other player
  in seat order: "Pass to ___" → player taps "I'm ___" → sets their own dial **privately** (no
  earlier guesses shown) → Lock → "Pass to ___" … → once everyone has guessed, reveal all needles
  together, colored per player.
- Points: each guesser scores their own zone points (0–4). The clue-giver scores the **average of the
  guessers' points, rounded to the nearest integer (ties round up)**.
- Win: checked only at the end of a **lap** (every player has given the clue once more), so every seat gets the
  same number of clue turns. At lap end, if anyone is at or past the target score (default **15**, options
  10/15/20/25), the highest total wins; if tied at the top, play another lap.

## 5. Screens (portrait, one-thumb, 360–430px wide is the main target)
1. **Home**: New Team Battle · New Free-for-all · Resume (if a saved game exists) · How to play · Settings
2. **Setup**: mode-specific (team names and players / player list with reorder), target score, Start
3. **Card pick**: 2 spectrum cards, tap one
4. **Clue-giver peek**: dial with tap-to-reveal target, "Hide & pass"
5. **Hand-off**: full-screen "Pass to NAME", tap to continue
6. **Guess**: draggable dial needle, big Lock button (Team: shared; FFA: private per player)
7. **Counter-call** (Team only): LEFT / RIGHT buttons for the other team
8. **Reveal**: animated cover opening, score zones, needle(s), points gained per player/team
9. **Scoreboard**: standings, who's next, Next turn
10. **Game over**: winner, final standings, Rematch (same players) / Home
- Settings: haptics on/off, sound on/off, reduced motion (also respects `prefers-reduced-motion`),
  abandon current game.
- Leaving the app mid-game and reopening resumes at the same step (but a private step resumes at its
  hand-off screen, so a secret is never shown to the wrong person).

## 6. Visual direction: Pinball backglass (chosen on the decision page)
The binding contract is `.impeccable/surfaces/src-app-tsx.md` (Direction contract); the chosen composition
is `.impeccable/mocks/decision/model-pick.html`. In short:
- The phone is a bar pinball table: backglass with score reels on top, a hot-pink clue plate, an arched
  playfield as the dial, two big round flipper buttons at thumb height (LOCK on the right).
- Navy/violet backglass ground, hot pink, lamp yellow, lane cyan, chrome rails around every panel, cream reel windows.
- Type: Bungee Inline (titles), Bungee (clue, reel digits), Figtree (body), self-hosted via @fontsource.
- Needle drag lights the playfield inserts it passes, with detent haptics; the reveal lights bands in turn and rolls the reels.
- Hand-offs are "PLAYER UP" backglass screens with the name in lights.
- Tap targets ≥48px; AA contrast; reduced motion respected.

## 7. Code layout
```
src/
  config.ts              app name, defaults
  game/
    types.ts             GameState, Mode, Phase, Player, Team, Card, Action
    scoring.ts           zonePoints(d), teamTurnResult(...), ffaRoundResult(...)
    deck.ts              shuffle (seedable RNG), draw2, reshuffle
    reducer.ts           pure (state, action) => state; all rules live here
    persistence.ts       load/save/clear with try/catch + schema version
    *.test.ts            Vitest: scoring zones, counter-call, catch-up, win/tie, FFA averaging,
                         deck no-repeat, rotation order, resume-to-handoff safety
  data/cards.ts          ≥160 original English spectrum pairs: { left, right }
  ui/
    Dial.tsx             SVG semicircle, pointer events, value 0–100, optional target/zones/needles
    screens/*.tsx        one file per screen above
    components/*.tsx     Button, PlayerChip, Scoreboard, HandOff, etc.
  styles/tokens.css, global.css
public/ icons (192, 512, maskable), manifest via vite-plugin-pwa
```

## 8. Build split (Opus 5.5 subagents)
| # | Agent | Depends on | Deliverable |
|---|-------|-----------|-------------|
| A | Engine | — | Vite scaffold, `game/*` + tests passing, `config.ts`, PWA config |
| B | Deck writer | — | `data/cards.ts`: ≥160 original, varied, fun, unambiguous pairs |
| C | UI | A, B | Dial + all screens + styles wired to reducer; follows ui-consistency phases |
| D | Verifier | C | `npm run build` + tests, rules audit against this doc, mobile check, fix list |

A and B run in parallel, then C, then D. The fixes D reports go back to C.

## 9. Definition of done
- `npm test` and `npm run build` pass; Lighthouse PWA installable; works offline after first load.
- A full Team game and a full FFA game can be played on a phone with no dead ends.
- The target or another player's FFA guess is never visible to the wrong player.

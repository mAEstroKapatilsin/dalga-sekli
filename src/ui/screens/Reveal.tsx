import { useEffect, useMemo, useRef, useState, type Dispatch } from 'react';
import { currentCard, getTeam, mayShowTarget, playerName, type Action, type GameState } from '../../game';
import { Backglass, ReelBank } from '../components/Backglass';
import { Flipper, Plate, Table } from '../components/Controls';
import { Dial, type DialNeedle } from '../Dial';
import { reelEntries } from '../scores';
import { SeatBadge, shortLabels } from '../seats';
import { useSettings } from '../settings';

/** Stage: 0 covered, 1 cover open + 2s lit, 2 3s lit, 3 bullseye lit, 4 reels roll and points show. */
const STAGE_TIMES = [450, 850, 1250, 1800];

function zoneWord(points: number): string {
  if (points >= 4) return 'Bullseye';
  if (points === 3) return 'Close';
  if (points === 2) return 'Near';
  return 'Missed';
}

export function Reveal({ game, dispatch, onMenu }: { game: GameState; dispatch: Dispatch<Action>; onMenu: () => void }) {
  const { reduced, fx } = useSettings();
  const [stage, setStage] = useState(reduced ? 4 : 0);
  const result = game.lastResult;
  const card = currentCard(game);

  const topPoints = !result ? 0 : result.mode === 'team' ? result.activePoints : Math.max(0, ...Object.values(result.guesses).map((g) => g.points));

  useEffect(() => {
    if (reduced) {
      setStage(4);
      return;
    }
    const timers = STAGE_TIMES.map((t, i) => window.setTimeout(() => setStage(i + 1), t));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [reduced]);

  const chimed = useRef(false);
  useEffect(() => {
    // Chime once, when the reels roll.
    if (stage === 4 && !chimed.current) {
      chimed.current = true;
      fx.chime(topPoints);
    }
  }, [stage, fx, topPoints]);

  const labels = useMemo(() => shortLabels(game.players), [game.players]);

  if (!result || !card || !mayShowTarget(game)) return null;

  // Scores are already applied; subtract this turn's points so the reels roll up from the old totals.
  const gained: Record<string, number> = {};
  if (result.mode === 'team') {
    gained[result.teamId] = result.activePoints;
    gained[result.opponentTeamId] = result.opponentPoints;
  } else {
    for (const [id, g] of Object.entries(result.guesses)) gained[id] = g.points;
    gained[result.clueGiverId] = (gained[result.clueGiverId] ?? 0) + result.clueGiverPoints;
  }
  const rolled = stage >= 4;
  const entries = reelEntries(game, { minus: rolled ? {} : gained, max: 3 });

  let needles: DialNeedle[] | undefined;
  if (result.mode === 'ffa' && game.mode === 'ffa' && game.round) {
    needles = game.round.guessOrder
      .filter((id) => result.guesses[id])
      .map((id) => {
        const p = game.players.find((pl) => pl.id === id);
        return {
          id,
          value: result.guesses[id]!.guess,
          seat: p?.seat ?? 0,
          label: labels[id] ?? '?',
          name: p?.name ?? '',
        };
      });
  }

  const finishLabel = game.winnerId ? 'See the winner' : 'See the scores';
  let plateTitle: string;
  let plateSub: string;
  if (result.mode === 'team') {
    const team = getTeam(game, result.teamId)?.name ?? '';
    plateTitle = rolled ? `${zoneWord(result.activePoints)}! +${result.activePoints}` : 'The target is…';
    plateSub = rolled
      ? `${team} guessed ${result.guess}. The target was ${result.target}.`
      : `${team} guessed ${result.guess}.`;
  } else {
    // Credit the players who actually made the top score, never the whole table.
    const top = (needles ?? []).filter((n) => topPoints > 0 && result.guesses[n.id]?.points === topPoints);
    const word = zoneWord(topPoints);
    if (!rolled) {
      plateTitle = 'The target is…';
      plateSub = 'Here is every guess.';
    } else if (top.length === 0) {
      plateTitle = `Target: ${result.target}`;
      plateSub = 'Nobody scored this time.';
    } else if (top.length === 1) {
      plateTitle = `${top[0]!.name}: ${word}!`;
      plateSub = `The target was ${result.target}. Best guess: ${result.guesses[top[0]!.id]!.guess}.`;
    } else {
      plateTitle = topPoints >= 4 ? `${top.length} bullseyes!` : `Target: ${result.target}`;
      const names = top.map((n) => n.name);
      const list = names.length > 2 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names.join(' and ');
      plateSub =
        topPoints >= 4
          ? `${list} hit the target, ${result.target}.`
          : `Best: ${list}, ${topPoints} points each.`;
    }
  }

  return (
    <Table label="Reveal" className={`screen-reveal${result.mode === 'ffa' ? ' is-ffa' : ''}`}>
      <Backglass onMenu={onMenu} compact>
        <ReelBank entries={entries} />
      </Backglass>
      <Plate title={plateTitle} sub={plateSub} />
      <Dial
        left={card.left}
        right={card.right}
        value={result.mode === 'team' ? result.guess : null}
        needles={needles}
        target={result.target}
        bandsLit={Math.min(stage, 3)}
        bandDigits={false}
        attract={stage === 1}
        label={`Target at ${result.target} of 100, between ${card.left} and ${card.right}`}
        overlay={
          <div className={`cover cover-reveal${stage >= 1 ? ' is-open' : ''}`} aria-hidden="true">
            <span className="cover-door cover-door-l" />
            <span className="cover-door cover-door-r" />
          </div>
        }
      />

      <section className={`panel results${rolled ? ' is-in' : ''}`} aria-live="polite" aria-label="Points this turn">
        {rolled &&
          (result.mode === 'team' ? (
            <ul className="result-rows">
              <li className="result-row">
                <span className="result-name">{getTeam(game, result.teamId)?.name}</span>
                <span className="result-why">
                  {zoneWord(result.activePoints)}, {result.distance} away
                </span>
                <span className="result-pts">+{result.activePoints}</span>
              </li>
              <li className="result-row">
                <span className="result-name">{getTeam(game, result.opponentTeamId)?.name}</span>
                <span className="result-why">
                  Called {result.call}:{' '}
                  {result.activePoints >= 4 && result.callCorrect
                    ? 'right, but a bullseye blocks it'
                    : result.callCorrect
                      ? 'correct'
                      : result.targetSide === 'exact'
                        ? 'needle hit the target exactly'
                        : 'wrong'}
                </span>
                <span className="result-pts">+{result.opponentPoints}</span>
              </li>
              {result.catchUp && (
                <li className="result-banner">
                  Bullseye while behind: {getTeam(game, result.teamId)?.name} plays again.
                </li>
              )}
            </ul>
          ) : (
            <ul className="result-chips">
              {needles?.map((n) => {
                const g = result.guesses[n.id]!;
                return (
                  <li key={n.id} className="result-chip">
                    <SeatBadge seat={n.seat} label={n.label} size={28} />
                    <span className="chip-name">{n.name}</span>
                    <span className="chip-pts" aria-label={`${zoneWord(g.points)}, guessed ${g.guess}, ${g.points} points`}>
                      +{g.points}
                    </span>
                  </li>
                );
              })}
              <li className="result-chip result-chip-giver">
                <span className="chip-name">
                  {playerName(game, result.clueGiverId)} <span className="chip-why">gave the clue: the average</span>
                </span>
                <span className="chip-pts">+{result.clueGiverPoints}</span>
              </li>
            </ul>
          ))}
      </section>

      <div className="flipper-row flipper-row-single flipper-row-pinned">
        <Flipper tone="hot" icon="next" className="flipper-wide" onClick={() => dispatch({ type: 'FINISH_REVEAL' })}>
          {finishLabel}
        </Flipper>
      </div>
    </Table>
  );
}

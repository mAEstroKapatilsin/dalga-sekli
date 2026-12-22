import { useState, type Dispatch } from 'react';
import { nextTurnPreview, standings, winnerName, type Action, type GameState, type Standing } from '../../game';
import { Backglass, Reel } from '../components/Backglass';
import { Flipper, Marquee, RailButton, Table, nameSize } from '../components/Controls';
import { TEAM_ACCENTS } from '../scores';
import { SeatBadge, shortLabels } from '../seats';

function StandingsList({ game, rows }: { game: GameState; rows: Standing[] }) {
  const labels = game.mode === 'ffa' ? shortLabels(game.players) : {};
  return (
    <ol className="standings" aria-label="Standings">
      {rows.map((r) => (
        <li
          key={r.id}
          className={`standing${r.rank === 1 ? ' is-top' : ''}`}
          style={game.mode === 'team' ? { ['--accent' as string]: TEAM_ACCENTS[r.seat] } : undefined}
        >
          <span className="standing-rank" aria-label={`Rank ${r.rank}`}>
            {r.rank}
          </span>
          {game.mode === 'ffa' ? <SeatBadge seat={r.seat} label={labels[r.id] ?? '?'} size={30} /> : <span className="team-chip" aria-hidden="true" />}
          <span className="standing-name">{r.name}</span>
          <Reel value={r.score} />
          <span className="sr-only">{`${r.score} points`}</span>
        </li>
      ))}
    </ol>
  );
}

export function Scoreboard({ game, dispatch, onMenu }: { game: GameState; dispatch: Dispatch<Action>; onMenu: () => void }) {
  const rows = standings(game);
  const next = nextTurnPreview(game);
  const leader = rows[0];
  const toGo = leader ? Math.max(0, game.targetScore - leader.score) : game.targetScore;
  // Name the leader only when there is exactly one.
  const soleLeader = leader && rows[1]?.score !== leader.score ? leader : null;

  return (
    <Table label="Scores" className="screen-scores">
      <Backglass title="Scores" onMenu={onMenu} compact>
        <p className="backglass-tag">
          First to {game.targetScore} wins.{' '}
          {leader && leader.score > 0 && toGo > 0 ? (soleLeader ? `${soleLeader.name} needs ${toGo} more.` : `Leaders need ${toGo} more.`) : ''}
          {toGo === 0
            ? game.mode === 'ffa' && game.nextGiverIndex !== 0
              ? 'Target reached: the lap finishes, then the top score wins.'
              : 'Tied at the top: play on until one leads.'
            : ''}
        </p>
      </Backglass>

      <section className="panel">
        <StandingsList game={game} rows={rows} />
      </section>

      {next && (
        <section className="panel next-up" aria-label="Next turn">
          <h2 className="next-line">
            Next: <strong>{next.clueGiver.name}</strong> gives the clue{next.team ? ` for ${next.team.name}` : ''}.
          </h2>
          {next.catchUp && next.team && <p className="next-note">Catch-up: {next.team.name} scored a bullseye while behind, so they play again.</p>}
          {!next.team && <p className="next-note">Everyone else makes a secret guess.</p>}
        </section>
      )}

      <div className="flipper-row flipper-row-single">
        <Flipper tone="hot" icon="next" className="flipper-wide" onClick={() => dispatch({ type: 'NEXT_TURN' })}>
          Next turn
        </Flipper>
      </div>
    </Table>
  );
}

export function GameOver({ game, dispatch, onHome }: { game: GameState; dispatch: Dispatch<Action>; onHome: () => void }) {
  const name = winnerName(game) ?? '';
  const [leaving, setLeaving] = useState(false);
  return (
    <Table label={`Game over. ${name} wins`} className="screen-over">
      <Backglass title="Game over" compact />
      <section className="over-hero">
        <Marquee size={nameSize(name, 52)} sub="wins the game!">
          {name}
        </Marquee>
      </section>
      <section className="panel">
        <StandingsList game={game} rows={standings(game)} />
      </section>
      {leaving ? (
        <div className="panel confirm" role="alert">
          <p>Leave this game? The final scores won't be kept.</p>
          <div className="confirm-row">
            <RailButton onClick={() => setLeaving(false)}>Stay</RailButton>
            <RailButton tone="danger" icon="home" onClick={onHome}>
              Yes, go home
            </RailButton>
          </div>
        </div>
      ) : (
        <div className="flipper-row">
          <Flipper tone="lit" icon="home" onClick={() => setLeaving(true)}>
            Home
          </Flipper>
          <Flipper tone="hot" icon="again" onClick={() => dispatch({ type: 'REMATCH' })}>
            Rematch
          </Flipper>
        </div>
      )}
    </Table>
  );
}

import type { Dispatch } from 'react';
import { currentClueGiver, type Action, type GameState } from '../../game';
import { Backglass } from '../components/Backglass';
import { Plate, Table } from '../components/Controls';

export function PickCard({ game, dispatch, onMenu }: { game: GameState; dispatch: Dispatch<Action>; onMenu: () => void }) {
  if (!game.round) return null;
  const giver = currentClueGiver(game)?.name ?? '';
  return (
    <Table label="Pick a card" className="screen-pick">
      <Backglass title="Pick a card" onMenu={onMenu} compact />
      <Plate title={`${giver}, choose one`} sub="Pick the pair you can think of a good clue for." />
      <ul className="card-choices">
        {game.round.options.map((c, i) => (
          <li key={c.id}>
            <button
              type="button"
              className="card-btn"
              onClick={() => dispatch({ type: 'PICK_CARD', index: i as 0 | 1 })}
              aria-label={`Pick the card ${c.left} to ${c.right}`}
            >
              <svg className="card-arc" viewBox="0 0 120 64" aria-hidden="true" focusable="false">
                <path d="M10 58A50 50 0 0 1 110 58" fill="none" strokeWidth="10" strokeLinecap="round" className="card-arc-lane" />
                {[0, 1, 2, 3, 4].map((k) => {
                  const a = Math.PI * (1 - k / 4);
                  return <circle key={k} cx={60 + 50 * Math.cos(a)} cy={58 - 50 * Math.sin(a)} r={4} className="card-arc-lamp" />;
                })}
              </svg>
              <span className="card-poles">
                <span className="card-pole card-pole-left">{c.left}</span>
                <span className="card-pole card-pole-right">{c.right}</span>
              </span>
              <span className="card-cta">Use this card</span>
            </button>
          </li>
        ))}
      </ul>
    </Table>
  );
}

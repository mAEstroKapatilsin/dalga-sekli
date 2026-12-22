import { useEffect, useState, type Dispatch } from 'react';
import { currentCard, currentClueGiver, mayShowTarget, type Action, type GameState } from '../../game';
import { Backglass } from '../components/Backglass';
import { Flipper, Plate, Table } from '../components/Controls';
import { Dial } from '../Dial';
import { Icon } from '../icons';

export function Peek({ game, dispatch, onMenu }: { game: GameState; dispatch: Dispatch<Action>; onMenu: () => void }) {
  const [shown, setShown] = useState(false);
  const [opened, setOpened] = useState(false);
  // Leaving the app (lock, app switch) covers the target, so the switcher snapshot and the next person who picks the phone up don't see it.
  useEffect(() => {
    const cover = () => document.hidden && setShown(false);
    document.addEventListener('visibilitychange', cover);
    return () => document.removeEventListener('visibilitychange', cover);
  }, []);
  const card = currentCard(game);
  if (!card || !game.round) return null;
  const giver = currentClueGiver(game)?.name ?? '';
  // The target only enters the DOM when the engine allows it AND the giver has lifted the cover.
  const target = shown && mayShowTarget(game) ? game.round.target : null;

  return (
    <Table label="Secret target" className="screen-peek">
      <Backglass title="Secret target" onMenu={onMenu} compact />
      <Plate
        title="Think of a clue"
        sub={
          shown
            ? 'Find a word or idea that sits right on the pink spot. Then pass and say it out loud.'
            : opened
              ? 'Target covered. Pass when your clue is ready.'
              : `Only ${giver} looks. Tap the cover to see the target.`
        }
      />
      <Dial
        left={card.left}
        right={card.right}
        value={null}
        target={target}
        bandsLit={3}
        label={
          target !== null
            ? `Secret target at ${target} of 100, between ${card.left} and ${card.right}`
            : `Dial from ${card.left} to ${card.right}, target covered`
        }
        overlay={
          !shown &&
          (opened ? (
            <div className="cover cover-peek is-closed" aria-hidden="true">
              <span className="cover-door cover-door-full" />
            </div>
          ) : (
            <button
              type="button"
              className="cover cover-peek"
              onClick={() => {
                setOpened(true);
                setShown(true);
              }}
            >
              <span className="cover-door cover-door-full" aria-hidden="true" />
              <span className="cover-label">
                <Icon name="eye" size={30} />
                <span>Tap to see the target</span>
              </span>
            </button>
          ))
        }
      />
      <div className={`flipper-row${opened ? '' : ' flipper-row-single'}`}>
        {opened && (
          <Flipper tone="lit" icon={shown ? 'eyeOff' : 'eye'} onClick={() => setShown((v) => !v)} aria-pressed={!shown}>
            {shown ? 'Cover' : 'Show'}
          </Flipper>
        )}
        <Flipper
          tone="hot"
          className={`flipper-pass${opened ? '' : ' flipper-wide'}`}
          // The giver can't pass before seeing the target: there is no clue to give yet.
          disabled={!opened}
          onClick={() => dispatch({ type: 'HIDE_AND_PASS' })}
        >
          {opened ? 'Hide & pass' : 'Look first'}
        </Flipper>
      </div>
    </Table>
  );
}

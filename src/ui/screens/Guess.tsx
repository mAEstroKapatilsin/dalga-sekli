import { useState, type Dispatch } from 'react';
import { DIAL_MAX, DIAL_MIN } from '../../config';
import { activeTeam, currentCard, currentClueGiver, currentGuesser, type Action, type GameState } from '../../game';
import { Backglass, ReelBank } from '../components/Backglass';
import { Flipper, Plate, Table } from '../components/Controls';
import { Dial } from '../Dial';
import { Icon } from '../icons';
import { reelEntries } from '../scores';
import { useSettings } from '../settings';

/** The secondary flipper: one round button with two halves that nudge the needle by 1. */
function NudgeRocker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const { fx } = useSettings();
  const nudge = (d: number) => {
    fx.thunk();
    onChange(Math.min(DIAL_MAX, Math.max(DIAL_MIN, value + d)));
  };
  return (
    <div className="flipper flipper-lit rocker" role="group" aria-label="Nudge the needle">
      <span className="flipper-cap">
        <button type="button" className="rocker-half" onClick={() => nudge(-1)} aria-label="Nudge needle left" disabled={value <= DIAL_MIN}>
          <Icon name="left" size={28} />
        </button>
        <span className="flipper-label rocker-label" aria-hidden="true">
          Nudge
        </span>
        <button type="button" className="rocker-half" onClick={() => nudge(1)} aria-label="Nudge needle right" disabled={value >= DIAL_MAX}>
          <Icon name="right" size={28} />
        </button>
      </span>
    </div>
  );
}

/**
 * The needle of the guess in progress, kept outside the screen so opening the menu doesn't reset it.
 * Keyed by turn and guesser, so it never carries over to the next guesser.
 */
let draft: { key: string; value: number } | null = null;

export function Guess({ game, dispatch, onMenu }: { game: GameState; dispatch: Dispatch<Action>; onMenu: () => void }) {
  const draftKey = `${game.turnNumber}-${game.round?.card?.id ?? ''}-${game.phase.kind === 'guess' ? (game.phase.guesserId ?? 'team') : ''}`;
  const [value, setNeedle] = useState(() => (draft?.key === draftKey ? draft.value : 50));
  const setValue = (v: number) => {
    draft = { key: draftKey, value: v };
    setNeedle(v);
  };
  const card = currentCard(game);
  if (!card || game.phase.kind !== 'guess') return null;
  const giver = currentClueGiver(game)?.name ?? '';
  const isFfa = game.mode === 'ffa';
  const guesser = currentGuesser(game);
  const team = activeTeam(game);

  const title = isFfa ? `${guesser?.name ?? ''}, your guess` : `${team?.name ?? ''}, guess`;
  const sub = isFfa
    ? `Secret. Clue from ${giver}. Drag the needle, then lock it.`
    : `Clue from ${giver}. Talk it over, drag the needle, then lock it.`;

  return (
    <Table label={title} className="screen-guess">
      <Backglass onMenu={onMenu} compact>
        <ReelBank entries={reelEntries(game)} />
      </Backglass>
      <Plate title={title} sub={sub} />
      <Dial
        left={card.left}
        right={card.right}
        value={value}
        onChange={setValue}
        label={`Needle, from ${card.left} on the left to ${card.right} on the right`}
      />
      <div className="flipper-row">
        <NudgeRocker value={value} onChange={setValue} />
        <Flipper tone="hot" icon="lock" onClick={() => {
            draft = null;
            dispatch({ type: 'LOCK_GUESS', value });
          }}>
          Lock
        </Flipper>
      </div>
    </Table>
  );
}

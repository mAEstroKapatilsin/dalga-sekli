import type { Dispatch } from 'react';
import { activeTeam, currentCard, opposingTeam, type Action, type GameState } from '../../game';
import { Backglass, ReelBank } from '../components/Backglass';
import { Flipper, Plate, Table } from '../components/Controls';
import { Dial } from '../Dial';
import { reelEntries } from '../scores';

export function CounterCall({ game, dispatch, onMenu }: { game: GameState; dispatch: Dispatch<Action>; onMenu: () => void }) {
  const card = currentCard(game);
  const opp = opposingTeam(game);
  const act = activeTeam(game);
  if (!card || !opp || !act || game.mode !== 'team' || game.round?.guess == null) return null;
  const guess = game.round.guess;

  return (
    <Table label={`${opp.name}: left or right?`} className="screen-call">
      <Backglass onMenu={onMenu} compact>
        <ReelBank entries={reelEntries(game)} />
      </Backglass>
      <Plate
        title={`${opp.name}: left or right?`}
        sub={`Is the target left or right of ${act.name}'s needle? A correct call scores 1 point.`}
        tone="lane"
      />
      <Dial
        left={card.left}
        right={card.right}
        value={guess}
        label={`${act.name} locked the needle at ${guess} of 100, between ${card.left} and ${card.right}`}
      />
      <div className="flipper-row">
        <Flipper tone="hot" icon="left" onClick={() => dispatch({ type: 'COUNTER_CALL', side: 'left' })}>
          Left
        </Flipper>
        <Flipper tone="hot" icon="right" className="flipper-icon-end" onClick={() => dispatch({ type: 'COUNTER_CALL', side: 'right' })}>
          Right
        </Flipper>
      </div>
    </Table>
  );
}

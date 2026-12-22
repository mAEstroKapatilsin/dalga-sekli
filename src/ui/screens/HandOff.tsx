import type { Dispatch } from 'react';
import {
  currentClueGiver,
  guessProgress,
  handoffRecipientName,
  type Action,
  type GameState,
} from '../../game';
import { Backglass } from '../components/Backglass';
import { Flipper, Marquee, Table, nameSize } from '../components/Controls';

export function HandOff({ game, dispatch, onMenu }: { game: GameState; dispatch: Dispatch<Action>; onMenu: () => void }) {
  const ph = game.phase;
  if (ph.kind !== 'handoff') return null;
  const name = handoffRecipientName(game);
  const giver = currentClueGiver(game)?.name ?? '';
  const toTeam = ph.to.type === 'team';

  let title = 'Player up';
  let line: string;
  let detail: string;
  let button: string;
  if (toTeam) {
    title = 'Team up';
    line = `Show the screen to ${name}.`;
    detail = `${giver}, say your clue out loud now. Then ${name} talks it over and moves the needle together.`;
    button = 'Start guessing';
  } else if (ph.next === 'guess') {
    const { locked, total } = guessProgress(game);
    line = `Pass the phone to ${name}.`;
    detail = `Secret guess ${locked + 1} of ${total}. Only ${name} looks. Nobody else's guess is shown.`;
    button = `I'm ${name}`;
  } else {
    line = `Pass the phone to ${name}.`;
    detail =
      ph.next === 'pickCard'
        ? `${name} gives the clue this turn. Only ${name} looks: you will pick a card and see the secret target.`
        : `Only ${name} looks: the secret target is next.`;
    button = `I'm ${name}`;
  }

  return (
    <Table label={`${title}: ${name}`} className="screen-handoff">
      <Backglass title={title} onMenu={onMenu} />
      <section className="handoff-body">
        <Marquee size={nameSize(name)}>{name}</Marquee>
        <div className="panel handoff-note">
          <p className="handoff-line">{line}</p>
          <p className="handoff-detail">{detail}</p>
        </div>
      </section>
      <div className="flipper-row flipper-row-single">
        <Flipper tone="hot" icon="play" className="flipper-wide" onClick={() => dispatch({ type: 'CONFIRM_HANDOFF' })}>
          {button}
        </Flipper>
      </div>
    </Table>
  );
}

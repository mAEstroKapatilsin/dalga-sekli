import type { GameState } from '../../game';
import { APP_TITLE, Backglass } from '../components/Backglass';
import { Flipper, RailButton, Table } from '../components/Controls';
import { Dial } from '../Dial';
import { Icon } from '../icons';

function resumeSummary(game: GameState): string {
  if (game.mode === 'team') {
    const [a, b] = game.teams;
    return `Team Battle: ${a.name} ${a.score}, ${b.name} ${b.score}`;
  }
  return `Free-for-all: ${game.players.length} players, playing to ${game.targetScore}`;
}

export function Home({
  saved,
  onResume,
  onNew,
  onHowTo,
  onSettings,
}: {
  saved: GameState | null;
  onResume: () => void;
  onNew: (mode: 'team' | 'ffa') => void;
  onHowTo: () => void;
  onSettings: () => void;
}) {
  return (
    <Table label="Home" className="screen-home">
      <Backglass title={APP_TITLE}>
        <p className="backglass-tag">Give a clue. Find the spot on the dial.</p>
      </Backglass>

      <Dial left="Cold" right="Hot" value={64} attract label="The game dial, from Cold to Hot" className="is-attract-home" />

      <nav className="home-actions" aria-label="Main menu">
        {saved && (
          <button type="button" className="resume" onClick={onResume}>
            <span className="resume-cap">
              <Icon name="play" size={28} />
              <span className="resume-text">
                <span className="resume-title">Resume game</span>
                <span className="resume-sub">{resumeSummary(saved)}</span>
              </span>
            </span>
          </button>
        )}
        <div className="home-modes">
          <div className="home-mode">
            <Flipper tone="lit" icon="team" onClick={() => onNew('team')}>
              Team battle
            </Flipper>
          </div>
          <div className="home-mode">
            <Flipper tone="hot" icon="crowd" onClick={() => onNew('ffa')}>
              Free-for-all
            </Flipper>
          </div>
        </div>
        <p className="mode-notes">
          <span>2 teams of 2 or more</span>
          <span>3 to 12 players</span>
        </p>
        <div className="home-minor">
          <RailButton icon="help" onClick={onHowTo}>
            How to play
          </RailButton>
          <RailButton icon="menu" onClick={onSettings}>
            Settings
          </RailButton>
        </div>
      </nav>
    </Table>
  );
}

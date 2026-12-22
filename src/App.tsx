import { Component, useCallback, useEffect, useReducer, useState, type Dispatch, type ReactNode } from 'react';
import { gameReducer, loadGame, newSeed, saveGame, type Action, type GameSetup, type GameState } from './game';
import { Backglass } from './ui/components/Backglass';
import { RailButton, Table } from './ui/components/Controls';
import { SettingsProvider } from './ui/settings';
import { CounterCall } from './ui/screens/CounterCall';
import { Guess } from './ui/screens/Guess';
import { HandOff } from './ui/screens/HandOff';
import { Home } from './ui/screens/Home';
import { HowTo } from './ui/screens/HowTo';
import { Peek } from './ui/screens/Peek';
import { PickCard } from './ui/screens/PickCard';
import { Reveal } from './ui/screens/Reveal';
import { GameOver, Scoreboard } from './ui/screens/Scoreboard';
import { SettingsScreen } from './ui/screens/Settings';
import { Setup } from './ui/screens/Setup';

type View = 'home' | 'setup-team' | 'setup-ffa' | 'game' | 'settings' | 'howto';

/** One screen per engine phase. */
function GameScreen({
  game,
  dispatch,
  onMenu,
  onHome,
}: {
  game: GameState;
  dispatch: Dispatch<Action>;
  onMenu: () => void;
  onHome: () => void;
}) {
  const ph = game.phase;
  const props = { game, dispatch, onMenu };
  switch (ph.kind) {
    case 'handoff':
      // Keyed per hand-off so its button re-arms its double-tap guard for every new recipient.
      return <HandOff key={`handoff-${game.turnNumber}-${JSON.stringify(ph)}`} {...props} />;
    case 'pickCard':
      return <PickCard {...props} />;
    case 'peek':
      return <Peek key={`peek-${game.turnNumber}`} {...props} />;
    case 'guess':
      // Fresh needle for every guesser: no earlier guess ever carries over.
      return <Guess key={`guess-${game.turnNumber}-${ph.guesserId ?? 'team'}`} {...props} />;
    case 'counterCall':
      return <CounterCall {...props} />;
    case 'reveal':
      return <Reveal key={`reveal-${game.turnNumber}`} {...props} />;
    case 'scoreboard':
      return <Scoreboard {...props} />;
    case 'gameOver':
      return <GameOver game={game} dispatch={dispatch} onHome={onHome} />;
  }
}

function Shell() {
  const [game, dispatch] = useReducer(gameReducer, null, () => loadGame());
  const [view, setView] = useState<View>('home');
  const [returnTo, setReturnTo] = useState<View>('home');
  const [howtoBack, setHowtoBack] = useState<View>('home');

  // Persist after every action (saveGame(null) clears the save).
  useEffect(() => saveGame(game), [game]);

  // A finished or abandoned game returns to Home.
  useEffect(() => {
    if (!game && view === 'game') setView('home');
  }, [game, view]);

  const open = useCallback(
    (next: View) => {
      setReturnTo(view === 'settings' || view === 'howto' ? returnTo : view);
      setView(next);
    },
    [view, returnTo],
  );

  const start = (setup: GameSetup) => {
    dispatch({ type: 'START_GAME', setup, seed: newSeed() });
    setView('game');
  };
  const goHome = () => {
    dispatch({ type: 'ABANDON' });
    setView('home');
  };

  switch (view) {
    case 'setup-team':
    case 'setup-ffa':
      return (
        <Setup
          key={view}
          mode={view === 'setup-team' ? 'team' : 'ffa'}
          hasSaved={!!game}
          onBack={() => setView('home')}
          onStart={start}
        />
      );
    case 'settings':
      return (
        <SettingsScreen
          hasGame={!!game}
          onBack={() => setView(returnTo === 'game' && !game ? 'home' : returnTo)}
          onAbandon={goHome}
          onHowTo={() => {
            setHowtoBack('settings');
            setView('howto');
          }}
        />
      );
    case 'howto':
      return <HowTo onBack={() => setView(howtoBack)} />;
    case 'game':
      if (game) return <GameScreen game={game} dispatch={dispatch} onMenu={() => open('settings')} onHome={goHome} />;
      break;
    case 'home':
      break;
  }
  return (
    <Home
      saved={game}
      onResume={() => setView('game')}
      onNew={(m) => setView(m === 'team' ? 'setup-team' : 'setup-ffa')}
      onHowTo={() => {
        setHowtoBack('home');
        setView('howto');
      }}
      onSettings={() => open('settings')}
    />
  );
}

/** Last line of defence: a save the app can't read must never leave a blank screen. */
class Recover extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    saveGame(null);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Table label="Something went wrong">
        <Backglass />
        <section className="panel confirm" role="alert">
          <p>Something went wrong and the saved game couldn't be loaded. Start a new one from the home screen.</p>
        </section>
        <RailButton tone="lit" icon="home" onClick={() => this.setState({ failed: false })}>
          Home
        </RailButton>
      </Table>
    );
  }
}

export default function App() {
  return (
    <SettingsProvider>
      <Recover>
        <Shell />
      </Recover>
    </SettingsProvider>
  );
}
